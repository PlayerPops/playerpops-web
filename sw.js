// public/sw.js
const CACHE_NAME = 'ppops-v3';   // bump v1 -> v2 so old cache clears
const SCOPE_ROOT = '/play';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) =>
        cache.addAll([
          SCOPE_ROOT,
          `${SCOPE_ROOT}/`,
          '/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf',
        ]).catch(() => {})
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (
    url.origin.includes('supabase.co') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/functions/')
  ) {
    return;
  }

  const isPlay = url.pathname.startsWith(SCOPE_ROOT);
  const isAsset = url.pathname.startsWith('/assets/') || url.pathname.startsWith('/_expo/static/');

  if (!isPlay && !isAsset) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || (isPlay ? caches.match(SCOPE_ROOT) : undefined)))
  );
});