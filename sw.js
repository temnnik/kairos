<<<<<<< HEAD
const CACHE_VERSION = 'kairos-v12';
=======
const CACHE = 'kairos-v10';
const ASSETS = ['/kairos/index.html', '/kairos/manifest.json'];
>>>>>>> 1b400eb7fc3c226b2df2b7345f4dcde742699a8e

// Что кэшируем сразу при установке
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Установка: кэшируем shell
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

// Активация: удаляем старые кэши
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: разные стратегии для разных ресурсов
self.addEventListener('fetch', e => {
<<<<<<< HEAD
  const url = new URL(e.request.url);

  // Звуки: cache-first (тяжёлые, редко меняются)
  if (url.pathname.includes('/sounds/')) {
    e.respondWith(
      caches.match(e.request).then(cached => {
        if (cached) return cached;
        return fetch(e.request).then(res => {
          if (res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then(c => c.put(e.request, copy));
          }
          return res;
        }).catch(() => new Response('', {status: 404}));
      })
    );
    return;
  }

  // Навигация (HTML): network-first, fallback на кэш
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Остальное (картинки, шрифты): stale-while-revalidate
  e.respondWith(
    caches.match(e.request).then(cached => {
      const fetchPromise = fetch(e.request).then(res => {
        if (res.ok && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

// Обновление: когда приходит новый SW — сразу активируем
self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
=======
  e.respondWith(caches.match(e.request).then(c => c || fetch(e.request)));
});
>>>>>>> 1b400eb7fc3c226b2df2b7345f4dcde742699a8e
