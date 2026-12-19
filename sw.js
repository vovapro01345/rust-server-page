/* ============================================
   rust-server-page — sw.js
   Простой service worker: cache-first для статики
   ============================================ */

const CACHE_NAME = 'rust-server-v0.2';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './config.js',
    './manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(k => k !== CACHE_NAME)
                    .map(k => caches.delete(k))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const url = event.request.url;

    // Не кэшируем внешние запросы (Steam API, QR, шрифты)
    if (!url.startsWith(self.location.origin)) return;

    event.respondWith(
        const isDocument = event.request.mode === 'navigate';
        const isAppCode = /\\.(?:js|css)$/.test(new URL(url).pathname);
        const networkFirst = isDocument || isAppCode;
        const cached = () => caches.match(event.request);
        const updateCache = response => {
            if (response && response.ok) {
                const clone = response.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
            }
            return response;
        };
        event.respondWith(
            networkFirst
                ? fetch(event.request).then(updateCache).catch(() => cached().then(hit => hit || caches.match('./index.html')))
                : cached().then(hit => hit || fetch(event.request).then(updateCache))
        )
    );
});
