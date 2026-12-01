const CACHE = 'startech-pwa-v1';
const SHELL = ['/', '/manifest.webmanifest', '/startech-logo.png?v=3', '/icon-192.png?v=3', '/icon-512.png?v=3', '/icon-maskable-512.png?v=3'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Single unified web PWA: never intercept API calls; everything else is same-origin web content.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(async (response) => {
      if (response.ok && url.pathname === '/') {
        const cache = await caches.open(CACHE);
        await cache.put('/', response.clone());
      }
      return response;
    }).catch(async () => (await caches.match('/')) || Response.error()));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then(async (response) => {
    if (response.ok && (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icon') || url.pathname.startsWith('/startech-logo'))) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  })));
});
