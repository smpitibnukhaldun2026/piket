(function () {
  var JP = window.JP, h = JP.h, ik = JP.ik, KAT = ['Disiplin', 'Kesehatan', 'Fasilitas', 'Lainnya'], STS = ['Baru', 'Diproses', 'Selesai'];
  function rentang(st) { var s = JP.hariIni(); return { dari: JP.tgl.tambah(s, -(st.hari || 60)), sampai: s }; }
  function muat() { var st = JP.HST.kejadian || {}; return [['kejadian.list', rentang(st)], ['ref.siswa', {}]]; }
  function segar() { if (JP.Router.cur && JP.Router.cur.id === 'kejadian') JP.Router.render('kejadian', {}, true); }
  var bisaInput = function () { return JP.bisa(['Superadmin', 'Kesiswaan', 'Guru Piket']); }, kelola = function () { return JP.bisa(['Superadmin', 'Kesiswaan']); };
  function bolehUbah(k) { return kelola() || (JP.Sesi.me.peran === 'Guru Piket' && k.oleh === JP.Sesi.me.id && k.tgl >= JP.tgl.tambah(JP.hariIni(), -(JP.Sesi.boot.setelan.kunciHari || 0))); }

  function form(ctx, ref, k, selesai) {
    var e = k || { tgl: JP.hariIni(), jam: new Date().toTimeString().slice(0, 5), kat: 'Disiplin', kelasId: '', nis: '', uraian: '', tindak: '', status: 'Baru' };
    var sisLabel = function (s) { return s[1] + ' (' + (JP.Sesi.boot.kelas.filter(function (x) { return x.id === s[2]; })[0] || {}).nama + ') — ' + s[0]; }, awal = e.nis ? ref.filter(function (s) { return s[0] === e.nis; })[0] : null;
    var foto = null;
    var m = JP.UI.modal(k ? 'Ubah Kejadian' : 'Catat Kejadian', '<form id="kjF" novalidate><div class="row"><div class="field"><label class="lbl" for="kjT">Tanggal</label><input class="inp" type="date" id="kjT" value="' + e.tgl + '" max="' + JP.hariIni() + '"></div><div class="field"><label class="lbl" for="kjJ">Jam</label><input class="inp" type="time" id="kjJ" value="' + e.jam + '"></div></div>' +
      '<div class="field"><span class="lbl">Kategori</span><div class="chips" id="kjK">' + KAT.map(function (x) { return '<button type="button" class="chip ' + (e.kat === x ? 'on' : '') + '" data-kat="' + x + '">' + x + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><div class="field"><label class="lbl" for="kjKl">Kelas (opsional)</label><select class="sel" id="kjKl">' + JP.kelasOpt(e.kelasId, '— Tidak terkait kelas —') + '</select></div><div class="field"><label class="lbl" for="kjS">Siswa terkait (opsional)</label><input class="inp" id="kjS" list="kjSL" placeholder="Ketik nama atau NIS…" value="' + h(awal ? sisLabel(awal) : '') + '" autocomplete="off"><datalist id="kjSL">' + ref.map(function (s) { return '<option value="' + h(sisLabel(s)) + '">'; }).join('') + '</datalist></div></div>' +
      '<div class="field"><label class="lbl" for="kjU">Uraian kejadian *</label><textarea class="inp" id="kjU" maxlength="1500" placeholder="Kronologi singkat kejadian">' + h(e.uraian) + '</textarea></div>' +
      '<div class="field"><label class="lbl" for="kjTl">Tindak lanjut</label><textarea class="inp" id="kjTl" maxlength="1000" placeholder="Penanganan yang sudah/akan dilakukan">' + h(e.tindak) + '</textarea></div>' +
      (kelola() ? '<div class="field"><label class="lbl" for="kjSt">Status tindak lanjut</label><select class="sel" id="kjSt">' + JP.opt(STS, e.status) + '</select></div>' : '') +
      '<div class="field"><span class="lbl">Foto bukti (opsional)</span><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button type="button" class="btn" id="kjKam">' + ik('camera') + 'Ambil Foto</button><button type="button" class="btn" id="kjFb">' + ik('image') + 'Pilih dari Galeri</button><img id="kjPv" alt="Pratinjau foto" style="display:none;height:64px;border-radius:10px"><span class="tiny" id="kjFi">' + (k && k.foto ? 'Sudah ada foto (unggah baru untuk mengganti).' : 'Foto dikompres otomatis (±1 MB).') + '</span></div></div><div id="kjErr" class="note bad" hidden></div></form>',
      { lebar: true, aksi: '<button class="btn" data-tutup>Batal</button><button class="btn pri" id="kjOk">' + ik('check') + 'Simpan</button>' });
    var q = function (s) { return m.q(s); }, kat = e.kat;
    q('#kjK').onclick = function (ev) { var b = ev.target.closest('[data-kat]'); if (!b) return; kat = b.getAttribute('data-kat'); JP.$$('#kjK .chip', m.el).forEach(function (c) { c.classList.toggle('on', c === b); }); };
    var nisPilih = e.nis || '';
    q('#kjS').addEventListener('input', function (ev) { var v = ev.target.value, s = ref.filter(function (x) { return sisLabel(x) === v; })[0]; nisPilih = s ? s[0] : ''; if (s) q('#kjKl').value = s[2]; });
    var pakaiFoto = function (file) { JP.berkas.kompres(file, 1280, 900000).then(function (x) { foto = x; q('#kjPv').src = x.preview; q('#kjPv').style.display = ''; q('#kjFi').textContent = 'Foto siap diunggah (' + Math.round(x.b64.length * 0.75 / 1024) + ' KB).'; }, JP.UI.galat); };
    q('#kjKam').onclick = function () { JP.pilihBerkas('image/*', true, pakaiFoto); };
    q('#kjFb').onclick = function () { JP.pilihBerkas('image/*', false, pakaiFoto); };
    q('#kjOk').onclick = function (ev) {
      var b = ev.currentTarget, er = q('#kjErr'); er.hidden = true;
      var p = { id: k ? k.id : undefined, tanggal: q('#kjT').value, jam: q('#kjJ').value, kategori: kat, id_kelas: q('#kjKl').value, nis: q('#kjS').value ? nisPilih : '', uraian: q('#kjU').value.trim(), tindak: q('#kjTl').value.trim(), status: q('#kjSt') ? q('#kjSt').value : undefined };
      if (!p.uraian) { er.textContent = 'Uraian kejadian wajib diisi.'; er.hidden = false; return; }
      if (q('#kjS').value && !nisPilih) { er.textContent = 'Pilih siswa dari daftar yang muncul, atau kosongkan.'; er.hidden = false; return; }
      var jalan = (foto ? JP.berkas.unggah('foto', foto) : Promise.resolve('')).then(function (url) { p.foto = url; return JP.T('kejadian.simpan', p, { sesudah: [['kejadian.list', rentang(JP.HST.kejadian || {})], ['dash.data', {}], ['auth.boot', {}], JP.sdKal()] }); }).then(function () { JP.UI.toast('Kejadian tersimpan.', 'ok'); m.tutup(); segar(); if (selesai) selesai(); }, function (x) { er.textContent = x.message; er.hidden = false; });
      JP.UI.sibuk(b, jalan);
    };
  }

  function detail(ctx, k, ref) {
    var foto = JP.berkas.thumb(k.foto, 900);
    var m = JP.UI.modal('Detail Kejadian', '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' + JP.bKat(k.kat) + JP.bTL(k.status) + '<span class="badge">' + ik('calendar') + JP.tgl.pendek(k.tgl) + ' · ' + h(k.jam) + '</span></div>' +
      '<p class="tiny">Terkait</p><p style="margin-bottom:12px"><b>' + h(k.siswa || 'Tidak ada siswa spesifik') + '</b>' + (k.kelas ? ' · Kelas ' + h(k.kelas) : '') + '</p><p class="tiny">Uraian</p><p style="white-space:pre-wrap;margin-bottom:12px">' + h(k.uraian) + '</p>' +
      (foto ? '<p class="tiny">Foto bukti</p><a href="' + h(k.foto) + '" target="_blank" rel="noopener"><img src="' + h(foto) + '" alt="Foto bukti kejadian" style="max-width:100%;max-height:300px;border-radius:12px;margin:6px 0 12px" onerror="this.parentNode.innerHTML=\'Buka foto di Drive\'"></a>' : '') +
      '<p class="tiny">Dicatat oleh</p><p style="margin-bottom:14px">' + h(k.olehNama) + ' · ' + h(k.waktu) + '</p>' +
      (kelola() ? '<hr style="border:0;border-top:1px solid var(--line);margin:8px 0 16px"><div class="field"><label class="lbl" for="dtS">Status tindak lanjut</label><select class="sel" id="dtS">' + JP.opt(STS, k.status) + '</select></div><div class="field"><label class="lbl" for="dtT">Tindak lanjut</label><textarea class="inp" id="dtT" maxlength="1000">' + h(k.tindak) + '</textarea></div>' : '<p class="tiny">Tindak lanjut</p><p style="white-space:pre-wrap">' + h(k.tindak || '—') + '</p>'),
      { lebar: true, aksi: (bolehUbah(k) ? '<button class="btn" id="dtE">' + ik('edit') + 'Ubah</button>' : '') + (kelola() ? '<button class="btn bad" id="dtH">' + ik('trash') + 'Hapus</button><button class="btn pri" id="dtOk">' + ik('check') + 'Simpan Status</button>' : '<button class="btn" data-tutup>Tutup</button>') });
    var seg = function () { return [['kejadian.list', rentang(JP.HST.kejadian || {})], ['dash.data', {}], ['auth.boot', {}], JP.sdKal()]; };
    if (m.q('#dtOk')) m.q('#dtOk').onclick = function (e) { JP.UI.sibuk(e.currentTarget, JP.T('kejadian.status', { id: k.id, status: m.q('#dtS').value, tindak: m.q('#dtT').value }, { sesudah: seg() }).then(function () { JP.UI.toast('Status diperbarui.', 'ok'); m.tutup(); segar(); }, JP.UI.galat)); };
    if (m.q('#dtH')) m.q('#dtH').onclick = function () { JP.UI.konfirmasi('Hapus catatan kejadian ini? Tindakan ini tidak dapat dibatalkan.', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) JP.T('kejadian.hapus', { id: k.id }, { sesudah: seg() }).then(function () { JP.UI.toast('Kejadian dihapus.', 'ok'); m.tutup(); segar(); }, JP.UI.galat); }); };
    if (m.q('#dtE')) m.q('#dtE').onclick = function () { m.tutup(); form(ctx, ref, k); };
  }

  JP.Router.daftar('kejadian', {
    judul: 'Catatan Kejadian', muat: muat,
    render: function (ctx) {
      var st = ctx.st; st.hari = st.hari || 60; st.kat = st.kat || ''; st.stat = ctx.q.status !== undefined ? ctx.q.status : (st.stat || ''); st.cari = st.cari || '';
      return Promise.all(muat().map(function (x) { return JP.Q(x[0], x[1]); })).then(function (r) {
        if (ctx.basi()) return; var rows = r[0].rows, ref = r[1].siswa;
        function saring() { var q = st.cari.toLowerCase(); return rows.filter(function (k) { return (!st.kat || k.kat === st.kat) && (!st.stat || k.status === st.stat) && (!q || (k.uraian + ' ' + k.siswa + ' ' + k.kelas + ' ' + k.tindak).toLowerCase().indexOf(q) >= 0); }); }
        function kartu(l) { return l.length ? l.map(function (k) { return '<button class="card hov" data-id="' + h(k.id) + '" style="display:block;width:100%;text-align:left;margin-bottom:12px;padding:16px"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">' + JP.bKat(k.kat) + JP.bTL(k.status) + '<span class="tiny" style="margin-left:auto">' + JP.tgl.pendek(k.tgl) + ' · ' + h(k.jam) + '</span></div><b style="display:block;margin-bottom:4px">' + h(k.uraian.length > 140 ? k.uraian.slice(0, 140) + '…' : k.uraian) + '</b><span class="muted tiny">' + h(k.siswa || 'Umum') + (k.kelas ? ' · Kelas ' + h(k.kelas) : '') + ' · oleh ' + h(k.olehNama) + (k.foto ? ' · ' : '') + (k.foto ? ik('camera', 'sm') : '') + '</span></button>'; }).join('') : '<div class="card">' + JP.UI.kosong('kejadian', 'Tidak ada kejadian pada filter ini.') + '</div>'; }
        ctx.el.innerHTML = '<div class="card-top"><div><h2 style="font-size:22px">Catatan Kejadian</h2><span class="muted">' + rows.length + ' catatan dalam ' + st.hari + ' hari terakhir' + (JP.Sesi.me.peran === 'Guru Piket' ? ' (milik Anda)' : '') + '</span></div>' + (bisaInput() ? '<button class="btn pri" id="kjBaru">' + ik('plus') + 'Catat Kejadian</button>' : '') + '</div>' +
          '<div class="tools"><input class="inp" id="kjCari" type="search" placeholder="Cari uraian, siswa, kelas…" value="' + h(st.cari) + '" aria-label="Cari kejadian"><select class="sel" id="kjFk" aria-label="Kategori">' + JP.opt(KAT, st.kat, 'Semua kategori') + '</select><select class="sel" id="kjFs" aria-label="Status">' + JP.opt(STS, st.stat, 'Semua status') + '</select><select class="sel" id="kjFh" aria-label="Rentang">' + JP.opt([[30, '30 hari'], [60, '60 hari'], [90, '90 hari'], [365, '1 tahun']], st.hari) + '</select></div><div id="kjList">' + kartu(saring()) + '</div>';
        var E = function (s) { return JP.$(s, ctx.el); }, upd = function () { E('#kjList').innerHTML = kartu(saring()); };
        E('#kjCari').addEventListener('input', function (e) { st.cari = e.target.value; upd(); }); E('#kjFk').onchange = function (e) { st.kat = e.target.value; upd(); }; E('#kjFs').onchange = function (e) { st.stat = e.target.value; upd(); };
        E('#kjFh').onchange = function (e) { st.hari = +e.target.value; JP.Router.render('kejadian', {}); };
        if (E('#kjBaru')) E('#kjBaru').onclick = function () { form(ctx, ref); };
        ctx.on('click', '[data-id]', function (e, b) { var k = rows.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]; if (k) detail(ctx, k, ref); });
        if (ctx.q.baru && bisaInput()) { history.replaceState(null, '', '#/kejadian'); ctx.nanti(function () { form(ctx, ref); }); }
        if (ctx.q.id) { var k0 = rows.filter(function (x) { return x.id === ctx.q.id; })[0]; history.replaceState(null, '', '#/kejadian'); if (k0) ctx.nanti(function () { detail(ctx, k0, ref); }); }
      });
    }
  });
  JP.formKejadian = function () { return Promise.all(muat().map(function (x) { return JP.Q(x[0], x[1]); })).then(function (r) { form(null, r[1].siswa); }); };
})();
