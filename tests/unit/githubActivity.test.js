import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fromGraphql, levelFor, parseContributionsHtml } from '../../server/routes/githubActivity.js';

const realFetch = globalThis.fetch;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const html = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html' } });

// Trimmed from the real github.com/users/<user>/contributions markup.
const PAGE = `
  <h2 id="js-contribution-activity-description" class="f4 text-normal mb-2">
    1,332
    contributions
      in the last year
  </h2>
  <td tabindex="0" data-ix="0" style="width: 10px" data-date="2025-12-22" id="contribution-day-component-1-0" data-level="2" role="gridcell" class="ContributionCalendar-day"></td>
  <td tabindex="0" data-ix="0" style="width: 10px" data-date="2025-12-21" id="contribution-day-component-0-0" data-level="0" role="gridcell" class="ContributionCalendar-day"></td>
  <tool-tip id="t1" for="contribution-day-component-0-0" popover="manual" class="sr-only">No contributions on December 21st.</tool-tip>
  <tool-tip id="t2" for="contribution-day-component-1-0" popover="manual" class="sr-only">3 contributions on December 22nd.</tool-tip>
`;

const GRAPHQL = {
  data: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: 9,
          weeks: [{ contributionDays: [{ date: '2025-12-21', contributionCount: 0 }, { date: '2025-12-22', contributionCount: 1 }] }, { contributionDays: [{ date: '2025-12-28', contributionCount: 8 }] }],
        },
      },
    },
  },
};

const USER = { login: 'ShanmukhaAditya1056', name: 'Aditya ', avatar_url: 'https://avatars.githubusercontent.com/u/1', html_url: 'https://github.com/ShanmukhaAditya1056', public_repos: 36, followers: 1 };
const REPOS = [{ stargazers_count: 2 }, { stargazers_count: 0 }];

/** GitHub stand-in: routes by URL, records every call (local requests go to the real fetch). */
function mockGitHub({ user = () => json(USER), repos = () => json(REPOS), graphql = () => json(GRAPHQL), page = () => html(PAGE) } = {}) {
  const calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, init) => {
      const u = String(url);
      if (u.startsWith('http://127.0.0.1')) return realFetch(url, init);
      calls.push({ url: u, init });
      if (u.endsWith('/graphql')) return graphql();
      if (u.includes('/contributions')) return page();
      if (u.includes('/repos')) return repos();
      return user();
    })
  );
  return calls;
}

let server;
async function start({ production = true, token = '' } = {}) {
  vi.resetModules(); // fresh cache
  vi.stubEnv('NODE_ENV', production ? 'production' : 'development');
  vi.stubEnv('GITHUB_TOKEN', token);
  const { default: router } = await import('../../server/routes/githubActivity.js');
  const app = express();
  app.use('/api/github-activity', router);
  server = app.listen(0);
  return `http://127.0.0.1:${server.address().port}/api/github-activity`;
}

describe('contribution parsers', () => {
  it('reads days, counts, levels and the yearly total from the contributions page', () => {
    expect(parseContributionsHtml(PAGE)).toEqual({
      contributions: 1332,
      days: [
        { date: '2025-12-21', count: 0, level: 0 },
        { date: '2025-12-22', count: 3, level: 2 },
      ],
    });
  });
  it('rejects a page with no calendar', () => {
    expect(() => parseContributionsHtml('<html>rate limited</html>')).toThrow();
  });
  it('flattens the GraphQL calendar', () => {
    const { contributions, days } = fromGraphql(GRAPHQL);
    expect(contributions).toBe(9);
    expect(days.map((d) => [d.count, d.level])).toEqual([
      [0, 0],
      [1, 1],
      [8, 4],
    ]);
  });
  it('buckets counts into five levels', () => {
    expect([0, 1, 5, 6, 10].map((n) => levelFor(n, 10))).toEqual([0, 1, 2, 3, 4]);
    expect(levelFor(3, 0)).toBe(0);
  });
});

describe('GET /api/github-activity', () => {
  afterEach(() => {
    server?.close();
    server = null;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('returns the profile numbers and calendar, parsing the public page without a token', async () => {
    const calls = mockGitHub();
    const res = await realFetch(await start());
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=600');
    const { data } = await res.json();
    expect(data).toMatchObject({ login: 'ShanmukhaAditya1056', name: 'Aditya', repos: 36, followers: 1, stars: 2, contributions: 1332, partial: false });
    expect(data.days).toHaveLength(2);
    expect(calls.some((c) => c.url.endsWith('/graphql'))).toBe(false);
    expect(calls.every((c) => !c.init?.headers?.Authorization)).toBe(true);
  });

  it('uses GraphQL with the token, which stays server-side', async () => {
    const calls = mockGitHub();
    const res = await realFetch(await start({ token: 'ghp_secret' }));
    const text = await res.text();
    expect(JSON.parse(text).data.contributions).toBe(9);
    expect(text).not.toContain('ghp_secret');
    expect(calls.find((c) => c.url.endsWith('/graphql')).init.headers.Authorization).toBe('Bearer ghp_secret');
    expect(calls.some((c) => c.url.includes('/contributions'))).toBe(false);
  });

  it('falls back to the contributions page when GraphQL fails', async () => {
    mockGitHub({ graphql: () => json({ message: 'Bad credentials' }, 401) });
    const { data } = await (await realFetch(await start({ token: 'bad' }))).json();
    expect(data.contributions).toBe(1332);
  });

  it('still sends the numbers when the calendar is unavailable', async () => {
    mockGitHub({ page: () => html('nope', 503) });
    const { data } = await (await realFetch(await start())).json();
    expect(data).toMatchObject({ repos: 36, stars: 2, contributions: null, days: null, partial: true });
  });

  it('serves repeat requests from the cache', async () => {
    const calls = mockGitHub();
    const url = await start();
    await realFetch(url);
    const before = calls.length;
    expect((await realFetch(url)).status).toBe(200);
    expect(calls.length).toBe(before);
  });

  it('shares one upstream round between simultaneous requests', async () => {
    const calls = mockGitHub();
    const url = await start();
    await Promise.all([realFetch(url), realFetch(url), realFetch(url)]);
    expect(calls.filter((c) => /\/users\/[^/]+$/.test(c.url))).toHaveLength(1);
  });

  it('keeps serving the last good copy when GitHub fails', async () => {
    let down = false;
    mockGitHub({ user: () => (down ? json({}, 500) : json(USER)) });
    const url = await start({ production: false }); // no cache window: every request goes upstream
    await realFetch(url);
    down = true;
    const res = await realFetch(url);
    expect(res.status).toBe(200);
    expect((await res.json()).data.repos).toBe(36);
  });

  it('sends the calendar alone when the API is rate-limited', async () => {
    mockGitHub({ user: () => json({ message: 'rate limited' }, 403), repos: () => json({ message: 'rate limited' }, 403) });
    const res = await realFetch(await start());
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data).toMatchObject({ login: 'ShanmukhaAditya1056', repos: null, followers: null, stars: null, contributions: 1332, partial: true });
    expect(data.days).toHaveLength(2);
  });

  it('answers 502 when GitHub fails and nothing is cached', async () => {
    mockGitHub({ user: () => json({ message: 'rate limited' }, 403), page: () => html('nope', 503) });
    const res = await realFetch(await start());
    expect(res.status).toBe(502);
    expect((await res.json()).success).toBe(false);
  });
});
