// public/sw.js
// Service worker for Player Pops PWA at playerpopsapp.com/play
// Scope "/play" controls the /play route and everything under it.

const CACHE_NAME = 'ppops-v1';
const SCOPE_ROOT = '/play';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll([SCOPE_ROOT, `${SCOPE_ROOT}/`]).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never touch auth / API / Supabase traffic — network only.
  if (
    url.origin.includes('supabase.co') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/functions/')
  ) {
    return;
  }

  // Only handle requests inside the /play scope.
  if (!url.pathname.startsWith(SCOPE_ROOT)) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match(SCOPE_ROOT)))
  );
});