/* sw.js — Offline-First Service Worker for MyLaw2Search V2 */

const CACHE_NAME = 'mylaw2search-v2-cache-v17';

const CORE_ASSETS = [
  './',
  './index.html',
  './about.html',
  './privacy.html',
  './terms.html',
  './advertise.html',
  './css/app.css',
  './js/folder.js',
  './js/reader-drawer.js',
  './js/search-engine.js',
  './js/app.js',
  './js/ads.js',
  './data/manifest.json',
  './data/triage-cards.json',
  './data/dot-fmcsa.json',
  './data/ny-vtl.json',
  './data/ny-penal-cpl.json',
  './data/federal-code.json',
  './data/local-municipal.json',
  './data/ny-central-mohawk.json',
  './data/ny-hudson-li.json',
  './data/ny-western.json',
  './data/ny-finger-lakes.json',
  './data/ny-capital-adirondack.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
