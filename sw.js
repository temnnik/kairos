/* sw.js — Kairos offline */
var V = 'kairos-v15';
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
    caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) { if (k !== V) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

function isAudio(u) { return u.pathname.indexOf('/sounds/') >= 0 || /\.(m4a|mp3|ogg|wav)$/i.test(u.pathname); }
function isStatic(u) { return /\.(png|jpg|jpeg|svg|webp|ico|json|css|js|woff2?)$/i.test(u.pathname); }

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  /* audio: cache first, fill on demand */
  if (isAudio(url)) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && (res.ok || res.status === 206)) {
            var copy = res.clone();
            caches.open(V).then(function (c) { c.put(req, copy).catch(function () {}); });
          }
          return res;
        }).catch(function () { return new Response('', { status: 504 }); });
      })
    );
    return;
  }

  /* navigation: network first, only cache complete HTML */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.indexOf('text/html') >= 0) {
          var copy = res.clone();
          caches.open(V).then(function (c) {
            c.put('./index.html', copy).catch(function () {});
            c.put('./', copy.clone()).catch(function () {});
          });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./').then(function (h2) {
            return h2 || new Response('<!doctype html><meta charset="utf-8"><title>Kairos</title><body style="background:#06060a;color:#fff;font:16px -apple-system,sans-serif;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><b>Kairos</b><br><span style="opacity:.6">Open once online to enable offline.</span></div>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
          });
        });
      })
    );
    return;
  }

  /* static: stale-while-revalidate */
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