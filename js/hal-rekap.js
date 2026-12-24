(function () {
  var JP = window.JP, h = JP.h, ik = JP.ik, KAT = ['Disiplin', 'Kesehatan', 'Fasilitas', 'Lainnya'];
  var kelola = function () { return JP.bisa(['Superadmin', 'Kesiswaan']); }, gp = function () { return JP.Sesi.me.peran === 'Guru Piket'; };
  function awal(st) { if (!st.dari) { st.dari = JP.tgl.awalBulan(JP.hariIni()); st.sampai = JP.hariIni(); } st.status = st.status || ''; st.kat = st.kat || ''; st.kelas = st.kelas || ''; st.nis = st.nis || ''; st.tab = st.tab || 'abs'; }
  function payload(st) { var p = { dari: st.dari, sampai: st.sampai }; if (st.kelas) p.id_kelas = st.kelas; if (st.nis) p.nis = st.nis; if (st.status) p.status = st.status; if (st.kat) p.kategori = st.kat; return p; }
  function muat() { var st = JP.HST.rekap || {}; awal(st); JP.HST.rekap = st; return [['rekap.data', payload(st)], ['ref.siswa', {}]].concat(gp() ? [] : [['kelas.disiplin', { dari: st.dari, sampai: st.sampai }]]); }
  JP.Router.daftar('rekap', {
    judul: 'Rekap & Laporan', muat: muat,
    render: function (ctx) {
      var st = ctx.st; awal(st); if (ctx.q.nis) { st.nis = ctx.q.nis; st.kelas = ''; } if (ctx.q.kelas) st.kelas = ctx.q.kelas; if (/^\d{4}-\d{2}-\d{2}$/.test(ctx.q.tgl || '')) { st.dari = st.sampai = ctx.q.tgl; st.kelas = ''; st.nis = ''; st.status = ''; st.kat = ''; ctx.q.pakai = 1; }
      if (['abs', 'siswa', 'kej', 'disiplin', 'stat'].indexOf(ctx.q.tab) >= 0) { st.tab = ctx.q.tab; ctx.q.pakai = 1; }
      if (ctx.q.nis || ctx.q.kelas || ctx.q.pakai) { try { history.replaceState(null, '', '#/rekap'); } catch (e) { } ctx.q = {}; }
      return Promise.all(muat().map(function (x) { return JP.Q(x[0], x[1]); })).then(function (r) {
        if (ctx.basi()) return; var d = r[0], ref = r[1].siswa, dis = r[2], R = d.ringkas, judulHal = gp() ? 'Riwayat Saya' : 'Rekap & Laporan';
        var sisLab = function (s) { return s[1] + ' — ' + s[0]; }, sisCur = ref.filter(function (s) { return s[0] === st.nis; })[0];
        var tAbs = new JP.Tabel({ ukuran: 15, cariTeks: 'Cari nama, kelas, keterangan…', kosong: 'Tidak ada ketidakhadiran pada filter ini.', rows: d.rows, sort: 0, dir: -1, kolom: [
          { k: 'tgl', j: 'Tanggal', fmt: function (r) { return JP.tgl.pendek(r.tgl); } }, { k: 'kelas', j: 'Kelas' }, { k: 'nis', j: 'NIS' }, { k: 'nama', j: 'Nama' }, { k: 'status', j: 'Status', fmt: function (r) { return JP.bStatus(r.status); } }, { k: 'ket', j: 'Keterangan' },
          { k: 'link', j: 'Surat', urut: false, fmt: function (r) { return r.link ? '<a href="' + h(r.link) + '" target="_blank" rel="noopener">' + ik('link', 'sm') + ' Lihat</a>' : '<span class="tiny">—</span>'; } }, { k: 'oleh', j: 'Dicatat oleh' }
        ].concat(kelola() ? [{ j: 'Aksi', urut: false, fmt: function (r) { return '<button class="btn sm bad" data-del="' + h(r.id) + '" aria-label="Hapus data">' + ik('trash', 'sm') + '</button>'; } }] : []) });
        var tSis = new JP.Tabel({ ukuran: 15, cariTeks: 'Cari nama siswa…', kosong: 'Tidak ada data.', rows: d.siswa, sort: 5, dir: -1, kolom: [{ k: 'nama', j: 'Nama' }, { k: 'kelas', j: 'Kelas' }, { k: 'Sakit', j: 'Sakit' }, { k: 'Izin', j: 'Izin' }, { k: 'Alpa', j: 'Alpa' }, { k: 'total', j: 'Total' }, { j: 'Penanda', v: function (r) { return r.sering ? 'sering' : ''; }, fmt: function (r) { return r.sering ? JP.badge('bad', 'Sering tidak hadir', 'alert') : '<span class="tiny">Normal</span>'; } }] });
        var tKej = new JP.Tabel({ ukuran: 10, cariTeks: 'Cari uraian, siswa…', kosong: 'Tidak ada kejadian pada filter ini.', rows: d.kejadian, sort: 0, dir: -1, kolom: [{ k: 'tgl', j: 'Tanggal', fmt: function (r) { return JP.tgl.pendek(r.tgl) + ' ' + h(r.jam); } }, { k: 'kat', j: 'Kategori', fmt: function (r) { return JP.bKat(r.kat); } }, { k: 'kelas', j: 'Kelas' }, { k: 'siswa', j: 'Siswa' }, { k: 'uraian', j: 'Uraian', fmt: function (r) { return h(r.uraian.length > 90 ? r.uraian.slice(0, 90) + '…' : r.uraian); } }, { k: 'status', j: 'Tindak lanjut', fmt: function (r) { return JP.bTL(r.status); } }] });
        var tabs = [['abs', 'Ketidakhadiran (' + d.rows.length + ')']].concat(gp() ? [] : [['siswa', 'Per Siswa (' + d.siswa.length + ')'], ['disiplin', 'Kelas Terdisiplin']]).concat([['kej', 'Kejadian (' + d.kejadian.length + ')'], ['stat', 'Statistik']]);
        if (!tabs.some(function (t) { return t[0] === st.tab; })) st.tab = 'abs';
        function stat() {
          var pk = R.perKelas.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id', { numeric: true }); }).map(function (k) { return { l: k.nama, v: k.Sakit + k.Izin + k.Alpa }; }), ph = R.perHari.map(function (x) { return { l: JP.tgl.pendekHari(x.t), v: x.Sakit + x.Izin + x.Alpa }; });
          return '<div class="g" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="card"><h2 class="card-top">Komposisi Status</h2><div class="donutw">' + JP.Chart.donut([{ l: 'Sakit', v: R.sakit, c: 'var(--sakit)' }, { l: 'Izin', v: R.izin, c: 'var(--izin)' }, { l: 'Alpa', v: R.alpa, c: 'var(--alpa)' }]) + '<div class="dcen"><b>' + R.total + '</b><span>Kasus</span></div></div>' + [['Sakit', R.sakit, 'var(--sakit)'], ['Izin', R.izin, 'var(--izin)'], ['Alpa', R.alpa, 'var(--alpa)']].map(function (x) { return '<div class="leg"><span><i style="background:' + x[2] + '"></i>' + x[0] + '</span><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
            '<div class="card" style="grid-column:span 2;min-width:0"><h2 class="card-top">Per Kelas</h2><div class="cscroll">' + (pk.length ? JP.Chart.bars(pk) : JP.UI.kosong('rekap', 'Tidak ada data.')) + '</div></div></div><div class="card" style="margin-top:18px"><h2 class="card-top">Per Hari</h2>' + (ph.length ? JP.Chart.area(ph, { w: 1000, h: 230 }) : JP.UI.kosong('rekap', 'Tidak ada data.')) + '</div>';
        }
        var rkDis = dis ? dis.rows.filter(function (x) { return x.rank; }) : [];
        var tDis = new JP.Tabel({ ukuran: 12, cari: false, rows: dis ? dis.rows : [], sort: 0, dir: 1, kosong: 'Belum ada data.', kolom: [
          { j: 'Peringkat', v: function (r) { return r.rank || 999; }, fmt: function (r) { return r.rank ? '<b>' + (r.rank === 1 ? JP.ik('trophy', 'sm') + ' ' : '') + '#' + r.rank + '</b>' : '<span class="tiny">—</span>'; } },
          { k: 'nama', j: 'Kelas' }, { k: 'wali', j: 'Wali kelas', fmt: function (r) { return h(r.wali || '—'); } }, { k: 'jumlah', j: 'Siswa' }, { k: 'hari', j: 'Hari input' }, { k: 's', j: 'Sakit' }, { k: 'i', j: 'Izin' }, { k: 'a', j: 'Alpa' },
          { j: 'Kehadiran', v: function (r) { return r.pct == null ? -1 : r.pct; }, fmt: function (r) { return r.pct == null ? '<span class="tiny">Belum ada data</span>' : '<div style="min-width:120px"><b>' + JP.pct(r.pct) + '</b><div class="pbar"><i style="width:' + Math.max(2, r.pct) + '%"></i></div></div>'; } },
          { j: 'Keterangan', urut: false, fmt: function (r) { return r.rank === 1 ? JP.badge('ok', 'Terdisiplin', 'trophy') : (rkDis.length >= 4 && r === rkDis[rkDis.length - 1] ? JP.badge('bad', 'Perlu perhatian', 'alert') : ''); } }] });
        function disiplin() {
          if (!dis) return JP.UI.kosong('trophy', 'Peringkat hanya tersedia untuk Kepala Sekolah, Kesiswaan, dan Superadmin.');
          var cat = '<div class="note">' + ik('info') + '<div>Periode <b>' + JP.tgl.pendek(dis.dari) + ' – ' + JP.tgl.pendek(dis.sampai) + '</b> (mengikuti rentang tanggal di atas; filter kelas/siswa/status tidak berlaku). <b>Kehadiran = 1 − ketidakhadiran ÷ (jumlah siswa × hari absensi diinput)</b>. Jika seri, kelas dengan Alpa lebih sedikit lebih tinggi.</div></div>';
          if (!rkDis.length) return cat + JP.UI.kosong('trophy', 'Belum ada absensi yang diinput pada rentang tanggal ini.');
          var pods = rkDis.slice(0, 3).map(function (x, i) { return '<div class="pod p' + (i + 1) + '"><div class="tr">' + JP.ik('trophy') + '</div><div class="rn">PERINGKAT ' + x.rank + '</div><div class="kn">Kelas ' + h(x.nama) + '</div><div class="pc">' + JP.pct(x.pct) + '</div><small>Wali: ' + h(x.wali || '—') + '</small><small>' + x.hari + ' hari input · ' + x.total + ' tidak hadir (Alpa ' + x.a + ')</small></div>'; }).join('');
          return cat + '<div class="podium">' + pods + '</div>' + tDis.html();
        }
        function badan() { return st.tab === 'abs' ? tAbs.html() : st.tab === 'disiplin' ? disiplin() : st.tab === 'siswa' ? '<div class="note">' + ik('info') + '<div>Penanda <b>Sering tidak hadir</b> muncul jika total ≥ ' + d.ambang + ' kasus pada periode ini (diatur di Pengaturan).</div></div>' + tSis.html() : st.tab === 'kej' ? tKej.html() : stat(); }
        var pre = [['Hari ini', 0], ['7 hari', 6], ['Bulan ini', -1], ['Bulan lalu', -2]];
        ctx.el.innerHTML = '<div class="card-top"><div><h2 style="font-size:22px">' + judulHal + '</h2><span class="muted">' + JP.tgl.pendek(d.dari) + ' – ' + JP.tgl.pendek(d.sampai) + '</span></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="rkXls">' + ik('download') + 'Excel</button><button class="btn" id="rkPdf">' + ik('printer') + 'PDF</button></div></div>' +
          '<div class="card mb"><div class="chips">' + pre.map(function (p) { return '<button class="chip" data-pre="' + p[1] + '">' + p[0] + '</button>'; }).join('') + '</div><div class="row"><div class="field"><label class="lbl" for="rkD">Dari</label><input class="inp" type="date" id="rkD" value="' + st.dari + '"></div><div class="field"><label class="lbl" for="rkS">Sampai</label><input class="inp" type="date" id="rkS" value="' + st.sampai + '"></div><div class="field"><label class="lbl" for="rkK">Kelas</label><select class="sel" id="rkK">' + JP.kelasOpt(st.kelas, 'Semua kelas') + '</select></div>' +
          (gp() ? '' : '<div class="field"><label class="lbl" for="rkN">Siswa</label><input class="inp" id="rkN" list="rkNL" placeholder="Semua siswa" autocomplete="off" value="' + h(sisCur ? sisLab(sisCur) : '') + '"><datalist id="rkNL">' + ref.map(function (s) { return '<option value="' + h(sisLab(s)) + '">'; }).join('') + '</datalist></div>') +
          '<div class="field"><label class="lbl" for="rkSt">Status</label><select class="sel" id="rkSt">' + JP.opt(['Sakit', 'Izin', 'Alpa'], st.status, 'Semua status') + '</select></div><div class="field"><label class="lbl" for="rkKt">Kategori kejadian</label><select class="sel" id="rkKt">' + JP.opt(KAT, st.kat, 'Semua kategori') + '</select></div></div><button class="btn pri" id="rkOk">' + ik('filter', 'sm') + 'Terapkan Filter</button> <button class="btn ghost" id="rkRs">Atur ulang</button></div>' +
          '<div class="g g4 mb">' + [['Total Kasus', R.total, 'var(--pri)'], ['Sakit', R.sakit, 'var(--sakit)'], ['Izin', R.izin, 'var(--izin)'], ['Alpa', R.alpa, 'var(--alpa)']].map(function (x) { return '<div class="card" style="padding:14px 18px"><div class="tiny">' + x[0] + '</div><div style="font-size:28px;font-weight:800;color:' + x[2] + '">' + x[1] + '</div></div>'; }).join('') + '</div>' +
          '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button role="tab" data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '" aria-selected="' + (st.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div><div id="rkBody">' + badan() + '</div>';
        [tAbs, tSis, tKej, tDis].forEach(function (t) { t.ikat(ctx.el); });
        var E = function (s) { return JP.$(s, ctx.el); };
        ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); JP.$$('[data-tab]', ctx.el).forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); E('#rkBody').innerHTML = badan(); });
        function terapkan() {
          st.dari = E('#rkD').value; st.sampai = E('#rkS').value; st.kelas = E('#rkK').value; st.status = E('#rkSt').value; st.kat = E('#rkKt').value;
          if (E('#rkN')) { var v = E('#rkN').value, s = ref.filter(function (x) { return sisLab(x) === v; })[0]; st.nis = v ? (s ? s[0] : st.nis) : ''; }
          if (!st.dari || !st.sampai || st.dari > st.sampai) { JP.UI.toast('Rentang tanggal tidak valid.', 'err'); return; }
          JP.Router.render('rekap', {});
        }
        E('#rkOk').onclick = terapkan;
        E('#rkRs').onclick = function () { ['dari', 'sampai', 'kelas', 'nis', 'status', 'kat'].forEach(function (k) { st[k] = ''; }); JP.Router.render('rekap', {}); };
        ctx.on('click', '[data-pre]', function (e, b) {
          var n = +b.getAttribute('data-pre'), t = JP.hariIni();
          if (n >= 0) { st.dari = JP.tgl.tambah(t, -n); st.sampai = t; } else if (n === -1) { st.dari = JP.tgl.awalBulan(t); st.sampai = t; } else { var pb = JP.tgl.tambah(JP.tgl.awalBulan(t), -1); st.dari = JP.tgl.awalBulan(pb); st.sampai = pb; }
          JP.Router.render('rekap', {});
        });
        ctx.on('click', '[data-del]', function (e, b) {
          JP.UI.konfirmasi('Hapus data ketidakhadiran ini?', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) JP.T('absensi.hapus', { id: b.getAttribute('data-del') }, { sesudah: [['rekap.data', payload(st)], ['dash.data', {}], JP.sdKal()].concat(JP.sdDisiplin()) }).then(function () { JP.UI.toast('Data dihapus.', 'ok'); JP.Router.render('rekap', {}); }, JP.UI.galat); });
        });
        var nama = 'Laporan-Piket-' + d.dari + '_' + d.sampai;
        var hAbs = ['Tanggal', 'Kelas', 'NIS', 'Nama', 'Status', 'Keterangan', 'Dicatat oleh'], rAbs = d.rows.map(function (r) { return [r.tgl, r.kelas, r.nis, r.nama, r.status, r.ket, r.oleh]; });
        var hSis = ['Nama', 'Kelas', 'NIS', 'Sakit', 'Izin', 'Alpa', 'Total', 'Penanda'], rSis = d.siswa.map(function (r) { return [r.nama, r.kelas, r.nis, r.Sakit, r.Izin, r.Alpa, r.total, r.sering ? 'Sering tidak hadir' : '']; });
        var hKej = ['Tanggal', 'Jam', 'Kategori', 'Kelas', 'Siswa', 'Uraian', 'Tindak lanjut', 'Status'], rKej = d.kejadian.map(function (r) { return [r.tgl, r.jam, r.kat, r.kelas, r.siswa, r.uraian, r.tindak, r.status]; });
        var hDis = ['Peringkat', 'Kelas', 'Wali kelas', 'Jumlah siswa', 'Hari input', 'Sakit', 'Izin', 'Alpa', 'Total tidak hadir', 'Kehadiran (%)'], rDis = rkDis.map(function (r) { return [r.rank, r.nama, r.wali, r.jumlah, r.hari, r.s, r.i, r.a, r.total, r.pct]; });
        function excel() { var sh = [{ nama: 'Ketidakhadiran', header: hAbs, rows: rAbs }]; if (!gp()) sh.push({ nama: 'Rekap per Siswa', header: hSis, rows: rSis }); if (!gp() && rkDis.length) sh.splice(2, 0, { nama: 'Kelas Terdisiplin', header: hDis, rows: rDis }); sh.push({ nama: 'Kejadian', header: hKej, rows: rKej }); JP.Xlsx.unduh(nama, sh); JP.UI.toast('Berkas Excel diunduh.', 'ok'); }
        function pdf() { var ring = '<p>Periode ' + JP.tgl.pendek(d.dari) + ' s.d. ' + JP.tgl.pendek(d.sampai) + ' — Total kasus <b>' + R.total + '</b> (Sakit ' + R.sakit + ', Izin ' + R.izin + ', Alpa ' + R.alpa + ').</p>'; JP.cetak('Laporan Piket ' + JP.tgl.pendek(d.dari) + ' – ' + JP.tgl.pendek(d.sampai), d.kop, ring + '<h3>Ketidakhadiran Siswa</h3>' + JP.tabelHtml(hAbs, rAbs) + (gp() ? '' : '<h3>Rekap per Siswa</h3>' + JP.tabelHtml(hSis, rSis) + (rkDis.length ? '<h3>Peringkat Kelas Terdisiplin</h3><p>Kehadiran = 1 − ketidakhadiran ÷ (jumlah siswa × hari absensi diinput).</p>' + JP.tabelHtml(hDis.slice(0, 9).concat(['Kehadiran']), rkDis.map(function (r) { return [r.rank, r.nama, r.wali, r.jumlah, r.hari, r.s, r.i, r.a, r.total, JP.pct(r.pct)]; })) : '')) + '<h3>Catatan Kejadian</h3>' + JP.tabelHtml(hKej, rKej)); }
        E('#rkXls').onclick = excel; E('#rkPdf').onclick = pdf;
        if (ctx.st.unduhPending) delete ctx.st.unduhPending;
      });
    }
  });
})();
