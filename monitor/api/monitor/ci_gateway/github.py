#!/usr/bin/env python3

import asyncio
import logging
import os
from collections.abc import Callable
from fnmatch import fnmatch
from itertools import groupby
from typing import TypeVar

from aiohttp import ClientError, ClientSession

from monitor.ci_gateway.constants import (
    APIError,
    BuildStatus,
    CiResult,
    IntegrationAdapter,
    IntegrationType,
    PullRequestItem,
    PullRequests,
    SecurityFinding,
    SecurityFindings,
    SecuritySource,
)

ALL_BRANCHES = "*"

# Dependabot version checks: unique Update #ID (and optional package list) per run.
# Collapse to ecosystem + directory so a newer check supersedes a historic fail.
_UPDATE_MARK = " - Update #"
_FOR_MARK = " for "
_ALERT_PAGE_CAP = 10
_ALERT_PAGE_SIZE = "100"


def dependabot_update_head(name: str) -> str | None:
    prefix, sep, suffix = (name or "").rpartition(_UPDATE_MARK)
    if not sep or not suffix.isdigit():
        return None
    for_at = prefix.find(_FOR_MARK)
    return prefix[:for_at] if for_at != -1 else prefix


def github_security_payload(
    username: str,
    repo: str,
    *,
    vulnerabilities: list[SecurityFinding],
    codeql: list[SecurityFinding],
) -> SecurityFindings:
    base = f"https://github.com/{username}/{repo}/security"
    return {
        "count": len(vulnerabilities) + len(codeql),
        "url": base,
        "vulnerabilities": _security_source(
            f"{base}/dependabot",
            vulnerabilities,
        ),
        "codeql": _security_source(f"{base}/code-scanning", codeql),
    }


def github_pull_requests_payload(
    username: str,
    repo: str,
    items: list[PullRequestItem],
) -> PullRequests:
    return {
        "count": len(items),
        "url": f"https://github.com/{username}/{repo}/pulls",
        "items": items,
    }


def _security_source(url: str, items: list[SecurityFinding]) -> SecuritySource:
    return {"count": len(items), "url": url, "items": items}


def map_dependabot_alert(alert: object) -> SecurityFinding | None:
    if not isinstance(alert, dict):
        return None
    number = alert.get("number")
    if not isinstance(number, int):
        return None
    advisory = alert.get("security_advisory") if isinstance(alert.get("security_advisory"), dict) else {}
    vuln = (
        alert.get("security_vulnerability")
        if isinstance(alert.get("security_vulnerability"), dict)
        else {}
    )
    dependency = alert.get("dependency") if isinstance(alert.get("dependency"), dict) else {}
    package = dependency.get("package") if isinstance(dependency.get("package"), dict) else {}
    title = (
        advisory.get("summary")
        or package.get("name")
        or f"Dependabot alert #{number}"
    )
    severity = vuln.get("severity") or advisory.get("severity")
    return {
        "number": number,
        "title": str(title),
        "severity": str(severity) if severity else None,
        "url": str(alert.get("html_url") or ""),
        "state": str(alert.get("state") or "open"),
    }


def map_codeql_alert(alert: object) -> SecurityFinding | None:
    if not isinstance(alert, dict):
        return None
    number = alert.get("number")
    if not isinstance(number, int):
        return None
    rule = alert.get("rule") if isinstance(alert.get("rule"), dict) else {}
    title = rule.get("description") or rule.get("id") or f"CodeQL alert #{number}"
    severity = rule.get("security_severity_level") or rule.get("severity")
    return {
        "number": number,
        "title": str(title),
        "severity": str(severity) if severity else None,
        "url": str(alert.get("html_url") or ""),
        "state": str(alert.get("state") or "open"),
    }


_SONAR_CLOUD = "https://sonarcloud.io"
_DEFAULT_SONAR_ORG = "mzworthington"


def sonar_project_key(repo: str) -> str:
    return f"{_DEFAULT_SONAR_ORG}_{repo}"


def sonar_severity(severity: str | None) -> str | None:
    match (severity or "").upper():
        case "BLOCKER" | "CRITICAL":
            return "critical"
        case "HIGH":
            return "high"
        case "MAJOR" | "MEDIUM":
            return "medium"
        case "MINOR" | "LOW" | "INFO":
            return "low"
        case _:
            return None


def map_sonar_issue(issue: object, project_key: str) -> SecurityFinding | None:
    if not isinstance(issue, dict):
        return None
    key = issue.get("key")
    if not isinstance(key, str) or not key:
        return None
    project = issue.get("project")
    if project is not None and project != project_key:
        return None
    message = issue.get("message")
    title = message if isinstance(message, str) and message else key
    rule = issue.get("rule")
    status = issue.get("status")
    mapped: SecurityFinding = {
        "number": 0,
        "key": key,
        "title": title,
        "severity": sonar_severity(issue.get("severity") if isinstance(issue.get("severity"), str) else None),
        "url": (
            f"{_SONAR_CLOUD}/project/issues?id={project_key}"
            f"&open={key}"
        ),
        "state": status if isinstance(status, str) else "OPEN",
    }
    if isinstance(rule, str):
        mapped["rule"] = rule
    return mapped


def map_pull_request(pull: object) -> PullRequestItem | None:
    if not isinstance(pull, dict):
        return None
    number = pull.get("number")
    if not isinstance(number, int):
        return None
    return {
        "number": number,
        "title": str(pull.get("title") or f"Pull request #{number}"),
        "url": str(pull.get("html_url") or ""),
        "draft": bool(pull.get("draft")),
    }


_T = TypeVar("_T")


def _map_items(payload: list[object], mapper: Callable[[object], _T | None]) -> list[_T]:
    items: list[_T] = []
    for row in payload:
        mapped = mapper(row)
        if mapped is not None:
            items.append(mapped)
    return items


def github_public_headers() -> dict[str, str]:
    return {
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'gpio-build-monitor',
    }


def github_auth_headers(token: str) -> dict[str, str]:
    return {
        **github_public_headers(),
        'Authorization': f'Bearer {token}',
    }


async def github_get_json(
    session: ClientSession,
    url: str,
    params: dict[str, str],
    *,
    token: str | None,
) -> object:
    attempts: list[dict[str, str]] = []
    if token:
        attempts.append(github_auth_headers(token))
    attempts.append(github_public_headers())

    last_status = 0
    for index, headers in enumerate(attempts):
        resp = await session.get(url, params=params, headers=headers)
        last_status = resp.status
        if resp.status == 200:
            return await resp.json()
        await resp.release()
        if resp.status not in {401, 403}:
            break
        if index < len(attempts) - 1:
            logging.warning(
                'GitHub %s returned %s; retrying without credentials',
                url,
                resp.status,
            )

    raise APIError('GET', url, last_status)


def include_workflow_run(
    run: dict,
    *,
    excluded_workflows: list[str],
    excluded_workflow_patterns: list[str],
    branch: str,
    filters_by_branch: bool,
) -> bool:
    name = run.get('name') or ''
    if dependabot_update_head(name):
        return False
    if name in excluded_workflows:
        return False
    if any(fnmatch(name, pattern) for pattern in excluded_workflow_patterns):
        logging.debug('Skipping workflow %s matching exclusion pattern', name)
        return False
    if filters_by_branch:
        head_branch = run.get('head_branch')
        if head_branch is not None and head_branch != branch:
            logging.debug(
                'Skipping %s run %s on branch %s (want %s)',
                name,
                run.get('id'),
                head_branch,
                branch,
            )
            return False
    return True


def latest_workflow_runs(
    runs: list[dict],
    *,
    excluded_workflows: list[str],
    excluded_workflow_patterns: list[str],
    branch: str,
    filters_by_branch: bool,
) -> list[dict]:
    jobs = []
    filtered = [
        run for run in runs
        if include_workflow_run(
            run,
            excluded_workflows=excluded_workflows,
            excluded_workflow_patterns=excluded_workflow_patterns,
            branch=branch,
            filters_by_branch=filters_by_branch,
        )
    ]
    keyed = sorted(
        filtered,
        key=lambda run: dependabot_update_head(run.get("name") or "") or (run.get("name") or ""),
    )
    for _, group in groupby(
        keyed,
        key=lambda run: dependabot_update_head(run.get("name") or "") or (run.get("name") or ""),
    ):
        newest = max(
            group,
            key=lambda run: run.get("created_at") or "",
        )
        jobs.append(newest)
    return jobs


async def github_paged_list(
    session: ClientSession,
    url: str,
    *,
    token: str | None,
    extra: dict[str, str] | None = None,
    allow_public_retry: bool,
    empty_on_404: bool,
) -> list[object] | None:
    """Fetch open-state list pages. None means unavailable."""
    params: dict[str, str] = {
        "state": "open",
        "per_page": _ALERT_PAGE_SIZE,
        **(extra or {}),
    }
    headers = github_auth_headers(token) if token else github_public_headers()
    next_url: str | None = url
    collected: list[object] = []
    pages = 0
    public_retried = False
    while next_url and pages < _ALERT_PAGE_CAP:
        resp = await session.get(
            next_url,
            params=params if pages == 0 else None,
            headers=headers,
        )
        status = resp.status
        link = resp.headers.get("Link")
        if (
            status in {401, 403}
            and allow_public_retry
            and token
            and not public_retried
            and pages == 0
        ):
            await resp.release()
            headers = github_public_headers()
            public_retried = True
            logging.warning(
                'GitHub %s returned %s; retrying without credentials',
                url,
                status,
            )
            continue
        if status == 404:
            await resp.release()
            if pages == 0:
                return [] if empty_on_404 else None
            return collected
        if status != 200:
            await resp.release()
            return None if pages == 0 else collected
        payload = await resp.json()
        if not isinstance(payload, list):
            return None if pages == 0 else collected
        collected.extend(payload)
        next_url = link_rel_next(link)
        pages += 1
        params = {}
    return collected


def map_github_run_status(status: str, conclusion: str | None) -> CiResult:
    """Map a GitHub Actions run onto the board's priority statuses.

    Cancelled/skipped/neutral do not pollute the aggregate (PASS).
    Waiting (concurrency) and approval gates stay descriptive.
    """
    if conclusion is None:
        if status == "in_progress":
            return CiResult.RUNNING
        if status in {"waiting", "queued", "pending"}:
            return CiResult.WAITING
        return CiResult.UNKNOWN
    if status != "completed":
        return CiResult.UNKNOWN
    if conclusion in {"failure", "timed_out", "startup_failure"}:
        return CiResult.FAIL
    if conclusion == "success":
        return CiResult.PASS
    if conclusion == "action_required":
        return CiResult.APPROVAL
    if conclusion in {"cancelled", "skipped", "neutral", "stale"}:
        return CiResult.PASS
    return CiResult.UNKNOWN


_FAILED_JOB_CONCLUSIONS = frozenset({"failure", "timed_out", "startup_failure"})
_IGNORED_JOB_CONCLUSIONS = frozenset({
    "success",
    "cancelled",
    "skipped",
    "neutral",
    "stale",
})


def run_has_failed_job(jobs: list[object]) -> bool | None:
    """Whether a workflow run's jobs include a real failure.

    Cancelled, skipped, and successful jobs do not count. CodeQL's language
    matrix cancels legs that never start, and GitHub still marks the workflow
    conclusion as failure. None means the list is incomplete, so the workflow
    conclusion should stand.
    """
    if not jobs:
        return None
    for job in jobs:
        if not isinstance(job, dict):
            return None
        conclusion = job.get("conclusion")
        if conclusion in _FAILED_JOB_CONCLUSIONS:
            return True
        if conclusion not in _IGNORED_JOB_CONCLUSIONS:
            return None
    return False


def link_rel_next(link_header: str | None) -> str | None:
    if not link_header:
        return None
    for part in link_header.split(","):
        trimmed = part.strip()
        if 'rel="next"' not in trimmed.lower():
            continue
        start = trimmed.find("<")
        end = trimmed.find(">", start + 1)
        if start == -1 or end == -1:
            continue
        return trimmed[start + 1:end]
    return None


class GitHubAction(IntegrationAdapter):
    def __init__(
        self,
        *,
        username: str,
        repo: str,
        token: str | None = None,
        excluded_workflows: list[str] | None = None,
        excluded_workflow_patterns: list[str] | None = None,
        branch: str = "main",
    ):
        self.username = username
        self.repo = repo
        self.token = token or os.getenv("GITHUB_TOKEN")
        self.excluded_workflows = excluded_workflows or []
        self.excluded_workflow_patterns = excluded_workflow_patterns or []
        self.branch = branch

    def get_type(self) -> IntegrationType:
        return IntegrationType.GITHUB

    @property
    def filters_by_branch(self) -> bool:
        return bool(self.branch) and self.branch != ALL_BRANCHES

    async def _active_workflow_ids(self, session: ClientSession) -> set[int]:
        """Workflow IDs that still have YAML and are enabled (state=active).

        Deleted workflows remain in run history but can never run again; hide them.
        """
        base = 'https://api.github.com'
        url = f'{base}/repos/{self.username}/{self.repo}/actions/workflows'
        logging.debug('Calling %s', url)
        payload = await github_get_json(
            session,
            url,
            {'per_page': '100'},
            token=self.token,
        )
        workflows = payload.get('workflows') or [] if isinstance(payload, dict) else []
        active_ids = {
            workflow['id']
            for workflow in workflows
            if workflow.get('state') == 'active' and workflow.get('id') is not None
        }
        logging.debug(
            'Active workflows for %s/%s: %s',
            self.username,
            self.repo,
            sorted(active_ids),
        )
        return active_ids

    async def get_latest(self, session: ClientSession) -> list[BuildStatus]:
        base = 'https://api.github.com'
        active_ids = await self._active_workflow_ids(session)

        url = f'{base}/repos/{self.username}/{self.repo}/actions/runs'
        params: dict[str, str] = {'per_page': '100'}
        if self.filters_by_branch:
            params['branch'] = self.branch

        logging.debug('Calling %s (branch=%s)', url, self.branch)

        payload = await github_get_json(session, url, params, token=self.token)
        workflow_runs = (
            payload.get('workflow_runs') or [] if isinstance(payload, dict) else []
        )
        runs = [
            run
            for run in workflow_runs
            if run.get('workflow_id') in active_ids
        ]
        runs = self.get_unique_latest_jobs(runs)
        response = [await self._map_run(session, run) for run in runs]
        logging.info('Called %s (branch=%s)', url, self.branch)
        logging.info('Response %s', response)
        return response

    async def _map_run(self, session: ClientSession, run: dict) -> BuildStatus:
        mapped = GitHubAction.map_result(run)
        if mapped["status"] != CiResult.FAIL:
            return mapped
        jobs = await self._latest_jobs(session, run.get("id"))
        if run_has_failed_job(jobs or []) is False:
            mapped["status"] = CiResult.PASS
        return mapped

    async def _latest_jobs(self, session: ClientSession, run_id: object) -> list[object] | None:
        if not isinstance(run_id, int):
            return None
        url = (
            f"https://api.github.com/repos/{self.username}/{self.repo}"
            f"/actions/runs/{run_id}/jobs"
        )
        try:
            payload = await github_get_json(
                session,
                url,
                {"filter": "latest", "per_page": "100"},
                token=self.token,
            )
        except (APIError, ClientError):
            logging.warning(
                "GitHub jobs unavailable for %s/%s run %s",
                self.username,
                self.repo,
                run_id,
            )
            return None
        if not isinstance(payload, dict):
            return None
        jobs = payload.get("jobs")
        total = payload.get("total_count")
        if not isinstance(jobs, list):
            return None
        if isinstance(total, int) and total > len(jobs):
            return None
        return jobs

    async def open_pull_requests(self, session: ClientSession) -> PullRequests | None:
        base = 'https://api.github.com'
        url = f'{base}/repos/{self.username}/{self.repo}/pulls'
        payload = await github_paged_list(
            session,
            url,
            token=self.token,
            allow_public_retry=True,
            empty_on_404=False,
        )
        if payload is None:
            logging.warning(
                'GitHub pull requests unavailable for %s/%s',
                self.username,
                self.repo,
            )
            return None
        return github_pull_requests_payload(
            self.username,
            self.repo,
            _map_items(payload, map_pull_request),
        )

    async def security_findings(self, session: ClientSession) -> SecurityFindings | None:
        """Open Dependabot (vulnerabilities) + CodeQL alerts with item rows."""
        if not self.token:
            return None
        base = f"https://api.github.com/repos/{self.username}/{self.repo}"
        try:
            vuln_rows, codeql_rows = await asyncio.gather(
                github_paged_list(
                    session,
                    f"{base}/dependabot/alerts",
                    token=self.token,
                    allow_public_retry=False,
                    empty_on_404=True,
                ),
                github_paged_list(
                    session,
                    f"{base}/code-scanning/alerts",
                    token=self.token,
                    extra={"tool_name": "CodeQL"},
                    allow_public_retry=False,
                    empty_on_404=True,
                ),
            )
        except Exception:
            logging.warning(
                "GitHub security findings unavailable for %s/%s",
                self.username,
                self.repo,
            )
            return None
        if vuln_rows is None and codeql_rows is None:
            return None
        payload = github_security_payload(
            self.username,
            self.repo,
            vulnerabilities=_map_items(vuln_rows or [], map_dependabot_alert),
            codeql=_map_items(codeql_rows or [], map_codeql_alert),
        )
        sonar_token = os.environ.get("SONARQUBE_TOKEN", "").strip()
        if sonar_token:
            sonar_items = await self._open_sonar_issues(session, sonar_token)
            if sonar_items is not None:
                project = sonar_project_key(self.repo)
                payload["sonar"] = _security_source(
                    f"{_SONAR_CLOUD}/project/issues?id={project}&resolved=false",
                    sonar_items,
                )
                payload["count"] += len(sonar_items)
        return payload

    async def _open_sonar_issues(
        self,
        session: ClientSession,
        token: str,
    ) -> list[SecurityFinding] | None:
        project = sonar_project_key(self.repo)
        org = os.environ.get("SONARQUBE_ORG", _DEFAULT_SONAR_ORG).strip() or _DEFAULT_SONAR_ORG
        try:
            async with session.get(
                f"{_SONAR_CLOUD}/api/issues/search",
                params={
                    "organization": org,
                    "projects": project,
                    "resolved": "false",
                    "ps": "100",
                },
                headers={"Authorization": f"Bearer {token}"},
            ) as response:
                if response.status != 200:
                    logging.warning(
                        "SonarCloud issues unavailable for %s/%s (%s)",
                        self.username,
                        self.repo,
                        response.status,
                    )
                    return None
                body = await response.json()
        except (ClientError, TimeoutError, ValueError):
            logging.warning(
                "SonarCloud issues unavailable for %s/%s",
                self.username,
                self.repo,
            )
            return None
        issues = body.get("issues") if isinstance(body, dict) else None
        if not isinstance(issues, list):
            return None
        return _map_items(issues, lambda issue: map_sonar_issue(issue, project))

    @staticmethod
    def map_result(latest) -> BuildStatus:
        return BuildStatus(
            type=IntegrationType.GITHUB,
            vcs=latest["html_url"],
            id=latest["id"],
            name=latest["name"],
            start=latest["created_at"],
            status=map_github_run_status(latest["status"], latest["conclusion"]),
        )

    @staticmethod
    def _map_status(status: str, conclusion: str | None) -> CiResult:
        return map_github_run_status(status, conclusion)

    @staticmethod
    def workflow_identity_key(name: str) -> str:
        """Stable key for 'latest per workflow'."""
        return dependabot_update_head(name) or (name or "")

    def get_unique_latest_jobs(self, runs: list[dict]) -> list[dict]:
        return latest_workflow_runs(
            runs,
            excluded_workflows=self.excluded_workflows,
            excluded_workflow_patterns=self.excluded_workflow_patterns,
            branch=self.branch,
            filters_by_branch=self.filters_by_branch,
        )


if __name__ == "__main__":
    import argparse
    import asyncio
    import sys

    parser = argparse.ArgumentParser()

    parser.add_argument('--username', help='repo username')
    parser.add_argument('--repo', help='repo to query')
    parser.add_argument(
        '--branch',
        default='main',
        help='branch to monitor, or * for all branches',
    )

    args = parser.parse_args()

    screen_handler = logging.StreamHandler(stream=sys.stdout)
    logger = logging.getLogger()
    logger.setLevel(logging.DEBUG)
    logger.addHandler(screen_handler)

    async def _main():
        async with ClientSession() as session:
            action = GitHubAction(
                username=args.username,
                repo=args.repo,
                branch=args.branch,
                token=os.getenv('GITHUB_TOKEN'),
            )
            result = await action.get_latest(session)
            print(result)

    asyncio.run(_main())
