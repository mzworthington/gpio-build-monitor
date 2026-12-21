import { describe, expect, it } from 'vitest';
import {
  collectOpenFindings,
  collectOpenPulls,
  collectPolicySkips,
  findingCardClass,
  findingGroupRepoLabel,
  openFindingKey,
  openPullKey,
  prChipClass,
  presentChrome,
  repoFindingKey,
  securityChipClass,
  siteUrl,
  summarizeRepos,
} from './presentPage';

describe('summarizeRepos', () => {
  it('rolls a repo to FAIL when any settled workflow failed', () => {
    expect(
      summarizeRepos([
        { repo: 'acme/web', workflow: 'CI', status: 'FAIL', url: 'https://example.com/ci' },
        { repo: 'acme/web', workflow: 'Deploy', status: 'RUNNING', url: 'https://example.com/deploy' },
      ]),
    ).toEqual([
      expect.objectContaining({
        repo: 'acme/web',
        status: 'FAIL',
        is_running: true,
        workflow_count: 2,
        pull_requests: null,
        security: null,
      }),
    ]);
  });

  it('keeps GitHub pull requests and leaves CircleCI null', () => {
    const pulls = {
      count: 1,
      url: 'https://github.com/acme/web/pulls',
      items: [
        {
          number: 12,
          title: 'Ready',
          url: 'https://github.com/acme/web/pull/12',
          draft: false,
        },
      ],
    };
    expect(
      summarizeRepos([
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'PASS',
          url: 'https://example.com/ci',
          pull_requests: pulls,
        },
        {
          repo: 'acme/ops',
          workflow: 'build',
          status: 'PASS',
          url: 'https://example.com/ops',
          pull_requests: null,
        },
      ]),
    ).toEqual([
      expect.objectContaining({ repo: 'acme/ops', pull_requests: null }),
      expect.objectContaining({ repo: 'acme/web', pull_requests: pulls }),
    ]);
  });

  it('keeps GitHub security findings and leaves CircleCI null', () => {
    expect(
      summarizeRepos([
        {
          repo: 'acme/web',
          workflow: 'CI',
          status: 'PASS',
          url: 'https://example.com/ci',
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
        {
          repo: 'acme/ops',
          workflow: 'build',
          status: 'PASS',
          url: 'https://example.com/ops',
          security: null,
        },
      ]),
    ).toEqual([
      expect.objectContaining({ repo: 'acme/ops', security: null }),
      expect.objectContaining({
        repo: 'acme/web',
        security: expect.objectContaining({ count: 2, vulnerabilities: expect.objectContaining({ count: 2 }) }),
      }),
    ]);
  });
});

describe('presentChrome', () => {
  it('turns the red light on for FAIL', () => {
    expect(
      presentChrome({
        status: 'FAIL',
        is_running: false,
        fetching: false,
        builds: [],
      }).lights.red,
    ).toBe('on');
  });
});

describe('open glances', () => {
  const repos = summarizeRepos([
    {
      repo: 'acme/web',
      workflow: 'CI',
      status: 'PASS',
      url: 'https://example.com/ci',
      pull_requests: {
        count: 2,
        url: 'https://github.com/acme/web/pulls',
        items: [
          { number: 12, title: 'Ready', url: 'https://github.com/acme/web/pull/12', draft: false },
          { number: 13, title: 'WIP', url: 'https://github.com/acme/web/pull/13', draft: true },
        ],
      },
      security: {
        count: 2,
        url: 'https://github.com/acme/web/security',
        vulnerabilities: {
          count: 1,
          url: 'https://github.com/acme/web/security/dependabot',
          items: [
            {
              number: 8,
              title: 'Prototype pollution',
              severity: 'high',
              url: 'https://github.com/acme/web/security/dependabot/8',
              state: 'open',
            },
          ],
        },
        codeql: {
          count: 1,
          url: 'https://github.com/acme/web/security/code-scanning',
          items: [
            {
              number: 9,
              title: 'Path injection',
              severity: 'critical',
              url: 'https://github.com/acme/web/security/code-scanning/9',
              state: 'open',
            },
          ],
        },
      },
    },
    {
      repo: 'acme/ops',
      workflow: 'build',
      status: 'PASS',
      url: 'https://example.com/ops',
      pull_requests: null,
      security: null,
    },
  ]);

  it('lists ready pull requests before drafts and skips CircleCI', () => {
    expect(collectOpenPulls(repos).map((item) => item.number)).toEqual([12, 13]);
  });

  it('tags findings with Dependabot or CodeQL and sorts by severity', () => {
    expect(collectOpenFindings(repos).map((item) => `${item.source}:${item.severity}`)).toEqual([
      'CodeQL:critical',
      'Dependabot:high',
    ]);
  });

  it('keeps a Sonar Actions SHA pin out of the review queue', () => {
    const withSkip = repos.map((entry) => {
      if (entry.repo !== 'acme/web' || !entry.security) return entry;
      return {
        ...entry,
        security: {
          ...entry.security,
          count: entry.security.count + 1,
          sonar: {
            count: 1,
            url: 'https://sonarcloud.io/project/issues?id=mzworthington_web&resolved=false',
            items: [
              {
                number: 0,
                key: 'sha-pin',
                rule: 'githubactions:S7637',
                title: 'Use full commit SHA hash for this dependency.',
                severity: 'medium',
                url: 'https://sonarcloud.io/project/issues?id=mzworthington_web&open=sha-pin',
                state: 'OPEN',
              },
            ],
          },
        },
      };
    });
    expect(collectOpenFindings(withSkip).some((item) => item.rule === 'githubactions:S7637')).toBe(false);
    expect(collectPolicySkips(withSkip).map((item) => item.rule)).toEqual(['githubactions:S7637']);
  });

  it('lists a SonarCloud issue with the other open findings', () => {
    const withSonar = repos.map((entry) => {
      if (entry.repo !== 'acme/web' || !entry.security) return entry;
      return {
        ...entry,
        security: {
          ...entry.security,
          count: entry.security.count + 1,
          sonar: {
            count: 1,
            url: 'https://sonarcloud.io/project/issues?id=mzworthington_web&resolved=false',
            items: [
              {
                number: 0,
                key: 'AYissue',
                rule: 'shell:S7688',
                title: 'Use [[ instead of [',
                severity: 'critical',
                url: 'https://sonarcloud.io/project/issues?id=mzworthington_web&open=AYissue',
                state: 'OPEN',
              },
            ],
          },
        },
      };
    });
    expect(collectOpenFindings(withSonar).map((item) => `${item.source}:${item.title}`)).toContain(
      'Sonar:Use [[ instead of [',
    );
    expect(openFindingKey({ repo: 'acme/web', source: 'Sonar', number: 0, key: 'AYissue' })).toBe(
      'open-sec:acme/web:Sonar:AYissue',
    );
  });

  it('colors chips by count and worst severity', () => {
    const ops = repos.find((entry) => entry.repo === 'acme/ops');
    const web = repos.find((entry) => entry.repo === 'acme/web');
    expect(prChipClass(0)).toBe('chip chip-muted');
    expect(prChipClass(2)).toBe('chip chip-pr');
    expect(securityChipClass(ops?.security ?? null)).toBe('chip chip-muted');
    expect(securityChipClass(web?.security)).toBe('chip chip-find-hot');
    expect(findingCardClass('medium')).toBe('glance-card finding-medium');
  });

  it('keeps open-board keys distinct when repo names share a prefix', () => {
    expect(openPullKey({ repo: 'acme/web', number: 12 })).toBe('open-pr:acme/web:12');
    expect(openPullKey({ repo: 'acme/web1', number: 2 })).toBe('open-pr:acme/web1:2');
    expect(openFindingKey({ repo: 'acme/web', source: 'Dependabot', number: 8 })).toBe(
      'open-sec:acme/web:Dependabot:8',
    );
    expect(openFindingKey({ repo: 'acme/webDependabot', source: '', number: 8 })).toBe(
      'open-sec:acme/webDependabot::8',
    );
    expect(repoFindingKey({ source: 'Dependabot', number: 12 })).toBe('sec:Dependabot:12');
    expect(repoFindingKey({ source: 'Dependabot1', number: 2 })).toBe('sec:Dependabot1:2');
  });

  it('treats Dependabot findings without severity as needing attention', () => {
    expect(
      securityChipClass({
        count: 1,
        url: 'https://github.com/acme/web/security',
        vulnerabilities: {
          count: 1,
          url: 'https://github.com/acme/web/security/dependabot',
          items: [
            {
              number: 2,
              title: 'left-pad',
              severity: null,
              url: 'https://github.com/acme/web/security/dependabot/2',
              state: 'open',
            },
          ],
        },
        codeql: { count: 0, url: 'https://github.com/acme/web/security/code-scanning', items: [] },
      }),
    ).toBe('chip chip-find-warm');
  });

  it('uses repo_meta labels, order, and human-readable status labels when present', () => {
    const labeled = summarizeRepos(
      [
        { repo: 'acme/api', workflow: 'CI', status: 'PASS', url: 'https://example.com/1' },
        { repo: 'acme/web', workflow: 'CI', status: 'FAIL', url: 'https://example.com/2' },
      ],
      {
        'acme/web': { label: 'Acme Web', site: 'acme.dev', order: 0 },
        'acme/api': { label: 'Acme API', order: 1 },
      },
    );
    expect(labeled.map((entry) => entry.repo)).toEqual(['acme/web', 'acme/api']);
    expect(labeled[0]).toMatchObject({
      repo: 'acme/web',
      label: 'Acme Web',
      site: 'acme.dev',
      status: 'FAIL',
      status_label: 'Needs attention',
    });
    expect(labeled[1]).toMatchObject({
      repo: 'acme/api',
      label: 'Acme API',
      status: 'PASS',
      status_label: 'Passing',
    });
  });

  it('normalizes configured site domains and paths to https links', () => {
    expect(siteUrl(undefined)).toBe('');
    expect(siteUrl('   ')).toBe('');
    expect(siteUrl('not a host')).toBe('');
    expect(siteUrl('archlens.dev')).toBe('https://archlens.dev');
    expect(siteUrl('thameslink-ticker.mzworthington.co.uk/api')).toBe(
      'https://thameslink-ticker.mzworthington.co.uk/api',
    );
    expect(siteUrl('https://romini.party')).toBe('https://romini.party');
  });

  it('merges identical vulnerabilities across repos and tracks each affected repo', () => {
    const sharedTitle = 'Glob: `ignore` patterns lack the braceExpandMax limit applied to `pattern`';
    const groupedRepos = summarizeRepos([
      {
        repo: 'mzworthington/waykit',
        workflow: 'CI',
        status: 'PASS',
        url: 'https://example.com/waykit',
        security: {
          count: 3,
          url: 'https://github.com/mzworthington/waykit/security',
          vulnerabilities: {
            count: 3,
            url: 'https://github.com/mzworthington/waykit/security/dependabot',
            items: [
              {
                number: 1,
                title: sharedTitle,
                severity: 'medium',
                url: 'https://github.com/mzworthington/waykit/security/dependabot/1',
                state: 'open',
              },
              {
                number: 2,
                title: sharedTitle,
                severity: 'high',
                url: 'https://github.com/mzworthington/waykit/security/dependabot/2',
                state: 'open',
              },
              {
                number: 3,
                title: 'minimatch: Global pattern cache retains large expansions',
                severity: 'medium',
                url: 'https://github.com/mzworthington/waykit/security/dependabot/3',
                state: 'open',
              },
            ],
          },
          codeql: { count: 0, url: '', items: [] },
        },
      },
      {
        repo: 'mzworthington/archlens',
        workflow: 'CI',
        status: 'PASS',
        url: 'https://example.com/archlens',
        security: {
          count: 1,
          url: 'https://github.com/mzworthington/archlens/security',
          vulnerabilities: {
            count: 1,
            url: 'https://github.com/mzworthington/archlens/security/dependabot',
            items: [
              {
                number: 5,
                title: sharedTitle,
                severity: 'medium',
                url: 'https://github.com/mzworthington/archlens/security/dependabot/5',
                state: 'open',
              },
            ],
          },
          codeql: { count: 0, url: '', items: [] },
        },
      },
    ]);

    const findings = collectOpenFindings(groupedRepos);
    expect(findings).toHaveLength(2);

    const shared = findings[0];
    expect(shared.title).toBe(sharedTitle);
    expect(shared.isGroup).toBe(true);
    expect(shared.severity).toBe('high');
    expect(shared.repoCount).toBe(2);
    expect(shared.occurrences.map((item) => `${item.repo}#${item.number}`)).toEqual([
      'mzworthington/archlens#5',
      'mzworthington/waykit#1',
      'mzworthington/waykit#2',
    ]);
    expect(findingGroupRepoLabel(shared)).toBe('2 repos (3 alerts)');
    expect(findingCardClass(shared.severity, shared.isGroup)).toBe('glance-card finding-high glance-card-group');
    expect(openFindingKey(shared)).toBe(`open-sec-group:Dependabot::${sharedTitle}`);

    const single = findings[1];
    expect(single.isGroup).toBe(false);
    expect(single.repoCount).toBe(1);
    expect(single.occurrences).toHaveLength(1);
    expect(findingGroupRepoLabel({ repoCount: 1, occurrences: [{}, {}] })).toBe('2 alerts');
  });
});
