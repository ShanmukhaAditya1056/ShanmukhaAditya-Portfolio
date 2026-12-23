import { useCallback, useEffect, useState } from 'react';
import api from '../lib/api.js';
import { githubUsername } from './usePortfolioProjects.js';

const CACHE_KEY = 'portfolio:github-activity:v1';
// The API caches for an hour; the tab keeps its copy for 10 minutes. No cache in dev.
const CACHE_TTL_MS = import.meta.env.DEV ? 0 : 10 * 60 * 1000;

function readCache() {
  if (!CACHE_TTL_MS) return null;
  try {
    const { at, data } = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null') || {};
    return data && Date.now() - at < CACHE_TTL_MS ? data : null;
  } catch {
    return null;
  }
}

function writeCache(data) {
  if (!CACHE_TTL_MS) return;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* storage unavailable: refetch next time */
  }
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

/** Our API first (shared cache, token server-side); whatever it could not get, from GitHub directly. */
async function loadActivity(signal) {
  let data = null;
  try {
    const res = await api.get('/api/github-activity', { signal, timeout: 15000 });
    if (res.data?.success && res.data.data) data = res.data.data;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }
  if (data && !data.partial) return data;
  const stats = await statsFromGitHub(data?.login || githubUsername(), signal).catch((err) => {
    if (err?.name === 'AbortError') throw err;
    return null;
  });
  if (!data && !stats) throw new Error('GitHub activity unavailable');
  const merged = { contributions: null, days: null, ...data };
  for (const [k, v] of Object.entries(stats || {})) if (merged[k] == null) merged[k] = v;
  return { ...merged, partial: ['repos', 'followers', 'stars', 'days'].some((k) => merged[k] == null) };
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
    loadActivity(controller.signal)
      .then((data) => {
        if (!data.partial) writeCache(data); // a partial copy is not kept, so the next visit tries again
        setState({ status: 'ready', data });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setState({ status: 'error', data: null });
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
