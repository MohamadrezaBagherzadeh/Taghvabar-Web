const CACHE_NAME = 'taghvabar-pwa-v1.3.6';
const PRECACHE_URLS = [
  '/offline.html',
  '/icon.svg',
  '/favicon.ico',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/assets/icons/brand-logo.png',
  '/assets/fonts/Vazirmatn-Regular.ttf',
  '/assets/fonts/Vazirmatn-Bold.ttf',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache dynamic API/auth endpoints
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/manager/')) {
    return;
  }

  // Page navigations: network-first, falling back to offline.html when offline or server down
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          if (networkResponse.status >= 502) {
            const offlinePage = await caches.match('/offline.html');
            return offlinePage || networkResponse;
          }
          return networkResponse;
        } catch {
          const offlinePage = await caches.match('/offline.html');
          return (
            offlinePage ||
            new Response('اتصال به اینترنت یا سرور برقرار نیست.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        }
      })()
    );
    return;
  }

  // Next.js JS/CSS chunks: network-first so new deployments/dev edits apply immediately
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Static fonts and icons: cache-first with background refresh
  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/offline.html' ||
    url.pathname === '/icon.svg' ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/apple-touch-icon.png' ||
    url.pathname.startsWith('/pwa-');

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || fetchPromise;
      })
    );
  }
});
