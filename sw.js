const CACHE_NAME = 'livro-caixa-v1.6';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (event) =&gt; {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) =&gt; cache.addAll(ASSETS))
      .then(() =&gt; self.skipWaiting())
  );
});

self.addEventListener('activate', (event) =&gt; {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) =&gt; {
  event.respondWith(
    caches.match(event.request).then((response) =&gt; response || fetch(event.request))
  );
});