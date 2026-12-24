/* Input absensi: pilih tanggal & kelas, ketuk status siswa, simpan batch. Ganti kelas = 0 panggilan jaringan. */
(function () {
  var JP = window.JP, h = JP.h, ik = JP.ik, ST = ['Hadir', 'Sakit', 'Izin', 'Alpa'];
  function tglAwal(st) { if (!st.tgl) st.tgl = JP.hariIni(); return st.tgl; }
  function muat() { var st = JP.HST.absensi || {}; return [['ref.siswa', {}], ['absensi.hari', { tanggal: tglAwal(st) }]]; }
  JP.Router.daftar('absensi', {
    judul: 'Input Absensi', tanpaDiam: true, muat: muat,
    render: function (ctx) {
      var st = ctx.st, boot = JP.Sesi.boot; tglAwal(st); st.draft = st.draft || {}; st.cari = st.cari || ''; if (!st.kelas || !boot.kelas.some(function (k) { return k.id === st.kelas; })) st.kelas = boot.kelas[0].id;
      if (/^\d{4}-\d{2}-\d{2}$/.test(ctx.q.tgl || '') && ctx.q.tgl <= JP.hariIni()) { st.tgl = ctx.q.tgl; try { history.replaceState(null, '', '#/absensi'); } catch (e) { } ctx.q = {}; }
      if (ctx.q.kelas && boot.kelas.some(function (k) { return k.id === ctx.q.kelas; })) st.kelas = ctx.q.kelas;
      return Promise.all(muat().map(function (x) { return JP.Q(x[0], x[1]); })).then(function (r) {
        if (ctx.basi()) return;
        var S = { ref: r[0].siswa, hari: r[1] }, izin = S.hari.izin, ro = !izin.boleh;
        function daftar() { return S.ref.filter(function (s) { return s[2] === st.kelas; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'id'); }); }
        function draf() {
          var k = st.tgl + '|' + st.kelas, d = st.draft[k];
          if (!d || (!d.dirty && !d.proses)) { var map = {}; S.hari.absen.forEach(function (a) { if (a[4] === st.kelas) map[a[0]] = { s: a[1], k: a[2] || '', l: a[3] || '' }; }); d = st.draft[k] = { map: map, dirty: false }; }
          return d;
        }
        function jml(d) { var c = { Sakit: 0, Izin: 0, Alpa: 0 }; Object.keys(d.map).forEach(function (n) { c[d.map[n].s]++; }); return c; }
        function row(s, d) {
          var e = d.map[s[0]], cur = e ? e.s : 'Hadir', seg = ST.map(function (x) { return '<button type="button" class="' + (cur === x ? 'on ' + (x === 'Hadir' ? 'h' : x) : '') + '" data-set="' + x + '" aria-pressed="' + (cur === x) + '" ' + (ro ? 'disabled' : '') + '>' + x + '</button>'; }).join('');
          var det = e ? '<div class="sdet"><input class="inp" data-ket maxlength="200" placeholder="Keterangan (opsional), mis. demam sejak pagi" value="' + h(e.k) + '" ' + (ro ? 'disabled' : '') + '>' + (e.l ? '<a class="btn sm" target="_blank" rel="noopener" href="' + h(e.l) + '">' + ik('link', 'sm') + 'Lihat surat</a>' : '') + (ro ? '' : '<button type="button" class="btn sm" data-surat="kamera">' + ik('camera', 'sm') + (e.l ? 'Foto ulang surat' : 'Foto surat') + '</button><button type="button" class="btn sm" data-surat>' + ik('paperclip', 'sm') + (e.l ? 'Ganti berkas' : 'Pilih berkas surat') + '</button>') + '</div>' : '';
          return '<div class="srow ' + (e ? 's-' + cur : '') + '" data-nis="' + h(s[0]) + '"><div class="main"><div class="nm"><b>' + h(s[1]) + '</b><small>NIS: ' + h(s[0]) + ' · ' + (s[3] === 'P' ? 'P' : 'L') + '</small></div><div class="seg4" role="group" aria-label="Status ' + h(s[1]) + '">' + seg + '</div></div>' + det + '</div>';
        }
        function foot(d) {
          var n = Object.keys(d.map).length, tot = daftar().length, sudah = S.hari.diinput.indexOf(st.kelas) >= 0;
          return '<div><b>' + n + ' tidak hadir</b> dari ' + tot + ' siswa' + (d.dirty ? ' <span class="badge b-warn">' + ik('alert') + 'Belum disimpan</span>' : sudah ? ' <span class="badge b-ok">' + ik('check') + 'Tersimpan</span>' : '') + '</div><div style="display:flex;gap:10px"><button class="btn" data-reset ' + (ro ? 'disabled' : '') + '>Reset</button><button class="btn pri" data-simpan ' + (ro || !tot ? 'disabled' : '') + '>' + ik('check') + 'Simpan Absensi</button></div>';
        }
        function chips() { return boot.kelas.map(function (k) { var ok = S.hari.diinput.indexOf(k.id) >= 0; return '<button class="chip ' + (k.id === st.kelas ? 'on' : '') + '" data-kelas="' + h(k.id) + '" aria-pressed="' + (k.id === st.kelas) + '">' + h(k.nama) + (ok ? ik('check') : '') + '</button>'; }).join(''); }
        function sum(d) { var c = jml(d); return '<span class="badge b-Sakit">' + ik('heart') + 'Sakit ' + c.Sakit + '</span> <span class="badge b-Izin">' + ik('file') + 'Izin ' + c.Izin + '</span> <span class="badge b-Alpa">' + ik('x') + 'Alpa ' + c.Alpa + '</span>'; }
        function list(d) {
          var q = st.cari.toLowerCase(), l = daftar().filter(function (s) { return !q || s[1].toLowerCase().indexOf(q) >= 0 || s[0].indexOf(q) >= 0; });
          return l.length ? '<div class="cols2">' + l.map(function (s) { return row(s, d); }).join('') + '</div>' : JP.UI.kosong('users', daftar().length ? 'Siswa tidak ditemukan.' : 'Belum ada siswa di kelas ini. Tambahkan di Data Master.');
        }
        var d0 = draf(), notes = '';
        if (izin.alasan) notes = '<div class="note ' + (ro ? 'warn' : '') + '">' + ik(ro ? 'lock' : 'info') + '<div>' + h(izin.alasan) + (izin.terkunci && JP.bisa(['Superadmin', 'Kesiswaan']) ? ' <button class="btn sm" data-buka style="margin-left:8px">' + ik('unlock', 'sm') + 'Buka kunci untuk guru</button>' : '') + '</div></div>';
        ctx.el.innerHTML = '<div class="card mb" id="absTop"><div class="abs-head"><div><div class="tiny" style="letter-spacing:.06em;font-weight:700;color:var(--pri)">LANGKAH 1</div><h2 style="font-size:22px;margin:2px 0 4px">Input Absensi Kelas</h2><span class="muted">' + JP.tgl.panjang(st.tgl) + (S.hari.piket.length ? ' · Piket: ' + h(S.hari.piket.join(', ')) : '') + '</span></div><div style="display:flex;gap:8px;flex-wrap:wrap"><input class="inp" type="date" id="absTgl" value="' + st.tgl + '" max="' + JP.hariIni() + '" style="width:auto" aria-label="Tanggal"><button class="chip ' + (st.tgl === JP.hariIni() ? 'on' : '') + '" data-hari="0">Hari ini</button><button class="chip ' + (st.tgl === JP.tgl.tambah(JP.hariIni(), -1) ? 'on' : '') + '" data-hari="-1">Kemarin</button></div></div><div class="chips" id="absChips" style="margin-top:14px">' + chips() + '</div></div>' + notes +
          '<div class="tools"><input class="inp" id="absCari" type="search" placeholder="Cari nama atau NIS siswa…" value="' + h(st.cari) + '" aria-label="Cari siswa"><span id="absSum">' + sum(d0) + '</span><button class="btn sm" data-semua ' + (ro ? 'disabled' : '') + '>Semua hadir</button></div><div id="absList">' + list(d0) + '</div><div class="absfoot" id="absFoot">' + foot(d0) + '</div>';
        var E = function (s) { return JP.$(s, ctx.el); };
        function segar(d, soloRow) { E('#absSum').innerHTML = sum(d); E('#absFoot').innerHTML = foot(d); }
        ctx.on('click', '[data-kelas]', function (e, b) { st.kelas = b.getAttribute('data-kelas'); var d = draf(); E('#absChips').innerHTML = chips(); E('#absList').innerHTML = list(d); segar(d); });
        ctx.on('click', '[data-hari]', function (e, b) { st.tgl = JP.tgl.tambah(JP.hariIni(), +b.getAttribute('data-hari')); JP.Router.render('absensi', ctx.q); });
        E('#absTgl').addEventListener('change', function (e) { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value) && e.target.value <= JP.hariIni()) { st.tgl = e.target.value; JP.Router.render('absensi', ctx.q); } });
        E('#absCari').addEventListener('input', function (e) { st.cari = e.target.value; E('#absList').innerHTML = list(draf()); });
        ctx.on('click', '[data-set]', function (e, b) {
          var rw = b.closest('.srow'), nis = rw.getAttribute('data-nis'), d = draf(), v = b.getAttribute('data-set'), s = S.ref.filter(function (x) { return x[0] === nis; })[0];
          if (v === 'Hadir') delete d.map[nis]; else d.map[nis] = { s: v, k: (d.map[nis] || {}).k || '', l: (d.map[nis] || {}).l || '' };
          d.dirty = true; rw.outerHTML = row(s, d); segar(d);
          if (v !== 'Hadir') { var inp = JP.$('.srow[data-nis="' + nis + '"] [data-ket]', ctx.el); if (inp && matchMedia('(min-width:1024px)').matches) inp.focus(); }
        });
        ctx.on('input', '[data-ket]', function (e, i) { var nis = i.closest('.srow').getAttribute('data-nis'), d = draf(); if (d.map[nis]) { d.map[nis].k = i.value; d.dirty = true; E('#absFoot').innerHTML = foot(d); } });
        ctx.on('click', '[data-semua]', function () { var d = draf(); if (!Object.keys(d.map).length) return; d.map = {}; d.dirty = true; E('#absList').innerHTML = list(d); segar(d); });
        ctx.on('click', '[data-reset]', function () { var k = st.tgl + '|' + st.kelas, d = draf(); function go() { delete st.draft[k]; var n = draf(); E('#absList').innerHTML = list(n); segar(n); } if (d.dirty) JP.UI.konfirmasi('Buang perubahan yang belum disimpan pada kelas ini?', { ya: 'Buang perubahan', bahaya: true }).then(function (y) { if (y) go(); }); else go(); });
        ctx.on('click', '[data-buka]', function (e, b) { JP.UI.sibuk(b, JP.T('absensi.buka', { tanggal: st.tgl }, { sesudah: [['absensi.hari', { tanggal: st.tgl }]] }).then(function () { JP.UI.toast('Kunci data dibuka. Guru piket terjadwal dapat mengoreksi.', 'ok'); JP.Router.render('absensi', ctx.q); }, JP.UI.galat)); });
        ctx.on('click', '[data-surat]', function (e, b) {
          var nis = b.closest('.srow').getAttribute('data-nis'), kamera = b.getAttribute('data-surat') === 'kamera';
          JP.pilihBerkas(kamera ? 'image/*' : 'image/*,application/pdf', kamera, function (file) { b.classList.add('load'); b.disabled = true;
            JP.berkas.kompres(file, 1600, 1000000).then(function (x) { return JP.berkas.unggah('surat', x); }).then(function (url) { var d = draf(); if (d.map[nis]) { d.map[nis].l = url; d.dirty = true; } JP.UI.toast('Surat terunggah.', 'ok'); var s = S.ref.filter(function (z) { return z[0] === nis; })[0], rw = JP.$('.srow[data-nis="' + nis + '"]', ctx.el); if (rw) rw.outerHTML = row(s, d); segar(d); }).catch(function (er) { b.classList.remove('load'); b.disabled = false; JP.UI.galat(er); }); });
        });
        ctx.on('click', '[data-simpan]', function (e, b) {
          var d = draf(), kelas = st.kelas, tgl = st.tgl, items = Object.keys(d.map).map(function (n) { return { nis: n, status: d.map[n].s, ket: d.map[n].k || '', link: d.map[n].l || '' }; });
          d.proses = true;
          JP.UI.sibuk(b, JP.T('absensi.simpan', { tanggal: tgl, id_kelas: kelas, items: items }, { sesudah: [['absensi.hari', { tanggal: tgl }], ['dash.data', {}], JP.sdKal()].concat(JP.sdDisiplin()) }).then(function (res) {
            d.dirty = false; d.proses = false; if (S.hari.diinput.indexOf(kelas) < 0) S.hari = Object.assign({}, S.hari, { diinput: S.hari.diinput.concat([kelas]) });
            JP.UI.toast('Absensi tersimpan: ' + res.tidakHadir + ' siswa tidak hadir.', 'ok');
            if (st.kelas === kelas && st.tgl === tgl && !ctx.basi()) { E('#absChips').innerHTML = chips(); segar(d); }
          }, function (er) { d.proses = false; JP.UI.galat(er); }));
        });
      });
    }
  });
})();
