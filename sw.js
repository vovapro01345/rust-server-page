/* ============================================
   rust-server-page — sw.js
   Network-first for app files, cache-first for assets
   ============================================ */

const CACHE_NAME = 'rust-server-v0.3';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './config.js',
    './manifest.json'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(key => key.startsWith('rust-server-') && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);

    if (url.origin !== self.location.origin || request.method !== 'GET') return;

    const isAppFile = request.mode === 'navigate' || /\.(?:js|css)$/.test(url.pathname);

    const updateCache = response => {
        if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
    };

    if (isAppFile) {
        event.respondWith(
            fetch(request)
                .then(updateCache)
                .catch(async () => (await caches.match(request)) || caches.match('./index.html'))
        );
        return;
    }

    event.respondWith(
        caches.match(request).then(cached =>
            cached || fetch(request).then(updateCache)
        )
    );
});
