// Service worker: network-first untuk navigasi, cache-first untuk aset ber-hash, SWR untuk statis lainnya.
const CACHE_STATIS = 'siswa-verse-static-v3';
const CACHE_ASET = 'siswa-verse-assets-v2';
const DAFTAR_CACHE = new Set([CACHE_STATIS, CACHE_ASET]);
const PRA_CACHE = ['/manifest.webmanifest', '/icon.svg', '/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE_STATIS)
      .then((c) => c.addAll(PRA_CACHE).catch(() => {})),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !DAFTAR_CACHE.has(k)).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const salinan = res.clone();
            caches.open(CACHE_STATIS).then((c) => c.put('/index.html', salinan));
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then((hit) => hit || caches.match('/'))),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      caches.match(e.request).then(
        (hit) =>
          hit ||
          fetch(e.request).then((res) => {
            if (res.ok) {
              const salinan = res.clone();
              caches.open(CACHE_ASET).then((c) => c.put(e.request, salinan));
            }
            return res;
          }),
      ),
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((hit) => {
      const jaringan = fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const salinan = res.clone();
            caches.open(CACHE_STATIS).then((c) => c.put(e.request, salinan));
          }
          return res;
        })
        .catch(() => hit);
      return hit || jaringan;
    }),
  );
});
