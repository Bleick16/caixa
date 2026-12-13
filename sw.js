const CACHE_NAME = 'livro-caixa-v7.0.9';
const VAULT_CACHE = 'livro-caixa-backup-vault-v1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== VAULT_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const reqUrl = new URL(e.request.url);
  if (reqUrl.protocol !== 'http:' && reqUrl.protocol !== 'https:') return;
  if (reqUrl.pathname.includes('__livro_caixa_vault__')) return;
  if (reqUrl.hostname === 'script.google.com' || reqUrl.hostname.endsWith('.googleusercontent.com')) return;

  const isSameOrigin = reqUrl.origin === self.location.origin;
  const isTailwindCdn = reqUrl.hostname === 'cdn.tailwindcss.com';
  const isNavigation = e.request.mode === 'navigate' || reqUrl.pathname.endsWith('.html') || reqUrl.pathname.endsWith('/');

  if (!isSameOrigin && !isTailwindCdn) return;

  if (!isNavigation) {
    e.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(e.request).then((cached) => {
          const networkPromise = fetch(e.request)
            .then((res) => {
              if (res && (res.ok || (isTailwindCdn && res.type === 'opaque'))) {
                cache.put(e.request, res.clone()).catch(() => {});
              }
              return res;
            })
            .catch(() => null);
          return cached || networkPromise.then((res) => res || Response.error());
        })
      )
    );
    return;
  }

  e.respondWith(
    fetchWithTimeout(e.request, 2500)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request).then((cached) => cached || caches.match('./index.html') || Response.error())
      )
  );
});