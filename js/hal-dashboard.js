(function () {
  var JP = window.JP, h = JP.h, ik = JP.ik;
  var ART = '<svg viewBox="0 0 280 150" aria-hidden="true" style="width:100%;height:auto"><defs><linearGradient id="ar1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4d8eff" stop-opacity=".9"/><stop offset="1" stop-color="#8b5cf6" stop-opacity=".9"/></linearGradient></defs><rect x="0" y="110" width="280" height="40" rx="10" style="fill:var(--surf3)"/><rect x="50" y="50" width="180" height="62" rx="6" fill="url(#ar1)"/><path d="M40 52 140 14l100 38z" style="fill:var(--pri)"/><rect x="124" y="78" width="32" height="34" rx="4" style="fill:var(--bg)"/><g style="fill:var(--bg)" opacity=".8"><rect x="64" y="66" width="22" height="18" rx="3"/><rect x="94" y="66" width="22" height="18" rx="3"/><rect x="164" y="66" width="22" height="18" rx="3"/><rect x="194" y="66" width="22" height="18" rx="3"/></g><rect x="136" y="2" width="2.5" height="14" style="fill:var(--tx2)"/><path d="M138.5 3h14l-3.5 4 3.5 4h-14z" fill="#fbbf24"/></svg>';
  var AKSI = [['absensi', 'Input Absensi', 'absensi', '#4d8eff,#6366f1'], ['kejadian?baru=1', 'Catat Kejadian', 'edit', '#8b5cf6,#6d28d9'], ['rekap', 'Rekap', 'rekap', '#10b981,#059669'], ['rekap?unduh=1', 'Unduh Laporan', 'download', '#6366f1,#4338ca'], ['master', 'Data Siswa', 'school', '#14b8a6,#0d9488'], ['pengaturan', 'Pengaturan', 'pengaturan', '#64748b,#475569']];
  JP.ART = ART;
  function salam() { var j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
  function kpi(ikon, warna, lab, val, kecil, badge, spark, sw) {
    return '<div class="card kpi hov"><div class="top"><div class="kico" style="background:' + warna + '22;color:' + warna + '">' + ik(ikon, 'lg') + '</div>' + badge + '</div><div class="lab">' + lab + '</div><div class="val">' + val + (kecil ? ' <small>' + kecil + '</small>' : '') + '</div>' + (spark ? JP.Chart.spark(spark, sw || warna) : '') + '</div>';
  }
  function delta(a, b, satuan) { if (a == null || b == null) return null; var d = Math.round((a - b) * 10) / 10; return (d > 0 ? '+' : '') + d + (satuan || ''); }
  /* ---------- Kalender bulanan ---------- */
  var NM = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  function bulanDe(b, n) { var d = new Date(b + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); }
  function bulanIni() { return JP.hariIni().slice(0, 7); }
  JP.sdKal = function () { var st = JP.HST.dashboard || {}; return ['kal.bulan', { bulan: st.kalBulan || bulanIni() }]; };   // ikut disegarkan pada setiap penulisan yang mengubah kalender
  function kalIsi(k, st, boot) {
    var hari = JP.hariIni(), bln = k.bulan, peta = {}; k.hari.forEach(function (x) { peta[x.t] = x; });
    var awal = (JP.tgl.hariKe(bln + '-01') + 6) % 7, jml = new Date(Date.UTC(+bln.slice(0, 4), +bln.slice(5, 7), 0)).getUTCDate(), pilih = st.kalPilih && st.kalPilih.slice(0, 7) === bln ? st.kalPilih : (bln === hari.slice(0, 7) ? hari : bln + '-01');
    st.kalPilih = pilih; var sel = '';
    for (var i = 0; i < awal; i++) sel += '<span></span>';
    for (var d = 1; d <= jml; d++) {
      var t = bln + '-' + String(d).padStart(2, '0'), x = peta[t], a = x ? x.s + x.i + x.a : 0, kj = x ? x.k : 0, p = x ? x.p.length : 0, dow = (awal + d - 1) % 7;
      var lab = JP.tgl.panjang(t) + ': ' + (a ? a + ' tidak hadir' : 'tidak ada ketidakhadiran') + (kj ? ', ' + kj + ' kejadian' : '') + (p ? ', jadwal piket' : '');
      sel += '<button type="button" class="kd' + (t === hari ? ' ini' : '') + (t === pilih ? ' pil' : '') + (dow >= 5 ? ' mgg' : '') + '" data-t="' + t + '" aria-label="' + h(lab) + '" aria-pressed="' + (t === pilih) + '"><b>' + d + '</b><span class="mk">' + (a ? '<i class="m-abs"></i>' : '') + (kj ? '<i class="m-kej"></i>' : '') + (p ? '<i class="m-pkt"></i>' : '') + '</span></button>';
    }
    return '<div class="card-top"><h2>Kalender</h2><div style="display:flex;align-items:center;gap:4px"><button class="icbtn" style="width:36px;height:36px" data-kb="-1" aria-label="Bulan sebelumnya">' + ik('chevL', 'sm') + '</button><b style="min-width:112px;text-align:center;font-size:14px">' + JP.BLN[+bln.slice(5, 7) - 1] + ' ' + bln.slice(0, 4) + '</b><button class="icbtn" style="width:36px;height:36px" data-kb="1" aria-label="Bulan berikutnya">' + ik('chevR', 'sm') + '</button></div></div>' +
      '<div class="kg" role="group" aria-label="Kalender ' + JP.BLN[+bln.slice(5, 7) - 1] + '">' + NM.map(function (n) { return '<em>' + n + '</em>'; }).join('') + sel + '</div>' +
      '<div class="kleg tiny"><span><i class="m-abs"></i> Tidak hadir</span><span><i class="m-kej"></i> Kejadian</span><span><i class="m-pkt"></i> Jadwal piket</span>' + (bln !== bulanIni() ? '<button class="chip" data-kb="0" style="min-height:28px;padding:0 10px;margin-left:auto">Bulan ini</button>' : '') + '</div>' + kalRinci(peta[pilih], pilih, k, boot);
  }
  function kalRinci(x, t, k, boot) {
    x = x || { s: 0, i: 0, a: 0, n: 0, k: 0, kj: [], p: [] }; var tot = x.s + x.i + x.a, hari = JP.hariIni(), menu = boot.menu, o = '<div class="kdet" aria-live="polite"><b>' + JP.tgl.panjang(t) + '</b>';
    o += '<div class="kb">' + ik('user', 'sm') + '<span>Piket: ' + (x.p.length ? h(x.p.join(', ')) : '<span class="muted">belum dijadwalkan</span>') + '</span></div>';
    o += '<div class="kb">' + ik('absensi', 'sm') + '<span>' + (x.n || tot ? '<b>' + tot + '</b> tidak hadir' + (tot ? ' <span class="muted">(Sakit ' + x.s + ' · Izin ' + x.i + ' · Alpa ' + x.a + ')</span>' : '') + ' <span class="muted">· ' + x.n + '/' + k.kelasTotal + ' kelas diinput</span>' : '<span class="muted">' + (t > hari ? 'Belum tiba' : 'Belum ada input absensi') + '</span>') + '</span></div>';
    o += '<div class="kb">' + ik('kejadian', 'sm') + '<span>' + (x.k ? '<b>' + x.k + '</b> kejadian' : '<span class="muted">Tidak ada kejadian</span>') + '</span></div>';
    o += x.kj.map(function (j) { return '<a class="kj" href="#/kejadian?id=' + h(j.id) + '" style="color:inherit;margin:6px 0 0"><div style="min-width:0"><small>' + h(j.u) + '</small></div>' + JP.bKat(j.kat) + '</a>'; }).join('');
    var tb = (menu.indexOf('absensi') >= 0 && t <= hari ? '<a class="btn sm" href="#/absensi?tgl=' + t + '">' + ik('absensi', 'sm') + 'Absensi</a>' : '') + (menu.indexOf('rekap') >= 0 ? '<a class="btn sm" href="#/rekap?tgl=' + t + '">' + ik('rekap', 'sm') + 'Rekap tanggal ini</a>' : '');
    return o + (tb ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' + tb + '</div>' : '') + '</div>';
  }
  /* ---------- Kelas terdisiplin (bulan berjalan) ---------- */
  function bolehDis() { return !JP.Sesi.me || JP.Sesi.me.peran !== 'Guru Piket'; }
  function disKey() { var t = JP.hariIni(); return { dari: JP.tgl.awalBulan(t), sampai: t }; }
  JP.sdDisiplin = function () { return JP.Sesi.me && bolehDis() ? [['kelas.disiplin', disKey()]] : []; };
  function disiplinCard(dis) {
    var r = dis ? dis.rows.filter(function (x) { return x.rank; }).slice(0, 5) : [];
    return '<div class="card"><div class="card-top"><h2>Kelas Terdisiplin</h2><span class="tiny">Bulan ini</span></div>' + (r.length ? r.map(function (x) {
      return '<div class="rk"><span class="no' + (x.rank === 1 ? ' t1' : '') + '" aria-label="Peringkat ' + x.rank + '">' + x.rank + '</span><div><b>' + (x.rank === 1 ? ik('trophy', 'sm') + ' ' : '') + 'Kelas ' + h(x.nama) + '</b><div class="bar" role="img" aria-label="Kehadiran ' + JP.pct(x.pct) + '"><i style="width:' + Math.max(2, x.pct) + '%"></i></div></div><span class="pc">' + JP.pct(x.pct) + '</span></div>';
    }).join('') + '<p class="tiny" style="margin-top:8px">Kehadiran = 1 − ketidakhadiran ÷ (jumlah siswa × hari absensi diinput).</p><a class="btn sm" href="#/rekap?tab=disiplin" style="margin-top:10px">' + ik('trophy', 'sm') + 'Lihat peringkat lengkap</a>' : JP.UI.kosong('trophy', 'Belum ada data absensi bulan ini.')) + '</div>';
  }
  function html(d, me, boot, ctx, kal, dis) {
    var k = d.kpi, hr = k.hari, kem = k.kemarin, hari = d.hari, tot = hr.sakit + hr.izin + hr.alpa;
    var dh = delta(hr.pct, kem.pct, '%'), tick = boot.setelan.pengumuman, st = ctx.st; st.tk = (st.tk || 0) % Math.max(1, tick.length);
    var out = '';
    out += '<div class="card tick"><span class="pill">' + ik('megaphone', 'sm') + 'Pengumuman</span><div class="t" id="tkTxt">' + h(tick[st.tk] || 'Tidak ada pengumuman.') + '</div>' + (tick.length > 1 ? '<button class="icbtn" style="width:36px;height:36px" data-tk="-1" aria-label="Sebelumnya">' + ik('chevL', 'sm') + '</button><button class="icbtn" style="width:36px;height:36px" data-tk="1" aria-label="Berikutnya">' + ik('chevR', 'sm') + '</button>' : '') + '</div>';
    out += '<div class="card hero"><div><div class="meta"><span class="pill ok">' + ik('user', 'sm') + 'Guru Piket Hari Ini: ' + h(d.piketHariIni.join(', ') || 'Belum dijadwalkan') + '</span><span class="pill" style="background:var(--surf2);color:var(--tx2)">' + ik('calendar', 'sm') + JP.tgl.panjang(hari) + '</span></div><h2>' + salam() + ', ' + h(me.nama.split(' ')[0] === 'Superadmin' ? me.nama : me.nama) + '</h2><p class="muted">Pantau kehadiran siswa, catat kejadian harian sekolah, dan kelola laporan piket dengan cepat dan akurat.</p></div><div class="art">' + (boot.branding.gambar ? '<img class="heroimg" data-fb="hero" alt="Foto ' + h(boot.branding.nama) + '" src="' + h(JP.aset(boot.branding.gambar, 900)) + '">' : ART) + '</div></div>';
    out += '<div class="g g4 mb">' +
      kpi('users', '#4d8eff', 'Total Siswa', '<span data-n="' + d.totalSiswa + '">0</span>', '', '<span class="badge b-Lainnya">' + d.kelasTotal + ' kelas</span>', null) +
      kpi('check', '#10b981', 'Hadir Hari Ini', hr.pct == null ? '—' : '<span data-n="' + hr.pct + '" data-d="1">0</span>%', hr.total ? '/ ' + hr.total : '', '<span class="badge b-ok">' + (dh ? ik('check') + dh : hr.kelasInput + '/' + d.kelasTotal + ' kelas') + '</span>', d.spark.pct, '#10b981') +
      kpi('alert', '#ef4444', 'Tidak Hadir Hari Ini', '<span data-n="' + hr.tidak + '">0</span>', '', '<span class="badge b-Alpa">' + (hr.total ? (Math.round(hr.tidak / hr.total * 1000) / 10) + '%' : 'Belum ada input') + '</span>', d.spark.tidak, '#fb7185') +
      kpi('kejadian', '#8b5cf6', 'Kejadian Hari Ini', '<span data-n="' + k.kejadianHariIni + '">0</span>', '', '<span class="badge b-Disiplin">' + (k.kejadianHariIni > k.kejadianKemarin ? 'Meningkat' : 'Terkendali') + '</span>', d.spark.kej, '#a78bfa') + '</div>';
    // donat + batang + aktivitas
    var don = JP.Chart.donut([{ l: 'Sakit', v: hr.sakit, c: 'var(--sakit)' }, { l: 'Izin', v: hr.izin, c: 'var(--izin)' }, { l: 'Alpa', v: hr.alpa, c: 'var(--alpa)' }], { label: 'Komposisi ketidakhadiran hari ini' });
    var leg = [['Sakit', hr.sakit, 'var(--sakit)'], ['Izin', hr.izin, 'var(--izin)'], ['Alpa', hr.alpa, 'var(--alpa)']].map(function (x) { return '<div class="leg"><span><i style="background:' + x[2] + '"></i>' + x[0] + '</span><span>' + x[1] + ' siswa' + (tot ? ' (' + Math.round(x[1] / tot * 100) + '%)' : '') + '</span></div>'; }).join('');
    out += '<div class="g g3 mb"><div class="card"><div class="card-top"><h2>Ringkasan Ketidakhadiran</h2><span class="tiny">Hari ini</span></div><div class="donutw">' + don + '<div class="dcen"><b>' + tot + '</b><span>Siswa</span></div></div>' + leg + '</div>';
    out += '<div class="card"><div class="card-top"><h2>Ketidakhadiran per Kelas</h2><span class="tiny">' + d.kelasTotal + ' kelas · hari ini</span></div><div class="cscroll">' + JP.Chart.bars(d.perKelas.map(function (x) { return { l: x.nama, v: x.n }; }), { label: 'Ketidakhadiran per kelas hari ini' }) + '</div></div>';
    out += '<div class="card kal" id="kalCard">' + kalIsi(kal, ctx.st, boot) + '</div></div>';
    // bawah
    var kj = d.kejadianTerbaru.length ? d.kejadianTerbaru.map(function (x) { return '<a class="kj" href="#/kejadian?id=' + h(x.id) + '" style="color:inherit"><div style="min-width:0"><b>' + h(x.uraian.length > 34 ? x.uraian.slice(0, 34) + '…' : x.uraian) + '</b><small>' + h(x.siswa || 'Umum') + (x.kelas ? ' • Kelas ' + h(x.kelas) : '') + '</small></div>' + JP.bKat(x.kat) + '</a>'; }).join('') : JP.UI.kosong('kejadian', 'Belum ada kejadian.');
    var menu = boot.menu, qa = AKSI.filter(function (a) { var id = a[0].split('?')[0]; return menu.indexOf(id) >= 0 && !(id === 'pengaturan' && me.peran !== 'Superadmin' && me.peran !== 'Kesiswaan'); }).map(function (a) { var g = a[3].split(','); return '<a href="#/' + a[0] + '"><span class="qi" style="background:linear-gradient(135deg,' + g[0] + ',' + g[1] + ')">' + ik(a[2]) + '</span>' + a[1] + '</a>'; }).join('');
    var kanan;
    if (d.terbatas) {
      kanan = '<div class="card"><div class="card-top"><h2>Jadwal Piket Saya</h2></div>' + (d.jadwal.length ? d.jadwal.map(function (j) { return '<div class="kj"><div><b>' + JP.tgl.panjang(j.tgl) + '</b><small>' + h(j.catatan || 'Guru piket') + '</small></div>' + (j.tgl === hari ? JP.badge('ok', 'Hari ini', 'check') : '') + '</div>'; }).join('') : JP.UI.kosong('calendar', 'Belum ada jadwal piket untuk Anda.')) + '</div>';
    } else {
      kanan = disiplinCard(dis);
    }
    out += '<div class="g g3b"><div class="card"><div class="card-top"><h2>Kejadian Terbaru</h2><a href="#/kejadian" class="tiny" style="color:var(--pri)">Lihat Semua</a></div>' + kj + '</div>';
    out += '<div class="card"><div class="card-top"><h2>Aksi Cepat</h2></div><div class="qa">' + qa + '</div>' + (d.terbatas ? '' : '<div style="margin-top:16px"><div class="card-top" style="margin-bottom:8px"><h2 style="font-size:14px">Jadwal Piket Mendatang</h2></div>' + (d.jadwal.length ? d.jadwal.slice(0, 3).map(function (j) { return '<div class="leg" style="font-weight:500"><span>' + JP.tgl.pendekHari(j.tgl) + '</span><span>' + h(j.nama) + '</span></div>'; }).join('') : '<span class="tiny">Belum ada jadwal.</span>') + '</div>') + '</div>' + kanan + '</div>';
    if (!d.terbatas) out += '<div class="card" style="margin-top:18px"><div class="card-top"><h2>Tren Ketidakhadiran</h2><span class="tiny">30 hari terakhir</span></div>' + JP.Chart.area(d.tren.map(function (t) { return { l: JP.tgl.pendekHari(t.t), v: t.n }; }), { label: 'Tren ketidakhadiran 30 hari', w: 1000, h: 210 }) + '</div>';
    return out;
  }
  JP.Router.daftar('dashboard', {
    judul: 'Dashboard', muat: function () { var st = JP.HST.dashboard || {}; return [['dash.data', {}], ['kal.bulan', { bulan: st.kalBulan || bulanIni() }]].concat(bolehDis() ? [['kelas.disiplin', disKey()]] : []); },
    render: function (ctx) {
      var bln = ctx.st.kalBulan = ctx.st.kalBulan || bulanIni();
      var ambilDis = bolehDis() ? JP.Q('kelas.disiplin', disKey()).catch(function () { return null; }) : Promise.resolve(null);
      return Promise.all([JP.Q('dash.data', {}), JP.Q('kal.bulan', { bulan: bln }), ambilDis]).then(function (r) {
        if (ctx.basi()) return; var d = r[0], kal = r[1], dis = r[2];
        var boot = JP.Sesi.boot, me = JP.Sesi.me; ctx.el.innerHTML = html(d, me, boot, ctx, kal, dis);
        ctx.nanti(function () { JP.$$('[data-n]', ctx.el).forEach(function (e) { JP.UI.hitungNaik(e, +e.getAttribute('data-n'), 800, !!e.getAttribute('data-d')); }); });
        var tk = boot.setelan.pengumuman, put = function (n) { ctx.st.tk = (ctx.st.tk + n + tk.length) % tk.length; var t = JP.$('#tkTxt', ctx.el); if (t) { t.textContent = tk[ctx.st.tk]; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; } };
        var kalData = kal, kartu = function () { return JP.$('#kalCard', ctx.el); };
        function gambarKal() { var c = kartu(); if (c) c.innerHTML = kalIsi(kalData, ctx.st, boot); }
        function pindahBulan(b) { var c = kartu(); c.style.opacity = '.55'; return JP.Q('kal.bulan', { bulan: b }).then(function (k) { c.style.opacity = ''; kalData = k; ctx.st.kalBulan = b; ctx.st.kalPilih = null; gambarKal(); JP.Data.prefetch([['kal.bulan', { bulan: bulanDe(b, -1) }], ['kal.bulan', { bulan: bulanDe(b, 1) }]]); }, function (er) { c.style.opacity = ''; JP.UI.galat(er); }); }
        ctx.on('click', '[data-kb]', function (e, b) { var n = +b.getAttribute('data-kb'); pindahBulan(n === 0 ? bulanIni() : bulanDe(ctx.st.kalBulan, n)); });
        ctx.on('click', '.kd[data-t]', function (e, b) { ctx.st.kalPilih = b.getAttribute('data-t'); gambarKal(); var nb = JP.$('.kd.pil', ctx.el); if (nb) nb.focus({ preventScroll: true }); });
        ctx.nanti(function () { JP.Data.prefetch([['kal.bulan', { bulan: bulanDe(ctx.st.kalBulan, -1) }], ['kal.bulan', { bulan: bulanDe(ctx.st.kalBulan, 1) }]]); });
        ctx.on('click', '[data-tk]', function (e, b) { put(+b.getAttribute('data-tk')); });
        if (tk.length > 1) { var iv = setInterval(function () { if (document.hidden || !JP.$('#tkTxt')) return; put(1); }, 7000); ctx.bersih(function () { clearInterval(iv); }); }
      });
    }
  });
})();
