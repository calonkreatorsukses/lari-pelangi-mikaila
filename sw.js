/* Lari Pelangi Mikaila — service worker.
   Cache app-shell saja; video kamera tidak pernah disentuh/diunggah.
   Naikkan versi CACHE setiap index.html diperbarui. */
var CACHE = "lari-pelangi-v1";
var APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  /* Hanya layani dari cache untuk berkas domain sendiri (app-shell).
     CDN MediaPipe/font tetap lewat jaringan biasa. */
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      /* Halaman utama: jaringan dulu supaya update cepat sampai,
         berkas lain: cache dulu supaya offline tetap jalan. */
      if (req.mode === "navigate") return network.then(function (r) { return r || cached; });
      return cached || network;
    })
  );
});
