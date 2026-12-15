/* sw.js — Kairos offline */
var V = 'kairos-offline-v1';
var SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(V).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== V) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

function isAudio(u) {
  return u.pathname.indexOf('/sounds/') >= 0 || /\.(m4a|mp3|ogg|wav)$/i.test(u.pathname);
}
function isStatic(u) {
  return /\.(png|jpg|jpeg|svg|webp|ico|json|css|js|woff2?)$/i.test(u.pathname);
}
function offlinePage() {
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Kairos</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#06060a;color:#fff;font:600 16px -apple-system,BlinkMacSystemFont,sans-serif"><div style="text-align:center;padding:24px"><div style="font-size:13px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#B79BFF">Kairos</div><p style="opacity:.6;font-weight:500;margin-top:10px;line-height:1.5">Открой один раз с интернетом,<br>чтобы включить офлайн.</p></div>',
    { headers: { 'content-type': 'text/html; charset=utf-8' } }
  );
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  /* HTML: сеть в приоритете, мимо HTTP-кэша GitHub Pages */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'reload' }).then(function (res) {
        var ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.indexOf('text/html') >= 0) {
          var copy = res.clone();
          caches.open(V).then(function (c) {
            c.put('./index.html', copy).catch(function () {});
          });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./').then(function (h2) {
            return h2 || offlinePage();
          });
        });
      })
    );
    return;
  }

  /* Звуки: кэш первым делом, докачка по мере воспроизведения */
  if (isAudio(url)) {
    if (req.headers.get('range')) { e.respondWith(fetch(req)); return; }
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok && res.status === 200) {
            var copy = res.clone();
            caches.open(V).then(function (c) { c.put(req, copy).catch(function () {}); });
          }
          return res;
        }).catch(function () { return new Response('', { status: 504 }); });
      })
    );
    return;
  }

  /* Иконки, манифест, шрифты: кэш + фоновое обновление */
  if (isStatic(url)) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(V).then(function (c) { c.put(req, copy).catch(function () {}); });
          }
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
});