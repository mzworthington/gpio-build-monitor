import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchAllBuilds,
  githubPollDelaySeconds,
  githubPullRequests,
  githubSecurityFindings,
  resetGithubPublicClient,
  runHasFailedJob,
} from './ci';

function hostnameIs(input: unknown, host: string): boolean {
  try {
    const name = new URL(String(input)).hostname;
    return name === host || name.endsWith(`.${host}`);
  } catch {
    return false;
  }
}

afterEach(() => {
  resetGithubPublicClient();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('fetchAllBuilds GitHub', () => {
  it('retries actions/runs without credentials after an authenticated 403', async () => {
    const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      const authed = headers.has('Authorization');
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [{ id: 1001, state: 'active' }],
        });
      }
      if (url.includes('/actions/runs')) {
        if (authed) {
          return Response.json(
            { message: 'API rate limit exceeded' },
            { status: 403 },
          );
        }
        return Response.json({
          workflow_runs: [
            {
              id: 1,
              workflow_id: 1001,
              name: 'CI',
              html_url: 'https://example.com/ci',
              created_at: '2020-01-02T00:00:00Z',
              status: 'completed',
              conclusion: 'success',
              head_branch: 'main',
            },
          ],
        });
      }
      return new Response('not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [
          { type: 'GITHUB', username: 'super-man', repo: 'awesome' },
        ],
      },
      { githubToken: 'secret' },
    );

    expect(builds).toEqual([
      {
        repo: 'super-man/awesome',
        workflow: 'CI',
        status: 'PASS',
        url: 'https://example.com/ci',
        pull_requests: null,
        security: githubSecurityFindings('super-man/awesome', [], []),
      },
    ]);
    const runCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0]).includes('/actions/runs'),
    );
    expect(runCalls).toHaveLength(2);
  });

  it('skips further unauthenticated GitHub GETs after a public rate-limit 403', async () => {
    const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      const authed = headers.has('Authorization');
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [{ id: 1001, state: 'active' }],
        });
      }
      if (url.includes('/actions/runs')) {
        if (authed) {
          return Response.json({ message: 'Resource not accessible' }, { status: 403 });
        }
        return Response.json(
          { message: 'API rate limit exceeded' },
          {
            status: 403,
            headers: {
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': String(Math.floor(Date.now() / 1000) + 3600),
            },
          },
        );
      }
      return Response.json([], { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [
          { type: 'GITHUB', username: 'super-man', repo: 'awesome' },
          { type: 'GITHUB', username: 'super-man', repo: 'second' },
        ],
      },
      { githubToken: 'secret' },
    );

    const publicRunCalls = fetchMock.mock.calls.filter((call) => {
      const url = String(call[0]);
      const headers = new Headers(call[1]?.headers);
      return url.includes('/actions/runs') && !headers.has('Authorization');
    });
    expect(publicRunCalls).toHaveLength(1);
  });

  it('backs off GitHub polling until the public rate-limit reset', async () => {
    const resetAt = Math.floor(Date.now() / 1000) + 3600;
    const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      const authed = headers.has('Authorization');
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [{ id: 1001, state: 'active' }],
        });
      }
      if (url.includes('/actions/runs') && authed) {
        return Response.json({ message: 'Resource not accessible' }, { status: 403 });
      }
      if (url.includes('/actions/runs')) {
        return Response.json(
          { message: 'API rate limit exceeded' },
          {
            status: 403,
            headers: {
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': String(resetAt),
            },
          },
        );
      }
      return Response.json([], { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [{ type: 'GITHUB', username: 'super-man', repo: 'awesome' }],
      },
      { githubToken: 'secret' },
    );

    expect(githubPollDelaySeconds(60)).toBeGreaterThanOrEqual(3500);
  });

  it('counts open pull requests including drafts without changing CI status', async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [{ id: 1001, state: 'active' }],
        });
      }
      if (url.includes('/actions/runs')) {
        return Response.json({
          workflow_runs: [
            {
              id: 1,
              workflow_id: 1001,
              name: 'CI',
              html_url: 'https://example.com/ci',
              created_at: '2020-01-02T00:00:00Z',
              status: 'completed',
              conclusion: 'success',
              head_branch: 'main',
            },
          ],
        });
      }
      if (url.includes('/pulls')) {
        return Response.json([
          {
            number: 1,
            title: 'Ready',
            html_url: 'https://github.com/super-man/awesome/pull/1',
            draft: false,
          },
          {
            number: 2,
            title: 'WIP',
            html_url: 'https://github.com/super-man/awesome/pull/2',
            draft: true,
          },
        ]);
      }
      return new Response('not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [
          { type: 'GITHUB', username: 'super-man', repo: 'awesome' },
        ],
      },
      { githubToken: 'secret' },
    );

    expect(builds).toEqual([
      {
        repo: 'super-man/awesome',
        workflow: 'CI',
        status: 'PASS',
        url: 'https://example.com/ci',
        pull_requests: githubPullRequests('super-man/awesome', [
          {
            number: 1,
            title: 'Ready',
            url: 'https://github.com/super-man/awesome/pull/1',
            draft: false,
          },
          {
            number: 2,
            title: 'WIP',
            url: 'https://github.com/super-man/awesome/pull/2',
            draft: true,
          },
        ]),
        security: githubSecurityFindings('super-man/awesome', [], []),
      },
    ]);
    expect(String(fetchMock.mock.calls.find((call) => String(call[0]).includes('/pulls'))?.[0])).toContain(
      'state=open',
    );
  });

  it('omits Dependabot version-update runs so they do not fail the board', async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [
            { id: 1001, state: 'active' },
            { id: 2002, state: 'active' },
          ],
        });
      }
      if (url.includes('/actions/runs')) {
        return Response.json({
          workflow_runs: [
            {
              id: 1,
              workflow_id: 1001,
              name: 'CI',
              html_url: 'https://example.com/ci',
              created_at: '2020-01-02T00:00:00Z',
              status: 'completed',
              conclusion: 'success',
              head_branch: 'main',
            },
            {
              id: 34587025979,
              workflow_id: 2002,
              name: 'npm_and_yarn in /infra/cloudflare for js-yaml - Update #1571184910',
              html_url: 'https://github.com/mzworthington/react-cloudflare-template/actions/runs/34587025979',
              created_at: '2020-01-03T00:00:00Z',
              status: 'completed',
              conclusion: 'failure',
              head_branch: 'main',
            },
          ],
        });
      }
      return Response.json([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [
          { type: 'GITHUB', username: 'mzworthington', repo: 'react-cloudflare-template' },
        ],
      },
      { githubToken: 'secret' },
    );

    expect(builds).toEqual([
      {
        repo: 'mzworthington/react-cloudflare-template',
        workflow: 'CI',
        status: 'PASS',
        url: 'https://example.com/ci',
        pull_requests: githubPullRequests('mzworthington/react-cloudflare-template', []),
        security: githubSecurityFindings('mzworthington/react-cloudflare-template', [], []),
      },
    ]);
  });

  it('counts open Dependabot and CodeQL alerts without changing CI status', async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [{ id: 1001, state: 'active' }],
        });
      }
      if (url.includes('/actions/runs')) {
        return Response.json({
          workflow_runs: [
            {
              id: 1,
              workflow_id: 1001,
              name: 'CI',
              html_url: 'https://example.com/ci',
              created_at: '2020-01-02T00:00:00Z',
              status: 'completed',
              conclusion: 'success',
              head_branch: 'main',
            },
          ],
        });
      }
      if (url.includes('/dependabot/alerts')) {
        return Response.json([
          {
            number: 1,
            state: 'open',
            html_url: 'https://github.com/super-man/awesome/security/dependabot/1',
            security_advisory: { summary: 'XSS' },
            security_vulnerability: { severity: 'medium' },
          },
          {
            number: 2,
            state: 'open',
            html_url: 'https://github.com/super-man/awesome/security/dependabot/2',
            dependency: { package: { name: 'left-pad' } },
          },
        ]);
      }
      if (url.includes('/code-scanning/alerts')) {
        return Response.json([
          {
            number: 9,
            state: 'open',
            html_url: 'https://github.com/super-man/awesome/security/code-scanning/9',
            rule: { id: 'py/path-injection', description: 'Path injection' },
          },
        ]);
      }
      if (url.includes('/pulls')) {
        return Response.json([]);
      }
      return new Response('not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [{ type: 'GITHUB', username: 'super-man', repo: 'awesome' }],
      },
      { githubToken: 'secret' },
    );

    expect(builds).toEqual([
      {
        repo: 'super-man/awesome',
        workflow: 'CI',
        status: 'PASS',
        url: 'https://example.com/ci',
        pull_requests: githubPullRequests('super-man/awesome', []),
        security: githubSecurityFindings(
          'super-man/awesome',
          [
            {
              number: 1,
              title: 'XSS',
              severity: 'medium',
              url: 'https://github.com/super-man/awesome/security/dependabot/1',
              state: 'open',
            },
            {
              number: 2,
              title: 'left-pad',
              severity: null,
              url: 'https://github.com/super-man/awesome/security/dependabot/2',
              state: 'open',
            },
          ],
          [
            {
              number: 9,
              title: 'Path injection',
              severity: null,
              url: 'https://github.com/super-man/awesome/security/code-scanning/9',
              state: 'open',
            },
          ],
        ),
      },
    ]);
    expect(builds[0]?.security?.vulnerabilities.items).toHaveLength(2);
    expect(builds[0]?.security?.codeql.items[0]?.title).toBe('Path injection');
    expect(
      String(fetchMock.mock.calls.find((call) => String(call[0]).includes('/code-scanning/alerts'))?.[0]),
    ).toContain('tool_name=CodeQL');
  });

  it('attaches open SonarCloud issues to the repo without changing CI status', async () => {
    const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/actions/workflows')) {
        return Response.json({ workflows: [{ id: 1001, state: 'active' }] });
      }
      if (url.includes('/actions/runs')) {
        return Response.json({
          workflow_runs: [
            {
              id: 1,
              workflow_id: 1001,
              name: 'CI',
              html_url: 'https://example.com/ci',
              created_at: '2020-01-02T00:00:00Z',
              status: 'completed',
              conclusion: 'success',
              head_branch: 'main',
            },
          ],
        });
      }
      if (url.includes('/dependabot/alerts') || url.includes('/code-scanning/alerts') || url.includes('/pulls')) {
        return Response.json([]);
      }
      if (url.includes('sonarcloud.io/api/issues/search')) {
        return Response.json({
          paging: { pageIndex: 1, pageSize: 100, total: 1 },
          issues: [
            {
              key: 'AYissue',
              rule: 'shell:S7688',
              severity: 'BLOCKER',
              message: 'Use [[ instead of [',
              status: 'OPEN',
              project: 'mzworthington_awesome',
            },
          ],
        });
      }
      return new Response('not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [{ type: 'GITHUB', username: 'super-man', repo: 'awesome' }],
      },
      { githubToken: 'secret', sonarToken: 'sonar-token' },
    );

    expect(builds[0]?.status).toBe('PASS');
    expect(builds[0]?.security?.sonar).toEqual({
      count: 1,
      url: 'https://sonarcloud.io/project/issues?id=mzworthington_awesome&resolved=false',
      items: [
        {
          number: 0,
          key: 'AYissue',
          rule: 'shell:S7688',
          title: 'Use [[ instead of [',
          severity: 'critical',
          url: 'https://sonarcloud.io/project/issues?id=mzworthington_awesome&open=AYissue',
          state: 'OPEN',
        },
      ],
    });
    expect(builds[0]?.security?.count).toBe(1);
    const sonarCall = fetchMock.mock.calls.find((call) => hostnameIs(call[0], 'sonarcloud.io'));
    expect(String(sonarCall?.[0])).toContain('projects=mzworthington_awesome');
    expect(String(sonarCall?.[0])).toContain('resolved=false');
    expect(new Headers(sonarCall?.[1]?.headers).get('Authorization')).toBe('Bearer sonar-token');
  });

  it('omits security findings when GitHub forbids both alert APIs', async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [{ id: 1001, state: 'active' }],
        });
      }
      if (url.includes('/actions/runs')) {
        return Response.json({
          workflow_runs: [
            {
              id: 1,
              workflow_id: 1001,
              name: 'CI',
              html_url: 'https://example.com/ci',
              created_at: '2020-01-02T00:00:00Z',
              status: 'completed',
              conclusion: 'success',
              head_branch: 'main',
            },
          ],
        });
      }
      if (url.includes('/dependabot/alerts') || url.includes('/code-scanning/alerts')) {
        return Response.json({ message: 'Forbidden' }, { status: 403 });
      }
      return Response.json([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [{ type: 'GITHUB', username: 'super-man', repo: 'awesome' }],
      },
      { githubToken: 'secret' },
    );

    expect(builds[0]?.status).toBe('PASS');
    expect(builds[0]?.security).toBeNull();
  });

  it('follows GitHub Link next pages for Dependabot alerts', async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/actions/workflows')) {
        return Response.json({
          workflows: [{ id: 1001, state: 'active' }],
        });
      }
      if (url.includes('/actions/runs')) {
        return Response.json({
          workflow_runs: [
            {
              id: 1,
              workflow_id: 1001,
              name: 'CI',
              html_url: 'https://example.com/ci',
              created_at: '2020-01-02T00:00:00Z',
              status: 'completed',
              conclusion: 'success',
              head_branch: 'main',
            },
          ],
        });
      }
      if (url.includes('/dependabot/alerts') && url.includes('page=2')) {
        return Response.json([
          {
            number: 2,
            state: 'open',
            html_url: 'https://github.com/super-man/awesome/security/dependabot/2',
            dependency: { package: { name: 'left-pad' } },
          },
        ]);
      }
      if (url.includes('/dependabot/alerts')) {
        return new Response(
          JSON.stringify([
            {
              number: 1,
              state: 'open',
              html_url: 'https://github.com/super-man/awesome/security/dependabot/1',
              security_advisory: { summary: 'XSS' },
              security_vulnerability: { severity: 'medium' },
            },
          ]),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              Link: '<https://api.github.com/repos/super-man/awesome/dependabot/alerts?page=2>; rel="next"',
            },
          },
        );
      }
      if (url.includes('/code-scanning/alerts') || url.includes('/pulls')) {
        return Response.json([]);
      }
      return new Response('not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [{ type: 'GITHUB', username: 'super-man', repo: 'awesome' }],
      },
      { githubToken: 'secret' },
    );

    expect(builds[0]?.security?.vulnerabilities.items.map((item) => item.number)).toEqual([1, 2]);
  });

  it('does not fail a workflow whose jobs were only cancelled or successful', async () => {
    expect(runHasFailedJob([
      { conclusion: 'success' },
      { conclusion: 'cancelled' },
    ])).toBe(false);
    expect(runHasFailedJob([{ conclusion: 'failure' }])).toBe(true);
    expect(runHasFailedJob([])).toBeNull();

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/actions/workflows')) {
        return Response.json({ workflows: [{ id: 1001, state: 'active' }] });
      }
      if (url.includes('/jobs')) {
        return Response.json({
          total_count: 2,
          jobs: [
            { name: 'Analyze (actions)', status: 'completed', conclusion: 'success' },
            { name: 'Analyze (python)', status: 'completed', conclusion: 'cancelled' },
          ],
        });
      }
      if (url.includes('/actions/runs')) {
        return Response.json({
          workflow_runs: [
            {
              id: 42,
              workflow_id: 1001,
              name: 'CodeQL Analysis',
              html_url: 'https://example.com/codeql',
              created_at: '2026-10-05T19:50:28Z',
              status: 'completed',
              conclusion: 'failure',
              head_branch: 'main',
            },
          ],
        });
      }
      return Response.json([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    const builds = await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [{ type: 'GITHUB', username: 'super-man', repo: 'awesome' }],
      },
      { githubToken: 'secret' },
    );

    expect(builds).toEqual([
      expect.objectContaining({
        workflow: 'CodeQL Analysis',
        status: 'PASS',
        url: 'https://example.com/codeql',
      }),
    ]);
  });

  it('backs off when the public GitHub API answers 429', async () => {
    const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      if (url.includes('/actions/workflows')) {
        return Response.json({ workflows: [{ id: 1001, state: 'active' }] });
      }
      if (url.includes('/actions/runs') && headers.has('Authorization')) {
        return Response.json({ message: 'Resource not accessible' }, { status: 403 });
      }
      if (url.includes('/actions/runs')) {
        return Response.json(
          { message: 'secondary rate limit' },
          { status: 429, headers: { 'Retry-After': '120' } },
        );
      }
      return Response.json([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    await fetchAllBuilds(
      {
        poll_in_seconds: 60,
        integrations: [{ type: 'GITHUB', username: 'super-man', repo: 'awesome' }],
      },
      { githubToken: 'secret' },
    );

    expect(githubPollDelaySeconds(60)).toBeGreaterThan(60);
  });
});
