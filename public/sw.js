// GharHisab Industrial PWA Service Worker
const CACHE_VERSION = "gharhisab-v3";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;

const PRECACHE_ASSETS = [
  "/",
  "/dashboard",
  "/houses",
  "/rooms",
  "/bulk-billing",
  "/payments",
  "/emails",
  "/settings",
  "/login",
  "/manifest.json",
  "/favicon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/apple-touch-icon.png",
];

// Install: precache app shell and static assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => {
        return cache.addAll(PRECACHE_ASSETS).catch((err) => {
          console.warn("[SW] Pre-cache partial fail:", err);
        });
      })
      .then(() => self.skipWaiting())
  );
});

// Activate: clean up ALL outdated caches immediately and claim clients
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        return Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("gharhisab-") &&
                key !== STATIC_CACHE &&
                key !== DYNAMIC_CACHE
            )
            .map((key) => {
              console.log("[SW] Removing outdated cache:", key);
              return caches.delete(key);
            })
        );
      })
      .then(() => self.clients.claim())
      .then(async () => {
        const allClients = await self.clients.matchAll({
          includeUncontrolled: true,
          type: "window",
        });
        for (const client of allClients) {
          client.postMessage({
            type: "SW_ACTIVATED",
            version: CACHE_VERSION,
          });
        }
      })
  );
});

// Fetch: Network-only for APIs & cross-origin requests; Network-first for pages
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Non-GET requests pass directly through
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Ignore chrome extensions or non-http(s) requests
  if (!url.protocol.startsWith("http")) return;

  // Never intercept cross-origin requests (e.g. backend API at localhost:8000 or PythonAnywhere)
  // or any API / version check / Next.js data requests to prevent stale tenant phone numbers or financial data!
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/data/")
  ) {
    return;
  }

  // Static Assets (_next/static, icons, images, fonts): Stale-while-revalidate
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.match(/\.(png|jpg|jpeg|svg|webp|woff|woff2|ttf|eot|ico)$/)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const clone = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached || caches.match("/icons/icon-192.png"));

        return cached || networkFetch;
      })
    );
    return;
  }

  // HTML page navigation: Network-first with cache fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const dashboardFallback = await caches.match("/dashboard");
          if (dashboardFallback) return dashboardFallback;
          return caches.match("/");
        })
    );
    return;
  }

  // Other same-origin GET requests: Network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, clone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(request))
  );
});

// Support manual skipWaiting and cache flush from client
self.addEventListener("message", (event) => {
  if (!event.data) return;

  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (event.data.type === "CLEAR_CACHES") {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});
