import { Router } from 'express';

/**
 * GET /api/github-activity — the owner's GitHub profile numbers and contribution calendar for the activity box
 * under Projects (client/src/sections/projects/GithubActivity.jsx). Fetched server-side and cached, so visitors
 * share one set of GitHub calls and the token never reaches the browser.
 *
 * - Profile, repositories, followers and stars: GitHub's REST API (works without a token, 60 calls/hour).
 * - Contribution calendar: GraphQL when GITHUB_TOKEN is set (no scopes needed); otherwise, or if GraphQL fails,
 *   the public github.com/users/<user>/contributions page is parsed instead.
 * If only the calendar fails, the numbers are still sent with `days: null`.
 */
// 1 hour in production; off in development so changes on GitHub show on the next reload.
const CACHE_MS = process.env.NODE_ENV === 'production' ? 60 * 60 * 1000 : 0;
const TIMEOUT_MS = 8000;
const MAX_REPO_PAGES = 5;
const GITHUB_USER =
  (process.env.OWNER_GITHUB || 'https://github.com/ShanmukhaAditya1056').match(/github\.com\/([^/?#]+)/i)?.[1] ||
  'ShanmukhaAditya1056';

const UA = 'portfolio-site';
const restHeaders = () => {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': UA };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
};

async function getJson(url, init = {}) {
  const res = await fetch(url, { ...init, headers: { ...restHeaders(), ...init.headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`);
  return res.json();
}

/** GitHub's own buckets are relative to the year's busiest day; this matches them closely enough for the GraphQL path. */
export function levelFor(count, max) {
  if (!count || !max) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4)));
}

/** GraphQL contributionCalendar → { contributions, days }. */
export function fromGraphql(json) {
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal || !Array.isArray(cal.weeks)) throw new Error('unexpected GraphQL payload');
  const raw = cal.weeks.flatMap((w) => w.contributionDays || []);
  const max = Math.max(0, ...raw.map((d) => d.contributionCount));
  const days = raw.map((d) => ({ date: d.date, count: d.contributionCount, level: levelFor(d.contributionCount, max) }));
  return { contributions: cal.totalContributions, days };
}

/** github.com/users/<user>/contributions HTML → { contributions, days }. */
export function parseContributionsHtml(html) {
  const counts = new Map();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = m[2].match(/^\s*([\d,]+)\s+contributions?\b/);
    counts.set(m[1], n ? Number(n[1].replace(/,/g, '')) : 0);
  }
  const days = [];
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const tag = m[0];
    const date = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    const level = Number(tag.match(/data-level="(\d)"/)?.[1] ?? 0);
    if (date) days.push({ date, count: counts.get(id) ?? 0, level });
  }
  if (!days.length) throw new Error('no contribution days in page');
  days.sort((a, b) => (a.date < b.date ? -1 : 1));
  const total = html.match(/([\d,]+)\s+contributions?\s+in the last year/);
  const contributions = total ? Number(total[1].replace(/,/g, '')) : days.reduce((s, d) => s + d.count, 0);
  return { contributions, days };
}

async function calendarFromGraphql(user) {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
  const json = await getJson('https://api.github.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return fromGraphql(json);
}

async function calendarFromHtml(user) {
  const res = await fetch(`https://github.com/users/${encodeURIComponent(user)}/contributions`, {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`contributions page ${res.status}`);
  return parseContributionsHtml(await res.text());
}

async function fetchCalendar(user) {
  if (process.env.GITHUB_TOKEN) {
    try {
      return await calendarFromGraphql(user);
    } catch (err) {
      console.warn('[github-activity] GraphQL failed, using the contributions page:', err.message);
    }
  }
  return calendarFromHtml(user);
}

async function fetchStars(user) {
  let stars = 0;
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const repos = await getJson(`https://api.github.com/users/${encodeURIComponent(user)}/repos?type=owner&per_page=100&page=${page}`);
    if (!Array.isArray(repos)) break;
    stars += repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
    if (repos.length < 100) break;
  }
  return stars;
}

export async function fetchActivity(user = GITHUB_USER) {
  const [profile, stars, calendar] = await Promise.all([
    getJson(`https://api.github.com/users/${encodeURIComponent(user)}`),
    fetchStars(user),
    fetchCalendar(user).catch((err) => {
      console.warn('[github-activity] calendar unavailable:', err.message);
      return null;
    }),
  ]);
  return {
    login: profile.login,
    name: profile.name?.trim() || profile.login,
    avatarUrl: profile.avatar_url,
    profileUrl: profile.html_url,
    repos: profile.public_repos,
    followers: profile.followers,
    stars,
    contributions: calendar?.contributions ?? null,
    days: calendar?.days ?? null,
    fetchedAt: new Date().toISOString(),
  };
}

let cache = { at: 0, data: null };
let inflight = null;

const router = Router();

router.get('/', async (req, res) => {
  const fresh = cache.data && Date.now() - cache.at < CACHE_MS;
  if (!fresh || (req.query.refresh === '1' && process.env.NODE_ENV !== 'production')) {
    try {
      // one upstream round for however many visitors arrive while it runs
      inflight ??= fetchActivity().finally(() => {
        inflight = null;
      });
      cache = { at: Date.now(), data: await inflight };
    } catch (err) {
      console.warn('[github-activity] fetch failed:', err.message);
      if (!cache.data) return res.status(502).json({ success: false, message: 'GitHub unavailable.' });
    }
  }
  res.set('Cache-Control', CACHE_MS ? 'public, max-age=600' : 'no-store');
  return res.json({ success: true, data: cache.data });
});

export default router;
