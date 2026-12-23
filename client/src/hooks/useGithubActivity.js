import { useCallback, useEffect, useState } from 'react';
import api from '../lib/api.js';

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
    api
      .get('/api/github-activity', { signal: controller.signal, timeout: 15000 })
      .then(({ data }) => {
        if (!data?.success || !data.data) throw new Error('unexpected payload');
        writeCache(data.data);
        setState({ status: 'ready', data: data.data });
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
