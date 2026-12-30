/* core.js — klien API, lapisan data (SWR + batch + dedupe + prefetch), sesi, router instan, UI dasar. */
(function () {
  var JP = window.JP = window.JP || {};
  var CFG = window.APP_CONFIG || {};
  var $ = JP.$ = function (s, r) { return (r || document).querySelector(s); };
  JP.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  JP.h = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  JP.debounce = debounce;
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  JP.hashData = hashData;

  /* ---------- Tanggal ---------- */
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  JP.HARI = HARI; JP.BLN = BLN;
  function dt(t) { return new Date(t + 'T00:00:00Z'); }
  JP.tgl = {
    panjang: function (t) { var d = dt(t); return HARI[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + BLN[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); },
    pendek: function (t) { if (!t) return ''; var d = dt(t); return d.getUTCDate() + ' ' + BLN[d.getUTCMonth()].slice(0, 3) + ' ' + d.getUTCFullYear(); },
    tambah: function (t, n) { var d = dt(t); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    hariKe: function (t) { return dt(t).getUTCDay(); },
    awalBulan: function (t) { return t.slice(0, 8) + '01'; },
    akhirBulan: function (t) { var d = dt(t.slice(0, 8) + '01'); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return d.toISOString().slice(0, 10); },
    pendekHari: function (t) { var d = dt(t); return d.getUTCDate() + ' ' + BLN[d.getUTCMonth()].slice(0, 3); },
    jam: function (w, hari) { if (!w) return ''; var t = w.slice(0, 10); return t === hari ? w.slice(11, 16) : (t === JP.tgl.tambah(hari, -1) ? 'Kemarin ' : JP.tgl.pendekHari(t) + ' ') + w.slice(11, 16); }
  };
  JP.hariIni = function () { return (JP.Sesi.boot && JP.Sesi.boot.hariIni) || new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); };

  /* ---------- Bilah progres ---------- */
  var Muat = JP.Muat = { n: 0, mulai: function () { if (this.n++ === 0) { var b = $('#bar'); b.style.opacity = 1; b.style.width = '35%'; setTimeout(function () { if (Muat.n > 0) b.style.width = '75%'; }, 400); } }, selesai: function () { if (--this.n <= 0) { this.n = 0; var b = $('#bar'); b.style.width = '100%'; setTimeout(function () { if (Muat.n === 0) { b.style.opacity = 0; b.style.width = '0'; } }, 250); } } };

  /* ---------- Klien API ---------- */
  var BACA = {};
  JP.aksiBaca = function (d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); };
  JP.aksiBaca('kelas.disiplin kal.bulan pub.brand auth.boot dash.data ref.siswa absensi.hari kejadian.list rekap.data master.data master.status user.list jadwal.list set.get log.list sys.bersihkan');
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype); JP.ApiError = ApiError;
  var API = JP.API = {
    token: '', putus: false, lastMs: 0, versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, tok0 = this.token, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; JP.Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms; if (res.v) self.versiServer = res.v;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login' && self.token === tok0) JP.Sesi.berakhir(er.message);   // abaikan respons usang dari token lama (mis. setelah login ulang)
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && !o.bukanTulis) JP.Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000), bolehUlang = BACA[req.action] || req.action === 'batch';
      if (!CFG.GAS_URL || /ISI_DENGAN/.test(CFG.GAS_URL)) { clearTimeout(batas); return Promise.reject(new ApiError('KONFIG', 'Alamat server (GAS_URL) belum diisi di js/config.js.')); }
      return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function (l) { try { var k = 'warm_' + l, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000 || !CFG.GAS_URL || /ISI_DENGAN/.test(CFG.GAS_URL)) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
  };

  /* ---------- Lapisan data ---------- */
  var Data = JP.Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl; this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch; if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k]; if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
        if (a === 'auth.boot' && JP.Sesi.me && d) { JP.Sesi.terapkanBoot(d); if (JP.App.perbaruiShell) JP.App.perbaruiShell(); }
        if (latar && lama && lama.h !== h && self.dipakai[k]) JP.Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) { var self = this; return new Promise(function (ok, gagal) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); } self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam }); }); },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          var tokBatch = API.token;
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; JP.Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data); else { if (r.error && r.error.code === 'AUTH_REQUIRED' && API.token === tokBatch) JP.Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) { self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; if (q[0] === 'auth.boot' && JP.Sesi.me) { JP.Sesi.terapkanBoot(r.data); if (JP.App.perbaruiShell) JP.App.perbaruiShell(); } } });
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + JP.Sesi.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + JP.Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + JP.Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  JP.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  JP.T = function (a, p, o) { return API.panggil(a, p, o); };

  /* ---------- Sesi ---------- */
  var Sesi = JP.Sesi = {
    uid: '', me: null, boot: null, idleTerakhir: Date.now(), idleTimer: null,
    simpanToken: function (t) { try { sessionStorage.setItem('jp_tok', t); if (localStorage.getItem('jp_tok')) localStorage.setItem('jp_tok', t); } catch (e) { } },
    simpan: function (token, me, ingat) { this.me = me; this.uid = me.id; API.token = token; try { sessionStorage.setItem('jp_tok', token); sessionStorage.setItem('jp_uid', me.id); if (ingat) { localStorage.setItem('jp_tok', token); localStorage.setItem('jp_uid', me.id); } } catch (e) { } },
    punya: function () { try { return sessionStorage.getItem('jp_tok') || localStorage.getItem('jp_tok') || ''; } catch (e) { return ''; } },
    pulihkan: function () { var t = this.punya(); if (!t) return false; API.token = t; try { this.uid = sessionStorage.getItem('jp_uid') || localStorage.getItem('jp_uid') || ''; sessionStorage.setItem('jp_tok', t); sessionStorage.setItem('jp_uid', this.uid); } catch (e) { } return true; },
    terapkanBoot: function (b) { this.boot = b; this.me = b.me; this.uid = b.me.id; try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
    bootTersimpan: function () { try { var s = sessionStorage.getItem('boot_' + this.uid); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
    muatBoot: function () { return API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
    masuk: function (u, pin, ingat) {
      Data.hapusSemua();
      var muat = (JP.Halaman.dashboard.muat || function () { return []; })({});
      return JP.T('auth.login', { username: u, pin: pin }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me, ingat);
        var boot = res.sesudah && res.sesudah[0];
        if (!boot || !boot.ok) return Sesi.muatBoot();
        Sesi.terapkanBoot(boot.data); return boot.data;
      });
    },
    hapus: function () { try { sessionStorage.removeItem('boot_' + this.uid); sessionStorage.removeItem('jp_tok'); sessionStorage.removeItem('jp_uid'); localStorage.removeItem('jp_tok'); localStorage.removeItem('jp_uid'); } catch (e) { } Data.hapusSemua(); API.token = ''; this.me = null; this.boot = null; JP.HST = {}; },
    berakhir: function (pesan) { if (!this.me && !JP.App.sedangBoot) return; this.hapus(); JP.App.tampilLogin(pesan || 'Sesi berakhir. Silakan masuk kembali.'); },
    keluar: function () { this.hapus(); JP.App.tampilLogin(); },
    mulaiIdle: function () {
      var self = this, tandai = function () { self.idleTerakhir = Date.now(); };
      ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (e) { window.addEventListener(e, tandai, { passive: true }); });
      clearInterval(this.idleTimer);
      this.idleTimer = setInterval(function () { var m = (self.boot && self.boot.setelan.idle) || 30; if (self.me && Date.now() - self.idleTerakhir > m * 60000) self.berakhir('Anda keluar otomatis karena tidak ada aktivitas.'); }, 20000);
      document.addEventListener('visibilitychange', function () { var m = (self.boot && self.boot.setelan.idle) || 30; if (!document.hidden && self.me && Date.now() - self.idleTerakhir > m * 60000) self.berakhir('Anda keluar otomatis karena tidak ada aktivitas.'); });
    }
  };

  /* ---------- UI: toast, modal, konfirmasi ---------- */
  var UI = JP.UI = {
    toast: function (msg, tipe) {
      var t = document.createElement('div'); t.className = 'toast ' + (tipe || ''); t.setAttribute('role', tipe === 'err' ? 'alert' : 'status');
      t.innerHTML = JP.ik(tipe === 'err' ? 'alert' : tipe === 'ok' ? 'check' : 'info') + '<span>' + JP.h(msg) + '</span>'; $('#tw').appendChild(t);
      setTimeout(function () { t.style.opacity = 0; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, tipe === 'err' ? 5200 : 2800);
    },
    galat: function (er) { UI.toast(er && er.message ? er.message : 'Terjadi kesalahan.', 'err'); },
    modal: function (judul, isi, o) {
      o = o || {}; var ov = document.createElement('div'); ov.className = 'ov';
      ov.innerHTML = '<div class="md ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + JP.h(judul) + '"><div class="md-h"><h3>' + JP.h(judul) + '</h3><button class="icbtn" data-tutup aria-label="Tutup">' + JP.ik('x') + '</button></div><div class="md-b">' + isi + '</div>' + (o.aksi ? '<div class="md-f">' + o.aksi + '</div>' : '') + '</div>';
      $('#mroot').appendChild(ov);
      var m = { el: ov, q: function (s) { return $(s, ov); }, tutup: function () { document.removeEventListener('keydown', esc); ov.remove(); if (o.saatTutup) o.saatTutup(); } };
      function esc(e) { if (e.key === 'Escape') m.tutup(); } document.addEventListener('keydown', esc);
      ov.addEventListener('mousedown', function (e) { if (e.target === ov && !o.kunci) m.tutup(); });
      ov.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) m.tutup(); });
      var f = ov.querySelector('input:not([type=hidden]),select,textarea'); if (f && !o.tanpaFokus && matchMedia('(min-width:1024px)').matches) setTimeout(function () { f.focus(); }, 30);
      return m;
    },
    konfirmasi: function (pesan, o) {
      o = o || {};
      return new Promise(function (ok) {
        var done = false, m = UI.modal(o.judul || 'Konfirmasi', '<p>' + JP.h(pesan) + '</p>', { aksi: '<button class="btn" data-n>Batal</button><button class="btn ' + (o.bahaya ? 'bad' : 'pri') + '" data-y>' + JP.h(o.ya || 'Ya, lanjutkan') + '</button>', saatTutup: function () { if (!done) ok(false); } });
        m.q('[data-n]').onclick = function () { done = true; m.tutup(); ok(false); }; m.q('[data-y]').onclick = function () { done = true; m.tutup(); ok(true); };
      });
    },
    sibuk: function (btn, pr) { btn.classList.add('load'); btn.disabled = true; var f = function () { btn.classList.remove('load'); btn.disabled = false; }; pr.then(f, f); return pr; },
    hitungNaik: function (el, target, dur, desimal) {
      if (matchMedia('(prefers-reduced-motion:reduce)').matches || !isFinite(target)) { el.textContent = desimal ? target.toFixed(1) : target; return; }
      var t0 = performance.now(); (function f(t) { var p = Math.min(1, (t - t0) / (dur || 700)), v = target * (1 - Math.pow(1 - p, 3)); el.textContent = desimal ? v.toFixed(1) : Math.round(v); if (p < 1) requestAnimationFrame(f); })(t0);
    },
    skeleton: function () { return '<div class="g g4 mb">' + [1, 2, 3, 4].map(function () { return '<div class="sk" style="height:130px"></div>'; }).join('') + '</div><div class="g g3">' + [1, 2, 3].map(function () { return '<div class="sk" style="height:300px"></div>'; }).join('') + '</div>'; },
    kosong: function (ikon, teks) { return '<div class="empty">' + JP.ik(ikon || 'info') + '<div>' + JP.h(teks) + '</div></div>'; },
    salin: function (teks) { return (navigator.clipboard ? navigator.clipboard.writeText(teks) : Promise.reject()).then(function () { UI.toast('Disalin', 'ok'); }, function () { UI.toast('Tidak bisa menyalin otomatis. Salin manual.', 'err'); }); }
  };

  /* ---------- Router instan ---------- */
  JP.Halaman = {}; JP.HST = {};
  var Router = JP.Router = {
    seq: 0, cur: null, bersihFn: [], timerSkel: null,
    daftar: function (id, d) { JP.Halaman[id] = d; },
    parse: function () { var h = location.hash.replace(/^#\/?/, ''), p = h.split('?'), q = {}; (p[1] || '').split('&').forEach(function (x) { if (x) { var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } }); return { id: p[0] || 'dashboard', q: q }; },
    tampilkan: function (diam) {
      if (!JP.Sesi.me) return;
      var r = this.parse(), menu = JP.Sesi.boot.menu;
      if (menu.indexOf(r.id) < 0 || !JP.Halaman[r.id]) { location.replace('#/dashboard'); return; }
      this.render(r.id, r.q, diam);
    },
    render: function (id, q, diam) {
      var seq = ++this.seq, d = JP.Halaman[id], isi = $('#isi'), self = this;
      JP.HST[id] = JP.HST[id] || {}; var cs = this.cur, scroll = window.scrollY;
      this.bersihFn.forEach(function (f) { try { f(); } catch (e) { } }); this.bersihFn = [];
      var ctx = { id: id, q: q, seq: seq, st: JP.HST[id], el: document.createElement('div'), nanti: function (fn) { (ctx._n = ctx._n || []).push(fn); }, bersih: function (fn) { self.bersihFn.push(fn); }, basi: function () { return seq !== Router.seq; },
        on: function (ev, sel, fn) { ctx.el.addEventListener(ev, function (e) { var t = e.target.closest ? e.target.closest(sel) : null; if (t && ctx.el.contains(t)) fn(e, t); }); },
        ulang: function () { Router.render(id, q, true); } };
      ctx.el.className = 'hal' + (diam ? ' diam' : '');
      if (!diam) { document.title = d.judul + ' · Jurnal Piket'; $('#judul').textContent = d.judul; this.tandaiMenu(id); }
      else if (cs && cs.el) cs.el.classList.add('lama');
      clearTimeout(this.timerSkel);
      if (!diam) this.timerSkel = setTimeout(function () { if (!ctx.basi() && !ctx.terpasang) isi.innerHTML = '<div class="hal">' + (d.kerangka ? d.kerangka() : UI.skeleton()) + '</div>'; }, 90);
      var fin = function (er) {
        clearTimeout(self.timerSkel); if (ctx.basi()) return;
        if (er) { ctx.el.innerHTML = '<div class="card">' + UI.kosong('alert', er.message || 'Gagal memuat halaman.') + '<div class="center"><button class="btn pri" data-ulang>Coba lagi</button></div></div>'; ctx.el.querySelector('[data-ulang]').onclick = function () { Router.render(id, q); }; }
        ctx.terpasang = true; isi.innerHTML = ''; isi.appendChild(ctx.el); self.cur = ctx;
        if (diam) window.scrollTo(0, scroll); else window.scrollTo(0, 0);
        (ctx._n || []).forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      };
      Promise.resolve().then(function () { return d.render(ctx); }).then(function () { fin(); }, function (er) { if (er && er.code === 'AUTH_REQUIRED') return; console.error(er); fin(er); });
    },
    segarkanDiam: debounce(function () { var c = Router.cur; if (!c || !JP.Sesi.me) return; var d = JP.Halaman[c.id]; if (d && d.tanpaDiam) return; Router.render(c.id, c.q, true); }, 120),
    tandaiMenu: function (id) { JP.$$('#nav a,#bnav a').forEach(function (a) { var on = a.getAttribute('data-id') === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); $('#side').classList.remove('open'); $('#scrim').classList.remove('open'); },
    pergi: function (h) { if (location.hash === h) Router.tampilkan(); else location.hash = h; }
  };
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
})();
