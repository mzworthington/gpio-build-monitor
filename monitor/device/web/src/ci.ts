export type CiResult =
  | 'PASS'
  | 'FAIL'
  | 'RUNNING'
  | 'WAITING'
  | 'APPROVAL'
  | 'UNKNOWN'
  | 'CONNECTION_ERROR'
  | 'NONE';

export type AggregateStatus =
  | 'PASS'
  | 'FAIL'
  | 'APPROVAL'
  | 'UNKNOWN'
  | 'CONNECTION_ERROR'
  | 'NONE'
  | 'RUNNING'
  | 'WAITING';

const IN_PROGRESS = new Set<string>(['RUNNING', 'WAITING']);

export interface SecurityFinding {
  number: number;
  title: string;
  severity: string | null;
  url: string;
  state: string;
  key?: string;
  rule?: string;
}

export interface SecuritySource {
  count: number;
  url: string;
  items: SecurityFinding[];
}

export interface SecurityFindings {
  count: number;
  url: string;
  vulnerabilities: SecuritySource;
  codeql: SecuritySource;
  sonar?: SecuritySource;
}

export interface PullRequestItem {
  number: number;
  title: string;
  url: string;
  draft: boolean;
}

export interface PullRequests {
  count: number;
  url: string;
  items: PullRequestItem[];
}

export interface BuildDetail {
  repo: string;
  workflow: string;
  status: string;
  url: string;
  pull_requests?: PullRequests | null;
  security?: SecurityFindings | null;
}

export interface RepoMeta {
  label?: string;
  site?: string;
  order?: number;
}

export interface StatusPayload {
  type: 'status';
  fetching: boolean;
  status: AggregateStatus;
  is_running: boolean;
  builds: BuildDetail[];
  poll_in_seconds: number;
  last_checked_at: number | null;
  next_check_at: number | null;
  repo_meta?: Record<string, RepoMeta>;
}

export const STATUS_LABELS: Record<string, string> = {
  PASS: 'Passing',
  FAIL: 'Needs attention',
  CONNECTION_ERROR: 'Unreachable',
  APPROVAL: 'Needs approval',
  WAITING: 'Waiting',
  RUNNING: 'Running',
  UNKNOWN: 'Unknown',
  NONE: 'Idle',
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? 'Unknown';
}

export function repoMetaByRepo(config?: MonitorConfig): Record<string, RepoMeta> {
  const byRepo: Record<string, RepoMeta> = {};
  if (!config) return byRepo;
  config.integrations.forEach((item, index) => {
    const key = `${item.username}/${item.repo}`;
    if (key in byRepo) return;
    const meta: RepoMeta = { order: index };
    const label = item.label?.trim();
    const site = item.site?.trim();
    if (label) meta.label = label;
    if (site) meta.site = site;
    byRepo[key] = meta;
  });
  return byRepo;
}

export interface IntegrationConfig {
  type: 'GITHUB' | 'CIRCLECI';
  username: string;
  repo: string;
  branch?: string;
  label?: string;
  site?: string;
  sonarProjectKey?: string;
  excluded_workflows?: string[];
  excluded_workflow_patterns?: string[];
}

export interface MonitorConfig {
  poll_in_seconds: number;
  integrations: IntegrationConfig[];
}

export function emptyPayload(pollInSeconds: number): StatusPayload {
  return {
    type: 'status',
    fetching: false,
    status: 'NONE',
    is_running: false,
    builds: [],
    poll_in_seconds: pollInSeconds,
    last_checked_at: null,
    next_check_at: null,
  };
}

function fetchErrorOnly(builds: BuildDetail[]): boolean {
  return builds.length > 0 && builds.every((build) => build.status === 'CONNECTION_ERROR');
}

function buildsByRepo(builds: BuildDetail[]): Map<string, BuildDetail[]> {
  const byRepo = new Map<string, BuildDetail[]>();
  for (const build of builds) {
    const group = byRepo.get(build.repo);
    if (group) {
      group.push(build);
    } else {
      byRepo.set(build.repo, [build]);
    }
  }
  return byRepo;
}

export function keepLastValidPayload(
  previous: StatusPayload | undefined,
  next: StatusPayload,
): StatusPayload {
  if (!previous || previous.builds.length === 0) {
    return next;
  }
  if (next.builds.length === 0) {
    // Durable Object startup hydrates with an empty payload whose timestamps
    // are null. Keep the stored schedule so a wake does not look stale and
    // start a GitHub refresh on every status read.
    return {
      ...previous,
      fetching: next.fetching,
      last_checked_at: next.last_checked_at ?? previous.last_checked_at,
      next_check_at: next.next_check_at ?? previous.next_check_at,
      poll_in_seconds: next.poll_in_seconds,
    };
  }
  const previousByRepo = buildsByRepo(previous.builds);
  const nextByRepo = buildsByRepo(next.builds);
  const builds: BuildDetail[] = [];
  const repos = new Set([...previousByRepo.keys(), ...nextByRepo.keys()]);
  for (const repo of [...repos].sort((a, b) => a.localeCompare(b))) {
    const incoming = nextByRepo.get(repo);
    const remembered = previousByRepo.get(repo);
    if (incoming && fetchErrorOnly(incoming) && remembered && !fetchErrorOnly(remembered)) {
      builds.push(
        ...remembered.map((build) => {
          const { pull_requests: _pulls, ...rest } = build;
          return rest;
        }),
      );
    } else if (incoming) {
      builds.push(...incoming);
    }
  }
  const { status, is_running } = aggregate(builds);
  return { ...next, status, is_running, builds };
}

export function aggregate(builds: BuildDetail[]): {
  status: AggregateStatus;
  is_running: boolean;
} {
  // Priority: FAIL > fetch error > approval > all PASS.
  // RUNNING/WAITING elevate the dial via is_running + build statuses.
  const is_running = builds.some((b) => IN_PROGRESS.has(b.status));
  const settled = builds.filter((b) => !IN_PROGRESS.has(b.status));
  if (settled.length === 0) {
    if (!is_running) {
      return { status: 'NONE', is_running };
    }
    const waitingOnly =
      builds.some((build) => build.status === 'WAITING') &&
      !builds.some((build) => build.status === 'RUNNING');
    return { status: waitingOnly ? 'WAITING' : 'RUNNING', is_running };
  }
  if (settled.some((b) => b.status === 'FAIL')) {
    return { status: 'FAIL', is_running };
  }
  if (settled.some((b) => b.status === 'CONNECTION_ERROR')) {
    return { status: 'CONNECTION_ERROR', is_running };
  }
  if (settled.some((b) => b.status === 'APPROVAL')) {
    return { status: 'APPROVAL', is_running };
  }
  if (settled.every((b) => b.status === 'PASS')) {
    return { status: 'PASS', is_running };
  }
  return { status: 'UNKNOWN', is_running };
}

function matchGlob(name: string, pattern: string): boolean {
  // Minimal fnmatch-style: * and ? only.
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`).test(name);
}

/** Dependabot version-check display names (`… - Update #N`). */
const DEPENDABOT_UPDATE_KEY =
  /^(?<head>.+?)(?: for .+?)? - Update #\d+$/;

export function workflowIdentityKey(name: string): string {
  const match = DEPENDABOT_UPDATE_KEY.exec(name || '');
  return match?.groups?.head ?? name ?? '';
}

function mapGithubConclusion(run: {
  status: string;
  conclusion: string | null;
}): CiResult {
  const { status, conclusion } = run;
  if (conclusion == null) {
    if (status === 'in_progress') return 'RUNNING';
    if (status === 'waiting' || status === 'queued' || status === 'pending') {
      return 'WAITING';
    }
    return 'UNKNOWN';
  }
  if (status !== 'completed') return 'UNKNOWN';
  if (
    conclusion === 'failure' ||
    conclusion === 'timed_out' ||
    conclusion === 'startup_failure'
  ) {
    return 'FAIL';
  }
  if (conclusion === 'success') return 'PASS';
  if (conclusion === 'action_required') return 'APPROVAL';
  // cancelled / skipped / neutral / stale — ignore for the desk board
  if (
    conclusion === 'cancelled' ||
    conclusion === 'skipped' ||
    conclusion === 'neutral' ||
    conclusion === 'stale'
  ) {
    return 'PASS';
  }
  return 'UNKNOWN';
}

const FAILED_JOB_CONCLUSIONS = new Set(['failure', 'timed_out', 'startup_failure']);
const IGNORED_JOB_CONCLUSIONS = new Set([
  'success',
  'cancelled',
  'skipped',
  'neutral',
  'stale',
]);

/**
 * True when a job actually failed. False when every job is success, cancelled,
 * skipped, neutral, or stale. Null when the list is incomplete.
 *
 * CodeQL's language matrix cancels legs that never start, and GitHub still
 * marks the workflow run conclusion as failure. Those are not failed jobs.
 */
export function runHasFailedJob(
  jobs: Array<{ conclusion?: string | null }>,
): boolean | null {
  if (jobs.length === 0) return null;
  for (const job of jobs) {
    const conclusion = job.conclusion ?? null;
    if (conclusion && FAILED_JOB_CONCLUSIONS.has(conclusion)) return true;
    if (!conclusion || !IGNORED_JOB_CONCLUSIONS.has(conclusion)) return null;
  }
  return false;
}

function noteGithubRateLimit(resp: Response): void {
  if (resp.status !== 403 && resp.status !== 429) return;
  const remaining = resp.headers.get('X-RateLimit-Remaining');
  const reset = Number(resp.headers.get('X-RateLimit-Reset'));
  const retryAfter = Number(resp.headers.get('Retry-After'));
  let until = 0;
  if (remaining === '0') {
    until = Number.isFinite(reset) && reset > 0 ? reset * 1000 : Date.now() + 60_000;
  } else if (resp.status === 429 && Number.isFinite(reset) && reset > 0) {
    until = reset * 1000;
  }
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    until = Math.max(until, Date.now() + retryAfter * 1000);
  } else if (resp.status === 429 && until === 0) {
    until = Date.now() + 60_000;
  }
  if (until > githubSkipPublicUntilMs) githubSkipPublicUntilMs = until;
}

function mapCircleStatus(status: string): CiResult {
  switch (status) {
    case 'success':
      return 'PASS';
    case 'failed':
    case 'error':
      return 'FAIL';
    case 'running':
    case 'failing':
      return 'RUNNING';
    case 'on_hold':
      return 'APPROVAL';
    case 'canceled':
    case 'cancelled':
    case 'not_run':
    case 'unauthorized':
      return 'PASS';
    default:
      return 'UNKNOWN';
  }
}

function githubPublicHeaders(): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'gpio-build-monitor-worker',
  };
}

function githubHeaders(token: string): HeadersInit {
  return {
    ...githubPublicHeaders(),
    Authorization: `Bearer ${token}`,
  };
}

let githubPublicLock: Promise<void> = Promise.resolve();
let githubSkipPublicUntilMs = 0;

export function resetGithubPublicClient(): void {
  githubPublicLock = Promise.resolve();
  githubSkipPublicUntilMs = 0;
}

export function githubPollDelaySeconds(configured: number): number {
  const wait = Math.ceil((githubSkipPublicUntilMs - Date.now()) / 1000);
  if (wait <= 0) return configured;
  return Math.max(configured, wait);
}

async function githubGet(url: URL, token: string): Promise<Response> {
  const authed = await fetch(url, { headers: githubHeaders(token) });
  if (authed.status === 429) noteGithubRateLimit(authed);
  if (authed.ok || (authed.status !== 401 && authed.status !== 403)) {
    return authed;
  }

  const queued = githubPublicLock.then(async () => {
    if (Date.now() < githubSkipPublicUntilMs) {
      return authed;
    }
    const pub = await fetch(url, { headers: githubPublicHeaders() });
    noteGithubRateLimit(pub);
    return pub;
  });
  githubPublicLock = queued.then(
    () => undefined,
    () => undefined,
  );
  return queued;
}

/** Workflow IDs that still have YAML and are enabled (state=active). */
async function fetchActiveGithubWorkflowIds(
  repo: string,
  token: string,
): Promise<Set<number> | null> {
  const url = new URL(
    `https://api.github.com/repos/${repo}/actions/workflows`,
  );
  url.searchParams.set('per_page', '100');
  const resp = await githubGet(url, token);
  if (!resp.ok) {
    return null;
  }
  const payload = (await resp.json()) as {
    workflows?: Array<{ id: number; state?: string }>;
  };
  return new Set(
    (payload.workflows ?? [])
      .filter((workflow) => workflow.state === 'active')
      .map((workflow) => workflow.id),
  );
}

async function fetchGithub(
  integration: IntegrationConfig,
  token: string | undefined,
): Promise<BuildDetail[]> {
  const repo = `${integration.username}/${integration.repo}`;
  if (!token) {
    return [
      {
        repo,
        workflow: '(missing GITHUB_TOKEN)',
        status: 'CONNECTION_ERROR',
        url: `https://github.com/${repo}`,
      },
    ];
  }

  const activeIds = await fetchActiveGithubWorkflowIds(repo, token);
  if (activeIds == null) {
    return [
      {
        repo,
        workflow: '(github workflows)',
        status: 'CONNECTION_ERROR',
        url: `https://github.com/${repo}`,
      },
    ];
  }

  const url = new URL(`https://api.github.com/repos/${repo}/actions/runs`);
  url.searchParams.set('per_page', '100');
  const branch = integration.branch ?? 'main';
  if (branch && branch !== '*') {
    url.searchParams.set('branch', branch);
  }

  const [resp, pullGlance, security] = await Promise.all([
    githubGet(url, token),
    fetchGithubOpenPulls(repo, token),
    fetchGithubSecurity(repo, token),
  ]);
  if (!resp.ok) {
    return [
      {
        repo,
        workflow: `(github ${resp.status})`,
        status: 'CONNECTION_ERROR',
        url: `https://github.com/${repo}`,
        pull_requests: pullGlance,
        security,
      },
    ];
  }

  const payload = (await resp.json()) as {
    workflow_runs?: Array<{
      id: number;
      workflow_id?: number;
      name: string;
      html_url: string;
      status: string;
      conclusion: string | null;
      created_at?: string;
      head_branch?: string;
    }>;
  };
  // Drop runs for deleted/disabled workflows (YAML gone or not runnable).
  const runs = (payload.workflow_runs ?? []).filter(
    (run) => run.workflow_id != null && activeIds.has(run.workflow_id),
  );

  const excluded = new Set(integration.excluded_workflows ?? []);
  const patterns = integration.excluded_workflow_patterns ?? [];
  type Run = (typeof runs)[number];
  const latestByKey = new Map<string, Run>();

  for (const run of runs) {
    const name = run.name || '';
    if (DEPENDABOT_UPDATE_KEY.test(name)) continue;
    if (excluded.has(name)) continue;
    if (patterns.some((p) => matchGlob(name, p))) continue;
    if (branch && branch !== '*' && run.head_branch && run.head_branch !== branch) {
      continue;
    }
    const key = workflowIdentityKey(name);
    const existing = latestByKey.get(key);
    if (
      !existing ||
      (run.created_at || '') > (existing.created_at || '')
    ) {
      latestByKey.set(key, run);
    }
  }

  return Promise.all(
    [...latestByKey.values()].map(async (run) => {
      let status = mapGithubConclusion(run);
      if (status === 'FAIL') {
        const failedJob = await workflowRunHasFailedJob(repo, run.id, token);
        if (failedJob === false) status = 'PASS';
      }
      return {
        repo,
        workflow: run.name,
        status,
        url: run.html_url,
        pull_requests: pullGlance,
        security,
      };
    }),
  );
}

async function workflowRunHasFailedJob(
  repo: string,
  runId: number,
  token: string,
): Promise<boolean | null> {
  try {
    const url = new URL(
      `https://api.github.com/repos/${repo}/actions/runs/${runId}/jobs`,
    );
    url.searchParams.set('filter', 'latest');
    url.searchParams.set('per_page', '100');
    const resp = await githubGet(url, token);
    if (!resp.ok) return null;
    const payload = (await resp.json()) as {
      total_count?: number;
      jobs?: Array<{ conclusion?: string | null }>;
    };
    const jobs = payload.jobs ?? [];
    if (typeof payload.total_count === 'number' && payload.total_count > jobs.length) {
      return null;
    }
    return runHasFailedJob(jobs);
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function nestedRecord(parent: Record<string, unknown>, key: string): Record<string, unknown> {
  return asRecord(parent[key]) ?? {};
}

function mapItems<T>(payload: unknown[], mapper: (row: unknown) => T | null): T[] {
  const items: T[] = [];
  for (const row of payload) {
    const mapped = mapper(row);
    if (mapped !== null) {
      items.push(mapped);
    }
  }
  return items;
}

export function mapPullRequest(pull: unknown): PullRequestItem | null {
  const row = asRecord(pull);
  if (!row || typeof row.number !== 'number') {
    return null;
  }
  return {
    number: row.number,
    title: String(row.title || `Pull request #${row.number}`),
    url: String(row.html_url || ''),
    draft: Boolean(row.draft),
  };
}

export function mapDependabotAlert(alert: unknown): SecurityFinding | null {
  const row = asRecord(alert);
  if (!row || typeof row.number !== 'number') {
    return null;
  }
  const advisory = nestedRecord(row, 'security_advisory');
  const vuln = nestedRecord(row, 'security_vulnerability');
  const pkg = nestedRecord(nestedRecord(row, 'dependency'), 'package');
  const title = advisory.summary || pkg.name || `Dependabot alert #${row.number}`;
  const severity = vuln.severity || advisory.severity;
  return {
    number: row.number,
    title: String(title),
    severity: severity ? String(severity) : null,
    url: String(row.html_url || ''),
    state: String(row.state || 'open'),
  };
}

export function mapCodeqlAlert(alert: unknown): SecurityFinding | null {
  const row = asRecord(alert);
  if (!row || typeof row.number !== 'number') {
    return null;
  }
  const rule = nestedRecord(row, 'rule');
  const title = rule.description || rule.id || `CodeQL alert #${row.number}`;
  const severity = rule.security_severity_level || rule.severity;
  return {
    number: row.number,
    title: String(title),
    severity: severity ? String(severity) : null,
    url: String(row.html_url || ''),
    state: String(row.state || 'open'),
  };
}

export function githubPullRequests(repo: string, items: PullRequestItem[]): PullRequests {
  return {
    count: items.length,
    url: `https://github.com/${repo}/pulls`,
    items,
  };
}

async function fetchGithubOpenPulls(
  repo: string,
  token: string,
): Promise<PullRequests | null> {
  try {
    const rows = await listOpenGithubPages(
      `https://api.github.com/repos/${repo}/pulls`,
      (url) => githubGet(url, token),
      {},
      { emptyOn404: false },
    );
    if (rows == null) {
      return null;
    }
    return githubPullRequests(repo, mapItems(rows, mapPullRequest));
  } catch {
    return null;
  }
}

export function githubSecurityFindings(
  repo: string,
  vulnerabilities: SecurityFinding[],
  codeql: SecurityFinding[],
): SecurityFindings {
  const url = `https://github.com/${repo}/security`;
  return {
    count: vulnerabilities.length + codeql.length,
    url,
    vulnerabilities: {
      count: vulnerabilities.length,
      url: `${url}/dependabot`,
      items: vulnerabilities,
    },
    codeql: { count: codeql.length, url: `${url}/code-scanning`, items: codeql },
  };
}

function linkRelNext(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(',')) {
    const trimmed = part.trim();
    if (!trimmed.toLowerCase().includes('rel="next"')) {
      continue;
    }
    const start = trimmed.indexOf('<');
    const end = trimmed.indexOf('>', start + 1);
    if (start === -1 || end === -1) {
      continue;
    }
    return trimmed.slice(start + 1, end);
  }
  return null;
}

async function listOpenGithubPages(
  startUrl: string,
  get: (url: URL) => Promise<Response>,
  extra: Record<string, string> = {},
  { emptyOn404 }: { emptyOn404: boolean },
): Promise<unknown[] | null> {
  const first = new URL(startUrl);
  first.searchParams.set('state', 'open');
  first.searchParams.set('per_page', '100');
  for (const [key, value] of Object.entries(extra)) {
    first.searchParams.set(key, value);
  }

  let nextUrl: string | null = first.toString();
  const collected: unknown[] = [];
  let pages = 0;
  while (nextUrl && pages < 10) {
    const resp = await get(new URL(nextUrl));
    if (resp.status === 404) {
      return pages === 0 ? (emptyOn404 ? [] : null) : collected;
    }
    if (!resp.ok) {
      return pages === 0 ? null : collected;
    }
    const payload = (await resp.json()) as unknown;
    if (!Array.isArray(payload)) {
      return pages === 0 ? null : collected;
    }
    collected.push(...payload);
    nextUrl = linkRelNext(resp.headers.get('Link'));
    pages += 1;
  }
  return collected;
}

async function fetchGithubSecurity(
  repo: string,
  token: string,
): Promise<SecurityFindings | null> {
  const base = `https://api.github.com/repos/${repo}`;
  const get = (url: URL) => fetch(url, { headers: githubHeaders(token) });
  try {
    const [vulnerabilities, codeql] = await Promise.all([
      listOpenGithubPages(`${base}/dependabot/alerts`, get, {}, { emptyOn404: true }),
      listOpenGithubPages(
        `${base}/code-scanning/alerts`,
        get,
        { tool_name: 'CodeQL' },
        { emptyOn404: true },
      ),
    ]);
    if (vulnerabilities == null && codeql == null) {
      return null;
    }
    return githubSecurityFindings(
      repo,
      mapItems(vulnerabilities ?? [], mapDependabotAlert),
      mapItems(codeql ?? [], mapCodeqlAlert),
    );
  } catch {
    return null;
  }
}

async function fetchCircle(
  integration: IntegrationConfig,
  token: string | undefined,
): Promise<BuildDetail[]> {
  const repo = `${integration.username}/${integration.repo}`;
  const vcsUrl = `https://github.com/${repo}`;
  if (!token) {
    return [
      {
        repo,
        workflow: '(fetch)',
        status: 'CONNECTION_ERROR',
        url: '',
      },
    ];
  }

  const slug = `gh/${integration.username}/${integration.repo}`;
  const pipelinesUrl = `https://circleci.com/api/v2/project/${slug}/pipeline`;
  const headers = {
    'Circle-Token': token,
    Accept: 'application/json',
  };

  const pipelinesResp = await fetch(pipelinesUrl, { headers });
  if (!pipelinesResp.ok) {
    return [
      {
        repo,
        workflow: '(fetch)',
        status: 'CONNECTION_ERROR',
        url: '',
      },
    ];
  }

  const pipelines = ((await pipelinesResp.json()) as { items?: Array<{ id: string }> })
    .items ?? [];
  const excluded = new Set(integration.excluded_workflows ?? []);
  const workflowsByName = new Map<
    string,
    { name: string; id: string; status: string; created_at: string }
  >();

  for (const pipeline of pipelines.slice(0, 10)) {
    const workflowsUrl = `https://circleci.com/api/v2/pipeline/${pipeline.id}/workflow`;
    const workflowResp = await fetch(workflowsUrl, { headers });
    if (!workflowResp.ok) {
      return [
        {
          repo,
          workflow: '(fetch)',
          status: 'CONNECTION_ERROR',
          url: '',
        },
      ];
    }
    const items =
      ((await workflowResp.json()) as {
        items?: Array<{
          name: string;
          id: string;
          status: string;
          created_at: string;
        }>;
      }).items ?? [];

    for (const workflow of items) {
      if (excluded.has(workflow.name)) continue;
      const existing = workflowsByName.get(workflow.name);
      if (!existing || workflow.created_at > existing.created_at) {
        workflowsByName.set(workflow.name, workflow);
      }
    }
  }

  return [...workflowsByName.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((workflow) => ({
      repo,
      workflow: workflow.name,
      status: mapCircleStatus(workflow.status),
      url: vcsUrl,
      pull_requests: null,
      security: null,
    }));
}

export async function fetchAllBuilds(
  config: MonitorConfig,
  secrets: { githubToken?: string; circleToken?: string; sonarToken?: string; sonarOrg?: string },
): Promise<BuildDetail[]> {
  const sonarByRepo = await fetchSonarByRepo(config, secrets.sonarToken, secrets.sonarOrg);
  const chunks = await Promise.all(
    config.integrations.map(async (integration) => {
      try {
        if (integration.type === 'GITHUB') {
          return await fetchGithub(integration, secrets.githubToken);
        }
        if (integration.type === 'CIRCLECI') {
          return await fetchCircle(integration, secrets.circleToken);
        }
        return [
          {
            repo: `${integration.username}/${integration.repo}`,
            workflow: '(fetch)',
            status: 'CONNECTION_ERROR',
            url: '',
          },
        ] satisfies BuildDetail[];
      } catch {
        return [
          {
            repo: `${integration.username}/${integration.repo}`,
            workflow: '(fetch)',
            status: 'CONNECTION_ERROR',
            url: '',
          },
        ] satisfies BuildDetail[];
      }
    }),
  );
  return chunks.flat().map((build) => attachSonar(build, sonarByRepo.get(build.repo)));
}

const SONAR_CLOUD = 'https://sonarcloud.io';
const DEFAULT_SONAR_ORG = 'mzworthington';

export function sonarProjectKey(repo: string, override?: string): string {
  const explicit = override?.trim();
  if (explicit) return explicit;
  return `${DEFAULT_SONAR_ORG}_${repo}`;
}

function sonarSeverity(severity: string | undefined): string | null {
  switch ((severity || '').toUpperCase()) {
    case 'BLOCKER':
    case 'CRITICAL':
      return 'critical';
    case 'HIGH':
      return 'high';
    case 'MAJOR':
    case 'MEDIUM':
      return 'medium';
    case 'MINOR':
    case 'LOW':
    case 'INFO':
      return 'low';
    default:
      return null;
  }
}

function mapSonarIssue(issue: unknown, projectKey: string): SecurityFinding | null {
  const row = asRecord(issue);
  if (!row || typeof row.key !== 'string' || row.key.length === 0) return null;
  if (row.project != null && row.project !== projectKey) return null;
  const message = typeof row.message === 'string' && row.message.length > 0 ? row.message : row.key;
  const rule = typeof row.rule === 'string' ? row.rule : undefined;
  return {
    number: 0,
    key: row.key,
    rule,
    title: message,
    severity: sonarSeverity(typeof row.severity === 'string' ? row.severity : undefined),
    url: `${SONAR_CLOUD}/project/issues?id=${encodeURIComponent(projectKey)}&open=${encodeURIComponent(row.key)}`,
    state: typeof row.status === 'string' ? row.status : 'OPEN',
  };
}

function attachSonar(build: BuildDetail, source: SecuritySource | undefined): BuildDetail {
  if (!source) return build;
  const security = build.security;
  if (!security) {
    return {
      ...build,
      security: {
        count: source.count,
        url: source.url,
        vulnerabilities: { count: 0, url: '', items: [] },
        codeql: { count: 0, url: '', items: [] },
        sonar: source,
      },
    };
  }
  return {
    ...build,
    security: {
      ...security,
      count: security.count + source.count,
      sonar: source,
    },
  };
}

async function fetchSonarByRepo(
  config: MonitorConfig,
  token: string | undefined,
  org: string | undefined,
): Promise<Map<string, SecuritySource>> {
  const found = new Map<string, SecuritySource>();
  if (!token) return found;
  const githubRepos = config.integrations.filter((item) => item.type === 'GITHUB');
  if (githubRepos.length === 0) return found;
  const keys = githubRepos.map((item) => ({
    repo: `${item.username}/${item.repo}`,
    projectKey: sonarProjectKey(item.repo, item.sonarProjectKey),
  }));
  const issues = await fetchSonarIssues(
    keys.map((item) => item.projectKey),
    token,
    org?.trim() || DEFAULT_SONAR_ORG,
  );
  if (issues == null) return found;
  for (const item of keys) {
    const rows = issues.get(item.projectKey) ?? [];
    found.set(item.repo, {
      count: rows.length,
      url: `${SONAR_CLOUD}/project/issues?id=${encodeURIComponent(item.projectKey)}&resolved=false`,
      items: rows,
    });
  }
  return found;
}

async function fetchSonarIssues(
  projectKeys: string[],
  token: string,
  org: string,
): Promise<Map<string, SecurityFinding[]> | null> {
  const grouped = new Map<string, SecurityFinding[]>(projectKeys.map((key) => [key, []]));
  let page = 1;
  let total = 0;
  let seen = 0;
  while (page <= 5) {
    const url = new URL(`${SONAR_CLOUD}/api/issues/search`);
    url.searchParams.set('organization', org);
    url.searchParams.set('projects', projectKeys.join(','));
    url.searchParams.set('resolved', 'false');
    url.searchParams.set('ps', '100');
    url.searchParams.set('p', String(page));
    let resp: Response;
    try {
      resp = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      return page === 1 ? null : grouped;
    }
    if (!resp.ok) return page === 1 ? null : grouped;
    const payload = asRecord(await resp.json());
    const batch = Array.isArray(payload?.issues) ? payload.issues : [];
    const paging = asRecord(payload?.paging);
    total = typeof paging?.total === 'number' ? paging.total : batch.length;
    for (const issue of batch) {
      const row = asRecord(issue);
      const projectKey = typeof row?.project === 'string' ? row.project : '';
      const mapped = mapSonarIssue(issue, projectKey);
      if (!mapped || !grouped.has(projectKey)) continue;
      grouped.get(projectKey)?.push(mapped);
    }
    seen += batch.length;
    if (batch.length === 0 || seen >= total) break;
    page += 1;
  }
  return grouped;
}

export function parseMonitorConfig(raw: string | undefined): MonitorConfig {
  if (!raw?.trim()) {
    return { poll_in_seconds: 30, integrations: [] };
  }
  const parsed = JSON.parse(raw) as Partial<MonitorConfig>;
  const poll = Number(parsed.poll_in_seconds ?? 30);
  const integrations = (Array.isArray(parsed.integrations) ? parsed.integrations : [])
    .filter((item) => {
      if (!item || typeof item !== 'object') return false;
      const username = String(item.username ?? '').trim();
      const repo = String(item.repo ?? '').trim();
      if (!username || !repo) return false;
      // Ignore template placeholders from monitor.config.example.json
      if (username.startsWith('your-') || repo.startsWith('your-')) return false;
      return item.type === 'GITHUB' || item.type === 'CIRCLECI';
    });
  return {
    poll_in_seconds: Number.isFinite(poll) && poll > 0 ? poll : 30,
    integrations,
  };
}
