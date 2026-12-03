// Same-origin by default (Vite proxies /api in dev; Express serves the build in prod).
// Set VITE_API_URL when the API is hosted on a different domain.
const BASE = import.meta.env.VITE_API_URL || '';

/**
 * A small fetch wrapper with the parts of axios this site used: JSON in and out, a timeout, and an error that
 * carries `response: { status, data }` when the server answered (no `response` = it never got there).
 */
async function request(method, url, { body, signal, timeout = 10000 } = {}) {
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  const timer = setTimeout(abort, timeout);
  signal?.addEventListener('abort', abort);
  try {
    const res = await fetch(BASE + url, {
      method,
      signal: ctrl.signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw Object.assign(new Error(`Request failed with status ${res.status}`), { response: { status: res.status, data } });
    return { status: res.status, data };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

const api = {
  get: (url, opts) => request('GET', url, opts),
  post: (url, body, opts) => request('POST', url, { ...opts, body }),
};

export default api;
