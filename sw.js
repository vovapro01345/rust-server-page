const CACHE_NAME = "rust-server-v0.10";
const APP_FILES = ["./", "./index.html", "./style.css", "./script.js", "./config.js", "./manifest.json", "./assets/fonts/fonts.css", "./assets/icons/server.svg", "./assets/icons/theme.svg", "./assets/icons/map.svg", "./assets/icons/calendar.svg", "./assets/icons/event.svg", "./assets/icons/gallery.svg", "./assets/icons/close.svg"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("rust-server-") && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== "GET") return;
  if (request.mode === "navigate" || /\.(?:js|css)$/.test(url.pathname)) {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
      return response;
    }).catch(async () => (await caches.match(request)) || caches.match("./index.html")));
  } else {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
  }
});
