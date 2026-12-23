import { useCallback, useEffect, useState } from 'react';
import api from '../lib/api.js';
import { githubUsername } from './usePortfolioProjects.js';

// The API caches for an hour; this tab keeps its copy in memory for 10 minutes (no cache in dev). Kept out of
// sessionStorage on purpose, so GitHub data never sits in the browser's storage.
const CACHE_TTL_MS = import.meta.env.DEV ? 0 : 10 * 60 * 1000;
let memo = { at: 0, data: null };

const readCache = () => (CACHE_TTL_MS && memo.data && Date.now() - memo.at < CACHE_TTL_MS ? memo.data : null);
const writeCache = (data) => {
  if (CACHE_TTL_MS) memo = { at: Date.now(), data };
};

// Remove the copy older versions of the site left in sessionStorage.
try {
  sessionStorage.removeItem('portfolio:github-activity:v1');
} catch {
  /* storage blocked: nothing to remove */
}

const GITHUB_API = 'https://api.github.com';

/** Profile numbers straight from GitHub on the visitor's own quota, for when the server could not get them. */
async function statsFromGitHub(user, signal) {
  const get = async (path) => {
    const res = await fetch(`${GITHUB_API}${path}`, { signal, headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    return res.json();
  };
  const u = encodeURIComponent(user);
  const [profile, repos] = await Promise.all([get(`/users/${u}`), get(`/users/${u}/repos?type=owner&per_page=100`)]);
  return {
    login: profile.login,
    name: profile.name?.trim() || profile.login,
    avatarUrl: profile.avatar_url,
    profileUrl: profile.html_url,
    repos: profile.public_repos,
    followers: profile.followers,
    stars: Array.isArray(repos) ? repos.reduce((s, r) => s + (r.stargazers_count || 0), 0) : null,
  };
}

// Render's free tier sleeps when idle and takes up to a minute to wake: wait that long for our API, but show the
// numbers from GitHub after a few seconds so the box is not empty meanwhile.
const API_TIMEOUT_MS = 90_000;
const SHOW_STATS_AFTER_MS = 8_000;
const WAITING = Symbol('waiting');
const isAbort = (err) => err?.name === 'AbortError';

/** Our API's data, or null if it failed. */
async function fromApi(signal) {
  try {
    const res = await api.get('/api/github-activity', { signal, timeout: API_TIMEOUT_MS });
    return res.data?.success && res.data.data ? res.data.data : null;
  } catch (err) {
    if (isAbort(err) || signal.aborted) throw err;
    return null;
  }
}

/** Server data with any gaps filled from the browser's own GitHub call. */
function merge(server, stats) {
  if (!server && !stats) return null;
  const merged = { contributions: null, days: null, ...server };
  for (const [k, v] of Object.entries(stats || {})) if (merged[k] == null) merged[k] = v;
  return { ...merged, partial: ['repos', 'followers', 'stars', 'days'].some((k) => merged[k] == null) };
}

/**
 * Our API first (shared cache, token server-side); whatever it could not get, from GitHub directly.
 * `publish(data, waiting)` may be called twice: numbers first while the server wakes, then everything.
 */
async function loadActivity(signal, publish) {
  const apiCall = fromApi(signal);
  const first = await Promise.race([apiCall, new Promise((r) => setTimeout(() => r(WAITING), SHOW_STATS_AFTER_MS))]);
  if (first && first !== WAITING && !first.partial) return publish(first, false);

  const stats = await statsFromGitHub(first?.login || githubUsername(), signal).catch((err) => {
    if (isAbort(err)) throw err;
    return null;
  });
  let server = first;
  if (first === WAITING) {
    if (stats) publish(merge(null, stats), true);
    server = await apiCall;
  }
  const data = merge(server, stats);
  if (!data) throw new Error('GitHub activity unavailable');
  return publish(data, false);
}

/**
 * GitHub profile numbers and contribution calendar from /api/github-activity (server/routes/githubActivity.js).
 * Nothing is fetched until the element behind `ref` comes within 300px of the viewport.
 * Returns { ref, status: 'loading' | 'ready' | 'error', data, retry }.
 */
export default function useGithubActivity() {
  const cached = readCache();
  const [state, setState] = useState(() => (cached ? { status: 'ready', data: cached } : { status: 'loading', data: null }));
  const [node, setNode] = useState(null);
  const [near, setNear] = useState(Boolean(cached));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (near || !node) return undefined;
    if (!('IntersectionObserver' in window)) {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '300px 0px' });
    io.observe(node);
    return () => io.disconnect();
  }, [near, node]);

  useEffect(() => {
    if (!near || state.status === 'ready') return undefined;
    const controller = new AbortController();
    const publish = (data, waiting) => {
      if (controller.signal.aborted) return;
      if (!data.partial) writeCache(data); // a partial copy is not kept, so the next visit tries again
      setState({ status: 'ready', data: { ...data, waiting } });
    };
    loadActivity(controller.signal, publish).catch((err) => {
      if (!isAbort(err) && !controller.signal.aborted) setState({ status: 'error', data: null });
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading', data: null });
    setAttempt((n) => n + 1);
  }, []);

  return { ref: setNode, ...state, retry };
}
