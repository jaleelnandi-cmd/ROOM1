const CACHE = "startech-pwa-v6";
const SHELL = [
  "/",
  "/manifest.webmanifest",
  "/startech-logo.png?v=4",
  "/icon-192.png?v=4",
  "/icon-512.png?v=4",
  "/icon-maskable-512.png?v=4",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => (key.startsWith("startech-") || key.startsWith("staywise-")) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // App shell navigation: network first, fall back to the cached shell when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put("/", response.clone());
          }
          return response;
        })
        .catch(async () => (await caches.match("/")) || (await caches.match(request)) || Response.error()),
    );
    return;
  }

  // Static assets: cache first, then network with background caching.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then(async (response) => {
          const path = new URL(request.url).pathname;
          if (
            response.ok &&
            (path.startsWith("/_next/static/") || path.startsWith("/icon") || path.startsWith("/startech-logo"))
          ) {
            const cache = await caches.open(CACHE);
            await cache.put(request, response.clone());
          }
          return response;
        }),
    ),
  );
});
