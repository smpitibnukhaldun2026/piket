/* pwa.js — pasang aplikasi (Android/desktop: dialog bawaan; iPhone & lainnya: petunjuk), pemberitahuan versi baru. Berdiri sendiri: tidak mengubah alur aplikasi. */
(function () {
  var JP = window.JP, $ = JP.$, ajakan = null, ua = navigator.userAgent;
  var IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(ua);
  var DALAM_APP = /FBAN|FBAV|Instagram|Line\/|WhatsApp|; wv\)/.test(ua);                 // peramban di dalam aplikasi lain tidak bisa memasang PWA
  function terpasang() { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; }
  function tampil(ya) { JP.$$('[data-pasang]').forEach(function (b) { b.hidden = !ya; }); }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ajakan = e; tampil(!terpasang()); });
  window.addEventListener('appinstalled', function () { ajakan = null; tampil(false); JP.UI.toast('Aplikasi terpasang. Buka dari layar utama.', 'ok'); });

  function petunjuk() {
    var l;
    if (DALAM_APP) l = ['Ketuk menu <b>⋮</b> atau <b>•••</b> di pojok layar.', 'Pilih <b>Buka di ' + (IOS ? 'Safari' : 'Chrome') + '</b>.', 'Di sana, ketuk lagi tombol <b>Pasang Aplikasi</b>.'];
    else if (IOS) l = ['Buka halaman ini di <b>Safari</b>.', 'Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).', 'Pilih <b>Tambahkan ke Layar Utama</b> (Add to Home Screen), lalu <b>Tambah</b>.'];
    else if (ANDROID) l = ['Buka halaman ini di <b>Chrome</b>.', 'Ketuk menu <b>⋮</b> di pojok kanan atas.', 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.'];
    else l = ['Buka halaman ini di <b>Chrome</b> atau <b>Edge</b>.', 'Klik ikon <b>pasang</b> di ujung kanan bilah alamat, atau buka menu peramban.', 'Pilih <b>Instal</b>.'];
    JP.UI.modal('Pasang Aplikasi', '<ol class="pwa-ol">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol><p class="tiny">Bila sudah pernah dipasang, buka langsung dari ikon Jurnal Piket di layar utama.</p>', { aksi: '<button class="btn pri" data-tutup>Mengerti</button>' });
  }
  function pasang() {
    if (!ajakan) return petunjuk();
    var a = ajakan; ajakan = null; a.prompt();                                            // satu ajakan hanya bisa dipakai sekali
    a.userChoice.then(function (r) { if (r.outcome === 'accepted') tampil(false); }, function () { });
  }

  function versiBaru() {
    if ($('#pwaBaru')) return; var d = document.createElement('div'); d.id = 'pwaBaru'; d.setAttribute('role', 'status');
    d.innerHTML = '<span>Versi baru tersedia.</span><button class="btn pri sm" data-muat>Muat ulang</button><button class="btn ghost sm" data-nanti>Nanti</button>';
    d.querySelector('[data-muat]').onclick = function () { location.reload(); }; d.querySelector('[data-nanti]').onclick = function () { d.remove(); };
    document.body.appendChild(d);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var m = $('meta[name=theme-color]'); if (m && document.documentElement.dataset.theme === 'light') m.content = '#f8f9ff';
    document.addEventListener('click', function (e) { if (e.target.closest('[data-pasang]')) { e.preventDefault(); $('#side').classList.remove('open'); $('#scrim').classList.remove('open'); pasang(); } });
    tampil(!terpasang());
    // Dibuka saat offline dengan "Ingat saya": begitu online kembali, masuk otomatis (kecuali pengguna sedang mengetik)
    window.addEventListener('online', function () { if (!$('#login').hidden && JP.Sesi.punya() && !$('#lgU').value && !$('#lgP').value) location.reload(); });
    if (!('serviceWorker' in navigator)) return;
    var adaSebelumnya = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (adaSebelumnya) versiBaru(); adaSebelumnya = true; });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) navigator.serviceWorker.getRegistration().then(function (r) { if (r) return r.update(); }).catch(function () { }); });
  });
})();
