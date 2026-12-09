// Juniper's service worker — small and hand-written.
// The app shell (manifest + icons) is cached for offline use, but the
// page itself is NETWORK-FIRST: her updates must arrive by refresh and
// never get trapped behind a stale cache. juniper-save.json is never
// cached either — her save file should always be fetched fresh.
var CACHE = 'juniper-shell-v1';
var SHELL = [
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  var isPage = e.request.mode === 'navigate'
    || url.pathname.endsWith('/')
    || url.pathname.endsWith('index.html');
  if (isPage) {
    // Network-first: fresh code wins; the cached page is only the
    // offline fallback.
    e.respondWith(
      fetch(e.request).then(function (r) {
        var copy = r.clone();
        caches.open(CACHE).then(function (c) { c.put('index.html', copy); });
        return r;
      }).catch(function () { return caches.match('index.html'); })
    );
    return;
  }
  // Cache-first for the static shell; everything else (her save file)
  // falls through to the network untouched.
  e.respondWith(
    caches.match(e.request).then(function (hit) { return hit || fetch(e.request); })
  );
});
