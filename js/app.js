/* app.js — kerangka aplikasi: login, boot instan, menu, pencarian, profil, tema, bantuan. */
(function () {
  var JP = window.JP, h = JP.h, ik = JP.ik, $ = JP.$, S = JP.Sesi;
  var MENU = { dashboard: ['Dashboard', 'dashboard'], absensi: ['Input Absensi', 'absensi'], kejadian: ['Catatan Kejadian', 'kejadian'], rekap: ['Rekap & Laporan', 'rekap'], master: ['Data Master', 'master'], pengguna: ['Pengguna', 'pengguna'], pengaturan: ['Pengaturan', 'pengaturan'] };
  var BNAV = ['dashboard', 'absensi', 'kejadian', 'rekap'];
  var App = JP.App = { sedangBoot: false };

  function tema(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem('jp_tema', t); } catch (e) { } var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0b1229' : '#f8f9ff'; }
  function inisial(n) { return n.split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }

  App.tampilLogin = function (pesan) {
    $('#boot').hidden = true; $('#app').hidden = true; $('#login').hidden = false; document.title = 'Masuk · Jurnal Piket'; $('#mroot').innerHTML = '';
    var e = $('#lgErr'); e.hidden = !pesan; e.textContent = pesan || ''; $('#lgP').value = ''; setTimeout(function () { ($('#lgU').value ? $('#lgP') : $('#lgU')).focus(); }, 50);
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  };
  function bangunShell() {
    var b = S.boot, me = S.me;
    $('#sdSek').textContent = b.branding.nama; $('#lgSek').innerHTML = ik('school', 'sm') + h(b.branding.nama);
    $('#nav').innerHTML = b.menu.map(function (id) { var m = MENU[id]; return '<a href="#/' + id + '" data-id="' + id + '">' + ik(m[1]) + '<span>' + (id === 'rekap' && me.peran === 'Guru Piket' ? 'Riwayat Saya' : m[0]) + '</span></a>'; }).join('');
    var bn = BNAV.filter(function (x) { return b.menu.indexOf(x) >= 0; });
    $('#bnav').innerHTML = bn.map(function (id) { var m = MENU[id]; return '<a href="#/' + id + '" data-id="' + id + '">' + ik(m[1]) + '<span>' + (id === 'absensi' ? 'Absensi' : id === 'kejadian' ? 'Kejadian' : id === 'rekap' ? (me.peran === 'Guru Piket' ? 'Riwayat' : 'Rekap') : m[0]) + '</span></a>'; }).join('') + '<button id="bnMenu">' + ik('menu') + '<span>Menu</span></button>';
    $('#pNama').textContent = me.nama; $('#pPeran').textContent = me.peran; $('#ava').textContent = inisial(me.nama);
    $('#fabw').style.display = me.peran === 'Kepsek' ? 'none' : ''; var kl = $('#fabw').querySelector('.mini[href="#/absensi"]'); if (kl) kl.style.display = b.menu.indexOf('absensi') >= 0 ? '' : 'none';
    App.perbaruiShell();
  }
  /* Logo & nama sekolah: ditampilkan di menu samping dan halaman masuk; disimpan agar tidak berkedip saat dibuka ulang */
  App.terapkanBrand = function (b) {
    if (!b) return; if (b.sso !== undefined) { App.alamatSso = b.sso; $('#lgSso').hidden = !b.sso; } var url = b.logo ? JP.aset(b.logo, 256) : '';
    ['#sdIco', '#lgIco'].forEach(function (sel) {
      var el = $(sel); if (!el || (el.dataset.logo || '') === (b.logo || '') && (b.logo || el.dataset.siap)) return;
      el.dataset.logo = b.logo || ''; el.dataset.siap = '1';
      if (url) { el.classList.add('ada'); el.innerHTML = '<img data-fb="logo" alt="Logo ' + h(b.nama || 'sekolah') + '" src="' + h(url) + '">'; } else { el.classList.remove('ada'); el.innerHTML = ik('school', 'lg'); }
    });
    if (b.nama) { $('#lgSek').innerHTML = ik('school', 'sm') + h(b.nama); $('#sdSek').textContent = b.nama; }
    App.terapkanLatar(b);
    try { localStorage.setItem('jp_brand', JSON.stringify({ nama: b.nama || '', logo: b.logo || '', latar: b.latar || '', opasitas: b.opasitas })); } catch (e) { }
  };
  /* Foto latar halaman login: opasitas 0–100 diatur Superadmin (0 = polos). Dimuat dulu agar tidak berkedip. */
  App.terapkanLatar = function (b) {
    var el = $('#loginBg'), lg = $('#login'); if (!el || !lg) return;
    var op = b.opasitas == null ? 40 : Math.max(0, Math.min(100, +b.opasitas || 0)), id = b.latar || '';
    if (!id || op <= 0) { lg.classList.remove('ada-bg'); el.style.opacity = 0; el.dataset.id = ''; return; }
    lg.classList.add('ada-bg');
    if (el.dataset.id === id) { el.style.opacity = op / 100; return; }
    el.dataset.id = id; var url = JP.aset(id, 1600), im = new Image();
    im.onload = function () { if (el.dataset.id === id) { el.style.backgroundImage = 'url("' + url + '")'; el.style.opacity = op / 100; } };
    im.onerror = function () { if (el.dataset.id === id) { lg.classList.remove('ada-bg'); el.dataset.id = ''; } };
    im.src = url;
  };
  document.addEventListener('error', function (e) {          // gambar gagal dimuat → tampilan bawaan, bukan ikon rusak
    var t = e.target; if (!t || t.tagName !== 'IMG') return; var fb = t.getAttribute('data-fb');
    if (fb === 'logo') { var p = t.parentNode; p.classList.remove('ada'); p.dataset.logo = ''; p.innerHTML = ik('school', 'lg'); }
    else if (fb === 'hero') t.outerHTML = JP.ART || '';
    else if (fb === 'hide') t.remove();
    else if (fb === 'aset') t.replaceWith(document.createTextNode('Gambar tidak dapat dimuat.'));
  }, true);
  App.perbaruiShell = function () {
    if (!S.boot) return; var n = S.boot.badge.kejadianBaru, bel = $('#btnBel'); bel.innerHTML = ik('bell') + (n ? '<span class="dot">' + (n > 9 ? '9+' : n) + '</span>' : '');
    bel.setAttribute('aria-label', n ? n + ' kejadian baru' : 'Tidak ada kejadian baru'); bel.style.display = S.me.peran === 'Guru Piket' ? 'none' : '';
    App.terapkanBrand(S.boot.branding);
  };
  function mulaiApp() {
    $('#boot').hidden = true; $('#login').hidden = true; $('#app').hidden = false; bangunShell(); S.mulaiIdle();
    if (!location.hash || location.hash === '#') location.replace('#/dashboard');
    JP.Router.tampilkan();
    // Prefetch halaman lain saat browser senggang → perpindahan menu terasa instan
    var daftar = [['ref.siswa', {}]]; S.boot.menu.forEach(function (id) { var d = JP.Halaman[id]; if (d && d.muat && id !== 'dashboard') { try { daftar = daftar.concat(d.muat({})); } catch (e) { } } });
    JP.Data.prefetch(daftar);
  }
  function bootAwal() {
    var kode = kodeSso(); if (kode !== null) return masukSso(kode);
    App.sedangBoot = true; var ada = S.pulihkan();
    if (!ada) { App.sedangBoot = false; return App.tampilLogin(); }
    var tersimpan = S.bootTersimpan();
    if (tersimpan) { S.boot = tersimpan; S.me = tersimpan.me; JP.Data.pulihkanSesi(); App.sedangBoot = false; mulaiApp(); JP.Data.ambil('auth.boot', {}, { paksa: true }).catch(function () { }); return; }
    API_boot();
  }
  function API_boot() { S.muatBoot().then(function (b) { App.sedangBoot = false; mulaiApp(); }, function (er) { App.sedangBoot = false; if (er.code === 'AUTH_REQUIRED' || er.code === 'FORBIDDEN') return; if (er.code !== 'JARINGAN') S.hapus(); App.tampilLogin(er.message); }); }

  /* ---------- Login ---------- */
  /* Login SSO: state acak, sekali pakai, berlaku 15 menit */
  function mulaiSso() {
    var s = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    try { localStorage.setItem('jp_sso', JSON.stringify({ s: s, t: Date.now() })); } catch (e) { return App.tampilLogin('Browser ini memblokir penyimpanan, jadi SSO tidak bisa dipakai.'); }
    location.href = App.alamatSso + s;
  }
  function kodeSso() {
    var q = new URLSearchParams(location.search), kode = q.get('sso_kode'), w = null; if (!kode) return null;
    try { w = JSON.parse(localStorage.getItem('jp_sso')); localStorage.removeItem('jp_sso'); } catch (e) { }
    history.replaceState(null, '', location.pathname);
    return w && w.s === q.get('sso_state') && Date.now() - w.t < 900000 ? kode : '';
  }
  function masukSso(kode) {
    var gagal = function (er) { App.sedangBoot = false; S.hapus(); App.tampilLogin(er.message); JP.Q('pub.brand', {}).then(function (b) { App.terapkanBrand(b); }, function () { }); };
    if (!kode) return gagal(new Error('Sesi SSO tidak cocok atau kedaluwarsa. Ketuk Login dengan SSO lagi.'));
    S.hapus(); App.sedangBoot = true;
    JP.API.panggil('auth.sso', { kode: kode }).then(function (r) { S.simpan(r.token, r.me, false); API_boot(); }, gagal);
  }
  function pasangLogin() {
    $('#lgSso').onclick = mulaiSso;
    $('#lgIco').innerHTML = ik('school', 'lg'); $('#sdIco').innerHTML = ik('school', 'lg');
    try { App.terapkanBrand(JSON.parse(localStorage.getItem('jp_brand') || 'null')); } catch (e) { }
    if (!S.punya()) JP.Q('pub.brand', {}).then(function (b) { App.terapkanBrand(b); }, function () { });
    $('#lgUi').insertAdjacentHTML('afterbegin', ik('user')); $('#lgPi').insertAdjacentHTML('afterbegin', ik('lock')); $('#lgEye').innerHTML = ik('eye');
    $('#lgEye').onclick = function () { var p = $('#lgP'), t = p.type === 'password'; p.type = t ? 'text' : 'password'; this.innerHTML = ik(t ? 'eyeoff' : 'eye'); this.setAttribute('aria-label', t ? 'Sembunyikan PIN' : 'Tampilkan PIN'); };
    $('#lgP').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); });
    $('#fLogin').addEventListener('submit', function (e) {
      e.preventDefault(); var u = $('#lgU').value.trim(), p = $('#lgP').value, er = $('#lgErr'); er.hidden = true;
      if (!u || !/^\d{6}$/.test(p)) { er.textContent = !u ? 'Username wajib diisi.' : 'PIN harus 6 digit angka.'; er.hidden = false; return; }
      var b = $('#lgBtn'); b.classList.add('load'); b.disabled = true;
      S.masuk(u, p, $('#lgIngat').checked).then(function () { b.classList.remove('load'); b.disabled = false; location.hash = '#/dashboard'; mulaiApp(); }, function (x) { b.classList.remove('load'); b.disabled = false; er.textContent = x.message; er.hidden = false; $('#lgP').value = ''; $('#lgP').focus(); });
    });
    JP.API.hangatkan('app');
  }

  /* ---------- Pencarian global ---------- */
  function pasangCari() {
    var inp = $('#schIn'), box = $('#hasil'), tutup = function () { box.hidden = true; };
    inp.addEventListener('input', JP.debounce(function () {
      var q = inp.value.trim().toLowerCase(); if (q.length < 2) return tutup();
      JP.Q('ref.siswa', {}).then(function (r) {
        var sw = r.siswa.filter(function (s) { return s[1].toLowerCase().indexOf(q) >= 0 || s[0].indexOf(q) >= 0; }).slice(0, 6), kl = S.boot.kelas.filter(function (k) { return k.nama.toLowerCase().indexOf(q) >= 0; }).slice(0, 3), kn = function (id) { return (S.boot.kelas.filter(function (k) { return k.id === id; })[0] || {}).nama; };
        var o = sw.map(function (s) { return '<a href="#/rekap?nis=' + encodeURIComponent(s[0]) + '">' + ik('user') + '<span>' + h(s[1]) + '</span><small>' + h(kn(s[2])) + ' · ' + h(s[0]) + '</small></a>'; }).join('') + kl.map(function (k) { return '<a href="#/rekap?kelas=' + encodeURIComponent(k.id) + '">' + ik('users') + '<span>Kelas ' + h(k.nama) + '</span><small>' + k.jumlah + ' siswa</small></a>'; }).join('');
        if (S.boot.menu.indexOf('kejadian') >= 0) o += '<a href="#/kejadian" data-cari="' + h(inp.value) + '">' + ik('kejadian') + '<span>Cari kejadian “' + h(inp.value) + '”</span></a>';
        box.innerHTML = o; box.hidden = false;
      });
    }, 150));
    box.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a) { if (a.hasAttribute('data-cari')) { JP.HST.kejadian = JP.HST.kejadian || {}; JP.HST.kejadian.cari = a.getAttribute('data-cari'); } inp.value = ''; tutup(); } });
    document.addEventListener('click', function (e) { if (!e.target.closest('#sch')) tutup(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { tutup(); inp.blur(); } });
  }

  /* ---------- Profil, PIN, bantuan ---------- */
  function ubahPin() {
    var m = JP.UI.modal('Ganti PIN', '<div class="field"><label class="lbl" for="gL">PIN lama</label><input class="inp" id="gL" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div><div class="field"><label class="lbl" for="gB">PIN baru (6 digit)</label><input class="inp" id="gB" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div><div id="gE" class="note bad" hidden></div>', { aksi: '<button class="btn" data-tutup>Batal</button><button class="btn pri" id="gOk">Simpan PIN</button>' });
    m.q('#gOk').onclick = function (e) { var er = m.q('#gE'); er.hidden = true; JP.UI.sibuk(e.currentTarget, JP.T('auth.ganti_pin', { lama: m.q('#gL').value, baru: m.q('#gB').value }).then(function () { JP.UI.toast('PIN berhasil diganti.', 'ok'); m.tutup(); }, function (x) { er.textContent = x.message; er.hidden = false; })); };
  }
  App.bantuan = function () {
    var p = S.me.peran, t = { 'Guru Piket': ['Buka <b>Input Absensi</b>, pilih kelas, lalu ketuk <b>Sakit/Izin/Alpa</b> pada siswa yang tidak hadir. Siswa yang tidak ditandai dianggap hadir.', 'Tekan <b>Simpan Absensi</b>. Anda dapat mengoreksi di hari yang sama.', 'Catat peristiwa lewat <b>Catatan Kejadian</b> (foto opsional).', 'Anda hanya bisa menginput pada tanggal jadwal piket Anda.'], 'Kesiswaan': ['Pantau kehadiran di Dashboard dan Rekap.', 'Koreksi data lama atau buka kunci data hari sebelumnya di Input Absensi.', 'Perbarui status tindak lanjut kejadian dan kelola Data Master (impor CSV tersedia).'], 'Kepsek': ['Dashboard menampilkan ringkasan kehadiran dan kejadian terkini.', 'Unduh laporan Excel/PDF dari menu Rekap & Laporan.', 'Rekap harian juga dikirim otomatis ke email Kepala Sekolah.'], 'Superadmin': ['Kelola pengguna dan jadwal piket di menu Pengguna.', 'Atur identitas sekolah, jam rekap otomatis, dan lihat Log Aktivitas di Pengaturan.', 'Edit langsung di Google Sheets? Tekan “Segarkan cache server” di Pengaturan.'] }[p] || [];
    JP.UI.modal('Bantuan & Panduan', '<p class="muted" style="margin-bottom:10px">Panduan singkat untuk peran <b>' + h(p) + '</b>:</p><ol style="padding-left:20px;display:grid;gap:8px">' + t.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol><p class="tiny" style="margin-top:14px">Tips: di ponsel, tambahkan aplikasi ke layar utama lewat menu peramban agar terbuka seperti aplikasi.</p>', { aksi: '<button class="btn pri" data-tutup>Mengerti</button>' });
  };
  function pasangShell() {
    $('#btnMenu').innerHTML = ik('menu'); $('#btnSideHide').innerHTML = ik('panel', 'sm'); $('#fab').innerHTML = ik('plus', 'lg');
    var mq = matchMedia('(max-width:1023px)'), app = $('#app');
    var tutupLaci = function () { $('#side').classList.remove('open'); $('#scrim').classList.remove('open'); };
    function sembunyi(ya) {                                    // desktop: sembunyikan/tampilkan menu samping (pilihan diingat)
      app.classList.toggle('side-hidden', ya); var b = $('#btnMenu'); b.setAttribute('aria-expanded', String(!ya)); b.setAttribute('aria-label', ya ? 'Tampilkan menu' : 'Sembunyikan menu'); b.title = ya ? 'Tampilkan menu' : 'Sembunyikan menu';
      try { localStorage.setItem('jp_side', ya ? '1' : '0'); } catch (e) { } setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 280);
    }
    $('#btnMenu').onclick = function () { if (mq.matches) { $('#side').classList.add('open'); $('#scrim').classList.add('open'); } else sembunyi(!app.classList.contains('side-hidden')); };
    $('#btnSideHide').onclick = function () { if (mq.matches) tutupLaci(); else sembunyi(true); };
    $('#scrim').onclick = tutupLaci;
    try { if (localStorage.getItem('jp_side') === '1' && !mq.matches) sembunyi(true); else sembunyi(false); } catch (e) { }
    var fm = function () { if (mq.matches) { app.classList.remove('side-hidden'); $('#btnMenu').setAttribute('aria-label', 'Buka menu'); $('#btnMenu').removeAttribute('aria-expanded'); } else { tutupLaci(); var h0 = false; try { h0 = localStorage.getItem('jp_side') === '1'; } catch (e) { } sembunyi(h0); } };
    mq.addEventListener ? mq.addEventListener('change', fm) : mq.addListener(fm); if (mq.matches) fm();
    document.addEventListener('click', function (e) { if (e.target.closest('#bnMenu')) { $('#side').classList.add('open'); $('#scrim').classList.add('open'); } if (e.target.closest('#nav a')) tutupLaci(); });
    $('#fab').onclick = function () { $('#fabw').classList.toggle('open'); }; $('#fabw').addEventListener('click', function (e) { if (e.target.closest('.mini')) $('#fabw').classList.remove('open'); });
    $('#btnBel').onclick = function () { JP.Router.pergi('#/kejadian?status=Baru'); };
    var pop = $('#popProf');
    $('#btnProf').onclick = function (e) { e.stopPropagation(); var d = document.documentElement.dataset.theme === 'dark'; pop.innerHTML = '<div style="padding:10px 12px 8px"><b>' + h(S.me.nama) + '</b><br><span class="tiny">' + h(S.me.peran) + ' · @' + h(S.me.username) + '</span></div><button data-p="tema">' + ik(d ? 'sun' : 'moon') + (d ? 'Mode terang' : 'Mode gelap') + '</button><button data-p="pin">' + ik('key') + 'Ganti PIN</button><button data-p="bantu">' + ik('help') + 'Bantuan</button><button data-p="keluar" style="color:var(--bad)">' + ik('logout') + 'Keluar</button>'; pop.hidden = !pop.hidden; };
    pop.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; pop.hidden = true; var a = b.getAttribute('data-p'); if (a === 'tema') tema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); else if (a === 'pin') ubahPin(); else if (a === 'bantu') App.bantuan(); else JP.UI.konfirmasi('Keluar dari aplikasi?', { ya: 'Keluar' }).then(function (y) { if (y) S.keluar(); }); });
    document.addEventListener('click', function (e) { if (!e.target.closest('#popProf,#btnProf')) pop.hidden = true; });
    $('#qlBantu').addEventListener('click', function (e) { e.preventDefault(); App.bantuan(); });
    pasangCari();
  }

  document.addEventListener('DOMContentLoaded', function () {
    JP.isiIkon(); pasangLogin(); pasangShell();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () { });
    window.addEventListener('online', function () { JP.UI.toast('Kembali online.', 'ok'); }); window.addEventListener('offline', function () { JP.UI.toast('Anda sedang offline.', 'err'); });
    bootAwal();
  });
})();
