const scope = self.registration.scope;
const prefix = 'thinking-lab-shell:' + scope + ':';
const cacheName = prefix + '6.0.1';
const shell = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png','./curriculum/scenes-1.js','./curriculum/scenes-2.js','./curriculum/scenes-3.js','./curriculum/quick-1.js','./curriculum/quick-2.js','./curriculum/quick-3.js','./curriculum/quick-4.js','./curriculum/quick-5.js','./curriculum/quick-6.js','./curriculum/quick-7.js','./curriculum/quick-8.js','./curriculum/quick-9.js','./curriculum/quick-10.js','./curriculum/data-1.js','./curriculum/data-2.js','./curriculum/data-3.js','./curriculum/data-4.js','./curriculum/data-5.js','./curriculum/data-6.js','./curriculum/data-7.js','./curriculum/data-8.js','./curriculum/data-9.js','./curriculum/data-10.js','./curriculum/data-11.js','./curriculum/data-12.js','./curriculum/data-13.js','./curriculum/cases-1.js','./curriculum/cases-2.js','./curriculum/cases-3.js','./curriculum/cases-4.js','./curriculum/cases-5.js','./curriculum/cases-6.js','./curriculum/cases-7.js'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    if (event.request.mode === 'navigate') return (await cache.match(new URL('index.html',scope))) || fetch(event.request);
    return (await cache.match(event.request)) || fetch(event.request);
  }));
});
