const cacheName = "career-os-shell-v19-studio-visual1";
const assets = ["./daily-steps.js?v=2",
  "../return-nav.js",
  "../personal-cloud-sync.mjs?v=62",
  "./",
  "./index.html",
  "./style.css?v=9",
  "./app.js?v=13",
  "./model.js?v=12",
  "./tax-route.js?v=1",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) =>
        c.addAll(assets.map((p) => new Request(p, { cache: "reload" }))),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("career-os-shell-") && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const path = assets.find(
    (asset) =>
      new URL(asset, self.registration.scope).origin === url.origin &&
      new URL(asset, self.registration.scope).pathname === url.pathname,
  );
  if (path)
    event.respondWith(
      caches
        .open(cacheName)
        .then(
          async (cache) =>
            (await cache.match(new URL(path, self.registration.scope).href)) ||
            fetch(request),
        ),
    );
});
