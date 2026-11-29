// Keep the offline cache limited to Petals' own public, static resources.
const CACHE = 'petals-v19';
const PRECACHE = [
  '/',
  '/index.html',
  '/about.html',
  '/privacy.html',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/web-app-manifest-192x192.png',
  '/web-app-manifest-512x512.png',
  '/site.webmanifest',
  '/audio/soft-key-v2.wav',
  '/audio/dreamy-complete-clear.mp3',
];
// Large and optional: cached only after it has actually been requested once,
// so install stays small and mobile data is not spent on unused ambience.
const OPTIONAL_ASSETS = ['/audio/gentle-stream.mp3'];
// Read-only pages with no per-user state. They are precached at install, so
// serving them from the cache is instant and needs no network round trip.
const CACHE_FIRST = new Set([
  '/', '/index.html',
  '/about.html', '/privacy.html',
  '/favicon.svg', '/favicon-32x32.png', '/favicon-96x96.png',
  '/apple-touch-icon.png', '/site.webmanifest',
]);
const CACHEABLE = new Set([...PRECACHE, ...OPTIONAL_ASSETS]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('petals-') && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Never intercept form submissions, external resources, or arbitrary paths.
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      url.search || request.headers.has('range') || !CACHEABLE.has(url.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    // Static pages: answer from the cache immediately, and only fall back to
    // the network on a miss. Revalidating these made "About Petals" wait for a
    // round trip for a file that never changes between deploys.
    if (CACHE_FIRST.has(url.pathname)) {
      const cached = await cache.match(request);
      if (cached) {
        // Refresh in the background so a deploy still reaches the user.
        fetch(request).then(async (response) => {
          if (response.ok && response.status === 200) {
            try { await cache.put(request, response.clone()); } catch { /* Storage may be full. */ }
          }
        }).catch(() => { /* Offline: keep the cached copy. */ });
        return cached;
      }
    }

    try {
      const response = await fetch(request);
      // Don't persist errors, redirects, partial responses, or private responses.
      if (response.ok && response.status === 200 && response.type === 'basic' &&
          !response.redirected && !/\b(?:no-store|private)\b/i.test(response.headers.get('cache-control') || '')) {
        try { await cache.put(request, response.clone()); } catch { /* Storage may be full. */ }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      throw error;
    }
  })());
});
