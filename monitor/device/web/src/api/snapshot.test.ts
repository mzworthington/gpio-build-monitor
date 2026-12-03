import { describe, expect, it } from 'vitest';
import type { StatusPayload } from '../ci';
import {
  agentAttention,
  agentPayload,
  agentRepoPayload,
  agentRepoStatus,
  einkPayload,
  einkRepoPayload,
  etagMatches,
  sleepSeconds,
  snapshotEtag,
  statusSnapshotResponse,
} from './snapshot';

const failPayload: StatusPayload = {
  type: 'status',
  fetching: true,
  status: 'FAIL',
  is_running: true,
  builds: [
    {
      repo: 'acme/web',
      workflow: 'CI',
      status: 'FAIL',
      url: 'https://example.com/1',
    },
    {
      repo: 'acme/web',
      workflow: 'Deploy',
      status: 'PASS',
      url: 'https://example.com/2',
    },
    {
      repo: 'acme/api',
      workflow: 'CI',
      status: 'RUNNING',
      url: 'https://example.com/3',
    },
  ],
  poll_in_seconds: 30,
  last_checked_at: 100,
  next_check_at: 130,
};

describe('sleepSeconds', () => {
  it('favours running over green', () => {
    expect(sleepSeconds('PASS', true)).toBe(120);
    expect(sleepSeconds('PASS', false)).toBe(900);
  });

  it('shortens when the panel needs attention', () => {
    expect(sleepSeconds('FAIL', false)).toBe(180);
    expect(sleepSeconds('UNKNOWN', false)).toBe(180);
    expect(sleepSeconds('APPROVAL', false)).toBe(180);
    expect(sleepSeconds('CONNECTION_ERROR', false)).toBe(300);
    expect(sleepSeconds('NONE', false)).toBe(900);
  });
});

describe('snapshotEtag', () => {
  it('changes when only pr_count changes', () => {
    const zero = snapshotEtag({
      ...failPayload,
      status: 'PASS',
      is_running: false,
      builds: [
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'PASS',
          url: 'https://example.com/1',
          pull_requests: {
            count: 0,
            url: 'https://github.com/acme/web/pulls',
            items: [],
          },
        },
      ],
    });
    const four = snapshotEtag({
      ...failPayload,
      status: 'PASS',
      is_running: false,
      builds: [
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'PASS',
          url: 'https://example.com/1',
          pull_requests: {
            count: 4,
            url: 'https://github.com/acme/web/pulls',
            items: [
              {
                number: 4,
                title: 'Four',
                url: 'https://github.com/acme/web/pull/4',
                draft: false,
              },
            ],
          },
        },
      ],
    });
    expect(zero).not.toBe(four);
  });

  it('changes when only security count changes', () => {
    const zero = snapshotEtag({
      ...failPayload,
      status: 'PASS',
      is_running: false,
      builds: [
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'PASS',
          url: 'https://example.com/1',
          security: {
            count: 0,
            url: 'https://github.com/acme/web/security',
            vulnerabilities: {
              count: 0,
              url: 'https://github.com/acme/web/security/dependabot',
              items: [],
            },
            codeql: {
              count: 0,
              url: 'https://github.com/acme/web/security/code-scanning',
              items: [],
            },
          },
        },
      ],
    });
    const two = snapshotEtag({
      ...failPayload,
      status: 'PASS',
      is_running: false,
      builds: [
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'PASS',
          url: 'https://example.com/1',
          security: {
            count: 2,
            url: 'https://github.com/acme/web/security',
            vulnerabilities: {
              count: 2,
              url: 'https://github.com/acme/web/security/dependabot',
              items: [],
            },
            codeql: {
              count: 0,
              url: 'https://github.com/acme/web/security/code-scanning',
              items: [],
            },
          },
        },
      ],
    });
    expect(zero).not.toBe(two);
  });
});

describe('einkPayload', () => {
  it('lists every checked repo with action and pr counts', () => {
    const compact = einkPayload(failPayload);
    expect(compact.repos).toEqual([
      {
        repo: 'acme/api',
        status: 'RUNNING',
        workflow_count: 1,
        pr_count: 0,
        security_count: 0,
        is_running: true,
      },
      {
        repo: 'acme/web',
        status: 'FAIL',
        workflow_count: 2,
        pr_count: 0,
        security_count: 0,
        is_running: false,
      },
    ]);
  });

  it('omits builds, open_prs, and nested workflows', () => {
    const compact = einkPayload(failPayload);
    expect(compact.fetching).toBe(false);
    expect(compact.sleep_seconds).toBe(120);
    expect(compact).not.toHaveProperty('builds');
    expect(compact).not.toHaveProperty('open_prs');
    expect(compact.repos[0]).not.toHaveProperty('workflows');
  });

  it('uses RUNNING when the hub still reports NONE for in-progress jobs', () => {
    const compact = einkPayload({
      type: 'status',
      fetching: false,
      status: 'NONE',
      is_running: true,
      builds: [
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'RUNNING',
          url: 'https://example.com/1',
        },
      ],
      poll_in_seconds: 30,
      last_checked_at: 100,
      next_check_at: 130,
    });
    expect(compact.status).toBe('RUNNING');
    expect(compact.repos[0]?.status).toBe('RUNNING');
  });

  it('keeps pr_count on green repos', () => {
    const compact = einkPayload({
      type: 'status',
      fetching: false,
      status: 'PASS',
      is_running: false,
      builds: [
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'PASS',
          url: 'https://example.com/1',
          pull_requests: {
            count: 4,
            url: 'https://github.com/acme/web/pulls',
            items: [
              {
                number: 4,
                title: 'Four',
                url: 'https://github.com/acme/web/pull/4',
                draft: false,
              },
            ],
          },
        },
      ],
      poll_in_seconds: 30,
      last_checked_at: 100,
      next_check_at: 130,
    });
    expect(compact.repos).toEqual([
      {
        repo: 'acme/web',
        status: 'PASS',
        workflow_count: 1,
        pr_count: 4,
        security_count: 0,
        is_running: false,
      },
    ]);
  });

  it('includes capped workflows for a single repo', () => {
    const builds = Array.from({ length: 18 }, (_, i) => ({
      repo: 'acme/web',
      workflow: `W${String(i).padStart(2, '0')}`,
      status: i === 0 ? 'FAIL' : 'PASS',
      url: `https://example.com/${i}`,
    }));
    const compact = einkRepoPayload({ ...failPayload, builds }, 'acme/web');
    expect(compact.repos[0]?.workflow_count).toBe(18);
    expect(compact.repos[0]?.workflows).toHaveLength(16);
    expect(compact.repos[0]?.workflows?.[0]).toEqual({ workflow: 'W00', status: 'FAIL' });
  });
});

describe('statusSnapshotResponse', () => {
  it('returns 304 when If-None-Match matches', async () => {
    const etag = snapshotEtag(failPayload);
    const response = statusSnapshotResponse(
      new Request('https://monitor.example/status', {
        headers: { 'If-None-Match': etag },
      }),
      failPayload,
    );
    expect(response.status).toBe(304);
    expect(response.headers.get('ETag')).toBe(etag);
    expect(response.headers.get('Retry-After')).toBe('120');
    expect(await response.text()).toBe('');
  });

  it('returns a compact body for view=eink', async () => {
    const response = statusSnapshotResponse(
      new Request('https://monitor.example/status?view=eink'),
      failPayload,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      sleep_seconds: number;
      fetching: boolean;
      builds?: unknown;
      repos: Array<{ workflows?: unknown }>;
    };
    expect(body.sleep_seconds).toBe(120);
    expect(body.builds).toBeUndefined();
    expect(body.repos[0]?.workflows).toBeUndefined();
    expect(body.fetching).toBe(false);
  });

  it('lets the personal site read the public status snapshot', () => {
    const allowed = statusSnapshotResponse(
      new Request('https://monitor.example/status?view=agent', {
        headers: { Origin: 'http://localhost:4000' },
      }),
      failPayload,
    );
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:4000');

    const denied = statusSnapshotResponse(
      new Request('https://monitor.example/status?view=agent', {
        headers: { Origin: 'https://evil.example' },
      }),
      failPayload,
    );
    expect(denied.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('returns an agent glance for view=agent', async () => {
    const response = statusSnapshotResponse(
      new Request('https://monitor.example/status?view=agent'),
      failPayload,
    );
    const body = (await response.json()) as { retry_after_seconds: number; builds?: unknown; repos: unknown[] };
    expect(body.retry_after_seconds).toBe(120);
    expect(body.builds).toBeUndefined();
    expect(body.repos).toHaveLength(2);
    expect(response.headers.get('Retry-After')).toBe('120');
  });

  it('returns one repo for view=agent&repo=', async () => {
    const response = statusSnapshotResponse(
      new Request('https://monitor.example/status?view=agent&repo=acme/web'),
      failPayload,
    );
    const body = (await response.json()) as { repo: string; workflows: Array<{ url: string }> };
    expect(body.repo).toBe('acme/web');
    expect(body.workflows.map((row) => row.url)).toEqual([
      'https://example.com/1',
      'https://example.com/2',
    ]);
  });

  it('returns workflows for view=eink&repo=', async () => {
    const response = statusSnapshotResponse(
      new Request('https://monitor.example/status?view=eink&repo=acme/web'),
      failPayload,
    );
    const body = (await response.json()) as {
      repos: Array<{ repo: string; workflows: Array<{ workflow: string }> }>;
    };
    expect(body.repos).toHaveLength(1);
    expect(body.repos[0]?.repo).toBe('acme/web');
    expect(body.repos[0]?.workflows.map((row) => row.workflow)).toEqual(['CI', 'Deploy']);
  });
});

describe('agentPayload', () => {
  it('returns a glance with retry_after_seconds and no build list', () => {
    const glance = agentPayload(failPayload);
    expect(glance.retry_after_seconds).toBe(120);
    expect(glance.status).toBe('FAIL');
    expect(glance.is_running).toBe(true);
    expect(glance.last_checked_at).toBe(100);
    expect(glance).not.toHaveProperty('builds');
    expect(glance.repos.map((row) => row.repo)).toEqual(['acme/api', 'acme/web']);
    expect(glance.repos[1]).toMatchObject({
      status: 'FAIL',
      status_label: 'Needs attention',
      label: 'web',
      workflow_count: 2,
      is_running: false,
    });
  });

  it('includes configured label, site, status_label, and integration order', () => {
    const glance = agentPayload(failPayload, {
      poll_in_seconds: 60,
      integrations: [
        { type: 'GITHUB', username: 'acme', repo: 'web', label: 'Acme Web', site: 'acme.dev' },
        { type: 'GITHUB', username: 'acme', repo: 'api', label: 'Acme API' },
      ],
    });
    expect(glance.repos.map((row) => row.repo)).toEqual(['acme/web', 'acme/api']);
    expect(glance.repos[0]).toMatchObject({
      repo: 'acme/web',
      label: 'Acme Web',
      site: 'acme.dev',
      status: 'FAIL',
      status_label: 'Needs attention',
    });
    expect(glance.repos[1]).toMatchObject({
      repo: 'acme/api',
      label: 'Acme API',
      status: 'RUNNING',
      status_label: 'Running',
    });
    expect(glance.repos[1]).not.toHaveProperty('site');
  });

  it('includes workflow urls, pull requests, and security for one repo', () => {
    const detail = agentRepoStatus(
      {
        ...failPayload,
        builds: [
          {
            repo: 'acme/web',
            workflow: 'CI',
            status: 'FAIL',
            url: 'https://example.com/1',
            pull_requests: {
              count: 1,
              url: 'https://github.com/acme/web/pulls',
              items: [
                {
                  number: 9,
                  title: 'Fix the lights',
                  url: 'https://github.com/acme/web/pull/9',
                  draft: false,
                },
              ],
            },
            security: {
              count: 1,
              url: 'https://github.com/acme/web/security',
              vulnerabilities: {
                count: 1,
                url: 'https://github.com/acme/web/security/dependabot',
                items: [
                  {
                    number: 3,
                    title: 'lodash',
                    severity: 'high',
                    url: 'https://github.com/acme/web/security/dependabot/3',
                    state: 'open',
                  },
                ],
              },
              codeql: { count: 0, url: 'https://github.com/acme/web/security/code-scanning', items: [] },
            },
          },
        ],
      },
      'acme/web',
    );
    expect(detail?.workflows).toEqual([
      { workflow: 'CI', status: 'FAIL', url: 'https://example.com/1' },
    ]);
    expect(detail?.pull_requests).toEqual([
      {
        number: 9,
        title: 'Fix the lights',
        url: 'https://github.com/acme/web/pull/9',
        draft: false,
      },
    ]);
    expect(detail?.security).toEqual([
      {
        title: 'lodash',
        severity: 'high',
        url: 'https://github.com/acme/web/security/dependabot/3',
        state: 'open',
        source: 'vulnerabilities',
      },
    ]);
  });

  it('returns null for an unknown repo and an empty document for the http view', () => {
    expect(agentRepoStatus(failPayload, 'missing/repo')).toBeNull();
    expect(agentRepoPayload(failPayload, 'missing/repo').workflows).toEqual([]);
    expect(agentRepoPayload(failPayload, 'missing/repo').status).toBe('NONE');
  });

  it('lists failed and running workflows with urls', () => {
    const attention = agentAttention(failPayload);
    expect(attention.failed).toEqual([
      { repo: 'acme/web', workflow: 'CI', status: 'FAIL', url: 'https://example.com/1' },
    ]);
    expect(attention.running).toEqual([
      { repo: 'acme/api', workflow: 'CI', status: 'RUNNING', url: 'https://example.com/3' },
    ]);
    expect(attention.open_prs).toEqual([]);
    expect(attention.retry_after_seconds).toBe(120);
  });
});

describe('etagMatches', () => {
  it('accepts a matching weak tag in a list', () => {
    expect(etagMatches('W/"abc", W/"def"', 'W/"def"')).toBe(true);
    expect(etagMatches(null, 'W/"def"')).toBe(false);
  });
});
