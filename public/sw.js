// Minimal service worker: caches ONLY static build assets, icons and an offline page.
// Everything else (HTML, /api/, accounts, checkout, previews, services, cross-origin) goes straight to the network.
// Nothing personal is ever cached: no pages, no API answers, no documents, no payment responses.
const BUILD = "__AH_BUILD__"; // replaced with the build id at build time (astro.config.mjs, build-id)
const PREFIX = "ah-static-";
const CACHE = PREFIX + BUILD;
const OFFLINE_URL = "/offline"; // the worker serves offline.html at /offline (307 from /offline.html)
const PRECACHE = [OFFLINE_URL, "/favicon.svg"];

// Never cache these paths, even if a later rule would match them.
const NEVER = ["/api/", "/admin", "/account", "/checkout", "/pay", "/paypal", "/cv-preview", "/doc-preview", "/documents/", "/services/"];

// Hashed build files and fonts never change under the same URL: cache-first.
const IMMUTABLE = [/^\/_astro\/.+\.(css|js)$/, /^\/fonts\//];
// Icons and the favicon keep their URL when they change: show the cached one, refresh it in the background.
const REVALIDATE = [/^\/icons\//, /^\/favicon\.svg$/];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

// Keep this build's cache and the one before it: a tab that is still open on the previous build can
// still load its own (now removed from the server) script chunks. Older caches are deleted.
const age = (name) => (name === PREFIX + "v1" ? "0" : name.slice(PREFIX.length));
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        const ours = keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).sort((a, b) => (age(a) < age(b) ? -1 : 1));
        const keepPrevious = ours.slice(-1);
        return Promise.all(ours.filter((k) => !keepPrevious.includes(k)).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim()),
  );
});

// The page asks which build this worker belongs to (the update notice compares page, worker and server).
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "AH_VERSION" && event.ports && event.ports[0]) event.ports[0].postMessage({ build: BUILD });
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Only GET, same-origin. POSTs and third parties (PayPal, Google...) are not intercepted.
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations, on every path: network only (never cached); if the network fails, a clear
  // "no connection" page instead of an old copy or the browser's error.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (NEVER.some((p) => url.pathname.startsWith(p))) return;

  if (IMMUTABLE.some((re) => re.test(url.pathname))) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (REVALIDATE.some((re) => re.test(url.pathname))) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => hit);
        if (hit) event.waitUntil(fresh.then(() => undefined));
        return hit || fresh;
      }),
    );
  }
  // Everything else: network only.
});
