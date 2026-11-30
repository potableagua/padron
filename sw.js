/**
 * App Padrón — service worker (v10)
 * Guarda una copia de la página para poder abrir la app sin señal.
 * No guarda datos de cuentas: la lista de válvulas y los reportes sin señal los maneja la página en el celular.
 * Estrategia: primero la red (siempre la versión más nueva); si no hay señal, la copia guardada.
 */
const CACHE = 'padron-v10';
const ARCHIVOS = ['./', './index.html', './config.js', './manifest.webmanifest', './logo.jpg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ARCHIVOS.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(claves.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // el servidor (Apps Script), mapas y fuentes no se guardan
  e.respondWith(
    fetch(req).then(function (resp) {
      if (resp && resp.ok) {
        const copia = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copia); });
      }
      return resp;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) {
        return r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined) || Response.error();
      });
    })
  );
});
