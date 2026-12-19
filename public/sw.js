/* GlobalDocx Pro service worker
 * - precaches the app shell and its built JS/CSS so the app opens offline
 * - pages: network-first, falling back to the cached shell
 * - static assets: stale-while-revalidate
 * - never touches cross-origin requests (Supabase, PayPal, exchange rates) */
const CACHE = 'globaldocx-v2';
const SHELL = ['/', '/manifest.json', '/favicon.png', '/logo.png', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL);
      try {
        const html = await (await fetch('/', { cache: 'no-store' })).text();
        const assets = [...new Set(html.match(/\/assets\/[^"'\s)]+\.(?:js|css)/g) || [])];
        await Promise.all(assets.map((a) => cache.add(a).catch(() => undefined)));
      } catch (e) {
        /* offline during install: runtime caching will fill in */
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/globaldocx-updates.json' || url.pathname === '/sw.js') return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy));
          }
          return res;
        })
        .catch(() => caches.match('/').then((r) => r || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
