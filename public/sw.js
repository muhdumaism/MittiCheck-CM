/* MittiCheck service worker: offline fallback page, cached report PDFs, and recently viewed pages. */
const VERSION = "v1";
const STATIC = `mc-static-${VERSION}`;
const PAGES = `mc-pages-${VERSION}`;
const REPORTS = "mc-reports";
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/icons/icon.svg", "/icons/icon-192.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("mc-") && k !== STATIC && k !== PAGES && k !== REPORTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Report PDFs: a published version never changes, so serve from cache once downloaded.
  if (/^\/api\/reports\/[^/]+\/pdf$/.test(url.pathname)) {
    event.respondWith(
      caches.open(REPORTS).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // Hashed build assets: cache first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // Page navigations: network first; keep a copy of farmer report pages for offline reading.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.pathname.startsWith("/app/reports")) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match(OFFLINE_URL))),
    );
  }
});

// Logging out clears anything personal we cached.
self.addEventListener("message", (event) => {
  if (event.data === "mc-clear") {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k === PAGES || k === REPORTS).map((k) => caches.delete(k)))));
  }
});
