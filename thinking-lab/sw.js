const scope = self.registration.scope;
const prefix = 'thinking-lab-shell:' + scope + ':';
const cacheName = prefix + '7.3.7-studio-studio4';
const shell = ["./daily-steps.js?v=4",'./', './index.html', './ux-v63.js', './capital-content-v66.js', './manifest.webmanifest', './capital-192.png', './capital-512.png', './capital-icon.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell.map(path => new Request(path, {cache:"reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    if (event.request.mode === 'navigate') {
      try { const live = await fetch(event.request, {cache:'no-cache'}); if(live.ok) return live; } catch {}
      return (await cache.match(new URL('index.html',scope))) || Response.error();
    }
    return (await cache.match(event.request)) || fetch(event.request);
  }));
});
