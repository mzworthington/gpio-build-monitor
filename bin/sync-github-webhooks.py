#!/usr/bin/env python3
"""Sync GH_WEBHOOK_SECRET on the monitor repo and GitHub repo webhooks."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

DEFAULT_WEBHOOK_URL = "https://monitor.mzworthington.co.uk/webhooks/github"
DEFAULT_MONITOR_REPO = "mzworthington/gpio-build-monitor"
WEBHOOK_EVENTS = [
    "workflow_run",
    "pull_request",
    "dependabot_alert",
    "code_scanning_alert",
]


def parse_github_repos(config_path: Path) -> list[str]:
    """Return active GITHUB owner/repo slugs from integrations.yaml."""
    try:
        import yaml  # type: ignore[import-untyped]
    except ImportError:
        yaml = None

    if yaml is not None:
        data = yaml.safe_load(config_path.read_text(encoding="utf-8")) or {}
        return [
            f"{item['username']}/{item['repo']}"
            for item in data.get("integrations") or []
            if item.get("type") == "GITHUB" and item.get("username") and item.get("repo")
        ]

    items: list[dict[str, str]] = []
    cur: dict[str, str] = {}
    for raw in config_path.read_text(encoding="utf-8").splitlines():
        line = raw.split("#", 1)[0].strip()
        if not line:
            continue
        if line.startswith("- "):
            if cur:
                items.append(cur)
            cur = {}
            line = line[2:].strip()
        key, sep, value = line.partition(":")
        stripped_value = value.strip().strip("'\"")
        if sep and key and stripped_value and all(ch.isalnum() or ch == "_" for ch in key):
            cur[key] = stripped_value
    if cur:
        items.append(cur)

    return [
        f"{item['username']}/{item['repo']}"
        for item in items
        if item.get("type") == "GITHUB" and item.get("username") and item.get("repo")
    ]


def set_monitor_secret(monitor_repo: str, secret: str) -> None:
    """Store GH_WEBHOOK_SECRET on the monitor repo for the CI/CD pipeline."""
    print(f"Setting GitHub Actions secret GH_WEBHOOK_SECRET on {monitor_repo}...")
    subprocess.run(
        ["gh", "secret", "set", "GH_WEBHOOK_SECRET", "-R", monitor_repo],
        input=secret,
        text=True,
        check=True,
    )


def sync_repo_hook(slug: str, webhook_url: str, secret: str) -> None:
    """Create or update the webhook on a single GitHub repository."""
    result = subprocess.run(
        ["gh", "api", f"repos/{slug}/hooks"],
        capture_output=True,
        text=True,
        check=True,
    )
    hooks = json.loads(result.stdout)
    existing = next(
        (h for h in hooks if (h.get("config") or {}).get("url") == webhook_url),
        None,
    )

    payload: dict[str, object] = {
        "active": True,
        "events": WEBHOOK_EVENTS,
        "config": {
            "url": webhook_url,
            "content_type": "json",
            "secret": secret,
        },
    }

    if existing:
        hook_id = existing["id"]
        print(f"Updating hook #{hook_id} on {slug}...")
        subprocess.run(
            ["gh", "api", f"repos/{slug}/hooks/{hook_id}", "-X", "PATCH", "--input", "-"],
            input=json.dumps(payload),
            stdout=subprocess.DEVNULL,
            text=True,
            check=True,
        )
    else:
        print(f"Creating hook on {slug}...")
        payload["name"] = "web"
        subprocess.run(
            ["gh", "api", f"repos/{slug}/hooks", "-X", "POST", "--input", "-"],
            input=json.dumps(payload),
            stdout=subprocess.DEVNULL,
            text=True,
            check=True,
        )


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--skip-gh-secret",
        action="store_true",
        help="Skip updating GH_WEBHOOK_SECRET on the monitor repo",
    )
    parser.add_argument("--dry-run", action="store_true", help="Print target repos without calling gh")
    args = parser.parse_args()

    webhook_url = os.environ.get("WEBHOOK_URL", DEFAULT_WEBHOOK_URL)
    monitor_repo = os.environ.get("MONITOR_REPO", DEFAULT_MONITOR_REPO)
    config_path = Path(os.environ.get("CONF_FILE", root / "monitor/api/monitor/integrations.yaml"))

    if not config_path.is_file():
        print(f"Missing {config_path} - commit integrations.yaml or set CONF_FILE", file=sys.stderr)
        return 1

    repos = parse_github_repos(config_path)
    if not repos:
        print(f"Error: No GITHUB integrations found in {config_path}", file=sys.stderr)
        return 1

    if args.dry_run:
        if not args.skip_gh_secret:
            print(f"(dry-run) Monitor repo target: {monitor_repo}")
        print(f"(dry-run) Webhook URL: {webhook_url}")
        for slug in repos:
            print(f"(dry-run) Repo: {slug}")
        return 0

    secret = os.environ.get("GITHUB_WEBHOOK_SECRET", "")
    if not secret:
        print("Error: GITHUB_WEBHOOK_SECRET is not set.", file=sys.stderr)
        print('Generate one with: export GITHUB_WEBHOOK_SECRET="$(openssl rand -hex 32)"', file=sys.stderr)
        return 1

    if shutil.which("gh") is None:
        print("Error: gh CLI is required.", file=sys.stderr)
        return 1

    if not args.skip_gh_secret:
        set_monitor_secret(monitor_repo, secret)

    for slug in repos:
        sync_repo_hook(slug, webhook_url, secret)

    print(f"✓ Synced {len(repos)} repositories to {webhook_url}")
    print(f"Note: Push to main on {monitor_repo} (or re-run CI/CD) to deploy GITHUB_WEBHOOK_SECRET to the Worker.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
