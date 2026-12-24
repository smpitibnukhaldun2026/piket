/* Service worker: hanya aset statis (cache-dulu + segarkan di latar). API GAS TIDAK PERNAH di-cache. Naikkan VERSI tiap rilis. */
var VERSI = '1.5.1', V = '?v=' + VERSI;
var AWALAN = 'jp:' + self.registration.scope + ':', NAMA = AWALAN + VERSI;      // per alamat: aplikasi lain di domain github.io yang sama tidak terganggu
var ASET = ['./', 'index.html', 'css/style.css' + V, 'js/config.js', 'js/ikon.js' + V, 'js/core.js' + V, 'js/util.js' + V, 'js/hal-dashboard.js' + V, 'js/hal-absensi.js' + V, 'js/hal-kejadian.js' + V, 'js/hal-rekap.js' + V, 'js/hal-admin.js' + V, 'js/app.js' + V, 'js/pwa.js' + V, 'icon.svg', 'manifest.json', 'ikon/icon-192.png', 'ikon/icon-512.png', 'ikon/apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(NAMA).then(function (c) { return c.addAll(ASET.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== NAMA && (k.indexOf(AWALAN) === 0 || /^jp-\d/.test(k)); }).map(function (k) { return caches.delete(k); }));   // /^jp-\d/ = cache versi ≤ 1.4.1
  }).then(function () { return self.clients.claim(); }));
});
function dariCache(k) { return caches.open(NAMA).then(function (c) { return c.match(k); }); }
function jaringan(req) { return fetch(req).then(function (r) { if (r.ok) { var salinan = r.clone(); caches.open(NAMA).then(function (c) { return c.put(req, salinan); }).catch(function () { }); } return r; }); }
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;                                       // GAS & luar origin: langsung jaringan
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(function () { return dariCache('index.html').then(function (r) { return r || Response.error(); }); })); return; }
  if (/\/js\/config\.js$/.test(u.pathname)) { e.respondWith(jaringan(e.request).catch(function () { return dariCache('js/config.js').then(function (r) { return r || Response.error(); }); })); return; }   // config: selalu yang terbaru, cadangan saat offline
  if (u.href.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(dariCache(e.request).then(function (hit) {
    var net = jaringan(e.request);
    if (hit) { net.catch(function () { }); return hit; }
    return net;
  }));
});
