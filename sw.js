// Offline after the first open, and always the newest build when the device is online.
//
// The cache name carries the build id, stamped into this file at build time (see stampServiceWorker in vite.config.ts),
// so a new build starts with an empty shell cache and the old one is thrown away on activate. index.html is
// network-first: it is the file that names the hashed bundles, so a stale copy would pin the whole app to an old build
// (which is exactly what happened with the fixed ygo-v5 name). Hashed files under /assets/ can never be stale, so they
// are cache-first. Data and pictures that keep a stable name are network-first with a cache fallback, so a phone that
// is online reads the current text and a phone that is offline still plays.
const BUILD = 'f92c880f54';
const SHELL = `ygo-shell-${BUILD}`;
// Card pictures are the publisher's, served from their CDN; each one is kept the first time it is seen so a deck
// already looked at plays offline.
const CARDS = 'ygo-cards-v1';
// Card pictures and character portraits both come from outside CDNs and are kept the first time they are seen.
const CARD_HOSTS = ['images.ygoprodeck.com', 'static.wikia.nocookie.net'];
const PRECACHE = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg'];

/** Files whose URL changes with their content: safe to answer from the cache without asking the network. */
const immutable = (path) => path.includes('/assets/') || path.startsWith('/art/') || path.startsWith('/third-party/');

self.addEventListener('install', (e) => {
  // A failed precache must never leave the old worker in charge: take over first, fill the cache as far as it goes.
  e.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(SHELL);
        await cache.addAll(PRECACHE);
      } catch {
        /* the shell will be filled from the network on first use */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== CARDS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const networkFirst = (request, cacheName) =>
  fetch(request)
    .then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(cacheName).then((c) => c.put(request, copy));
      }
      return res;
    })
    .catch(() => caches.match(request).then((hit) => hit ?? (request.mode === 'navigate' ? caches.match('index.html') : Response.error())));

const cacheFirst = (request, cacheName) =>
  caches.open(cacheName).then(async (c) => {
    const hit = await c.match(request);
    if (hit) return hit;
    const res = await fetch(request);
    if (res && (res.ok || res.type === 'opaque')) c.put(request, res.clone());
    return res;
  });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== location.origin) {
    if (!CARD_HOSTS.includes(url.hostname)) return;
    e.respondWith(cacheFirst(e.request, CARDS).catch(() => Response.error()));
    return;
  }
  const path = url.pathname;
  const isShell = e.request.mode === 'navigate' || path.endsWith('/index.html') || path.endsWith('/');
  if (isShell) e.respondWith(networkFirst(e.request, SHELL));
  else if (immutable(path)) e.respondWith(cacheFirst(e.request, SHELL));
  else e.respondWith(networkFirst(e.request, SHELL));
});
