/*
 * Service worker: makes the site installable and lets a visited page open offline. Registered by src/main.jsx in
 * production over https only.
 *   - pages: network first, so a deploy shows at once; offline, the last copy (or the home page shell) instead
 *   - /assets/* (content-hashed by Vite, never change): cache first
 *   - images, the résumé and certificates: the cached copy at once, refreshed in the background
 * API calls, other sites and anything but GET are never touched. Bump VERSION to drop every old cache.
 */
const VERSION = 'v1';
const CACHE = `portfolio-${VERSION}`;
const SHELL = ['/', '/favicon.svg', '/logo-192.png', '/logo-512.png', '/manifest.webmanifest'];
const MEDIA = /\.(?:png|jpe?g|webp|svg|gif|ico|pdf|mp4)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('portfolio-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const put = (req, res) => {
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => put(req, res))
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/')))
    );
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
    return;
  }
  if (MEDIA.test(url.pathname) && !req.headers.has('range')) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const fresh = fetch(req)
          .then((res) => put(req, res))
          .catch(() => hit);
        return hit || fresh;
      })
    );
  }
});
