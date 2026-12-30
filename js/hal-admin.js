(function () {
  var JP = window.JP, h = JP.h, ik = JP.ik, R = ['Superadmin', 'Kesiswaan', 'Kepsek', 'Guru Piket'];
  var SD_MASTER = function () { return [['master.data', {}], ['ref.siswa', {}], ['auth.boot', {}]]; };

  /* =================== DATA MASTER =================== */
  function parseCsv(teks) {
    var baris = teks.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); }); if (!baris.length) return [];
    var del = baris[0].indexOf('\t') >= 0 ? '\t' : baris[0].indexOf(';') >= 0 ? ';' : ',';
    var bagi = function (l) { var o = [], c = '', q = false; for (var i = 0; i < l.length; i++) { var ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (ch === del && !q) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o; };
    var rows = baris.map(bagi), hd = rows[0].map(function (x) { return x.toLowerCase().replace(/[^a-z]/g, ''); }), peta = { nis: 0, nama: 1, kelas: 2, jk: 3 };
    if (hd.indexOf('nis') >= 0 || hd.indexOf('nama') >= 0) { peta = { nis: hd.indexOf('nis'), nama: hd.indexOf('nama'), kelas: hd.indexOf('kelas'), jk: Math.max(hd.indexOf('jk'), hd.indexOf('jeniskelamin'), hd.indexOf('lp')) }; rows.shift(); }
    return rows.map(function (r) { return { nis: r[peta.nis] || '', nama: r[peta.nama] || '', kelas: peta.kelas >= 0 ? r[peta.kelas] || '' : '', jk: peta.jk >= 0 ? r[peta.jk] || '' : '' }; });
  }
  function modalImpor(ctx) {
    var rows = [], ok = false;
    var m = JP.UI.modal('Impor Siswa Massal', '<div class="note">' + ik('info') + '<div>Format kolom: <b>NIS, Nama, Kelas, JK</b> (L/P). Salin-tempel dari Excel atau pilih berkas <b>.csv</b>. Kelas harus sama dengan nama kelas (mis. X-1). NIS yang sudah ada akan diperbarui, bukan digandakan.</div></div><div class="field"><label class="lbl" for="imF">Berkas CSV (opsional)</label><input class="inp" type="file" id="imF" accept=".csv,.txt,text/csv"></div><div class="field"><label class="lbl" for="imT">Atau tempel data di sini</label><textarea class="inp" id="imT" style="min-height:140px;font-family:monospace" placeholder="NIS&#9;Nama&#9;Kelas&#9;JK&#10;2026101&#9;Ahmad Fauzi&#9;X-1&#9;L"></textarea></div><div id="imR"></div>',
      { lebar: true, aksi: '<button class="btn" data-tutup>Tutup</button><button class="btn" id="imC">Periksa (simulasi)</button><button class="btn pri" id="imG" disabled>Impor Sekarang</button>' });
    var q = function (s) { return m.q(s); };
    q('#imF').onchange = function (e) { var f = e.target.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { q('#imT').value = fr.result; ok = false; q('#imG').disabled = true; }; fr.readAsText(f); };
    q('#imT').oninput = function () { ok = false; q('#imG').disabled = true; };
    function kirim(dry, btn) {
      rows = parseCsv(q('#imT').value); if (!rows.length) { JP.UI.toast('Tidak ada data untuk diimpor.', 'err'); return; }
      JP.UI.sibuk(btn, JP.T('siswa.impor', { rows: rows, dryRun: dry }, dry ? { bukanTulis: true } : { sesudah: SD_MASTER() }).then(function (r) {
        q('#imR').innerHTML = '<div class="note ' + (r.galat.length ? 'warn' : 'ok') + '">' + ik(r.galat.length ? 'alert' : 'check') + '<div><b>' + (dry ? 'Hasil simulasi' : 'Impor selesai') + ':</b> ' + r.inserted + ' baru, ' + r.updated + ' diperbarui, ' + r.skipped + ' dilewati.' + (r.galat.length ? '<ul style="margin:8px 0 0 18px">' + r.galat.map(function (g) { return '<li>Baris ' + g.baris + ': ' + h(g.alasan) + '</li>'; }).join('') + '</ul>' : '') + '</div></div>';
        if (dry) { q('#imG').disabled = !(r.inserted || r.updated); } else { JP.UI.toast('Impor selesai: ' + r.inserted + ' baru, ' + r.updated + ' diperbarui.', 'ok'); m.tutup(); JP.Router.render('master', {}); }
      }, JP.UI.galat));
    }
    q('#imC').onclick = function (e) { kirim(true, e.currentTarget); }; q('#imG').onclick = function (e) { kirim(false, e.currentTarget); };
  }
  function modalMaster(ctx) {
    var sa = JP.Sesi.me.peran === 'Superadmin';
    JP.T('master.status', {}).then(function (s) {
      var info = function (s) { return '<p class="tiny">Nama dan kelas diubah di Master Data, bukan di sini.</p>' + (s.terakhir ? '<p class="tiny">Terakhir ditarik ' + h(s.terakhir.w) + ': ' + s.terakhir.baru + ' baru, ' + s.terakhir.ubah + ' diperbarui, ' + s.terakhir.nonaktif + ' dinonaktifkan.</p>' : '') + (s.galat ? '<p class="tiny" style="color:var(--warn)">Tarikan otomatis gagal: ' + h(s.galat) + '</p>' : ''); };
      var atur = sa ? '<div class="field"><label class="lbl" for="mdU">URL /exec aplikasi masterdata</label><input class="inp" id="mdU" value="' + h(s.url) + '" placeholder="https://script.google.com/macros/s/…/exec" autocapitalize="none" spellcheck="false"></div><div class="field"><label class="lbl" for="mdK">Kunci API</label><input class="inp" id="mdK" type="password" autocomplete="off" placeholder="' + h(s.kunci ? 'Tersimpan: ' + s.kunci : 'mds_APP-…') + '"></div><label class="tiny" style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input type="checkbox" id="mdO" ' + (s.otomatis ? 'checked' : '') + '>Sinkron otomatis setiap hari (sekitar jam 03.00)</label><div class="field"><label class="lbl" for="mdW">Alamat situs Master Data (untuk tombol SSO)</label><input class="inp" id="mdW" value="' + h(s.situs || '') + '" placeholder="https://…/master/" autocapitalize="none" spellcheck="false"></div><button class="btn" id="mdS">Simpan sambungan</button>' : (s.kunci ? '' : '<div class="note warn">' + ik('alert') + '<div>Sambungan belum diisi. Minta Superadmin mengisinya.</div></div>');
      var m = JP.UI.modal('Tarik dari Masterdata', atur + '<div id="mdI">' + info(s) + '</div><label class="tiny" style="display:flex;gap:8px;align-items:center;margin:12px 0"><input type="checkbox" id="mdN">Nonaktifkan juga siswa yang tidak ada di masterdata (misalnya data contoh)</label><div id="mdR"></div>', { lebar: true, aksi: '<button class="btn" data-tutup>Tutup</button><button class="btn" id="mdP">Periksa perubahan</button><button class="btn pri" id="mdT" disabled>Sinkronkan sekarang</button>' });
      var q = function (x) { return m.q(x); };
      var galat = function (e) { q('#mdR').innerHTML = '<div class="note bad">' + ik('alert') + '<div>' + h(e.message) + '</div></div>'; };
      q('#mdN').onchange = function () { q('#mdT').disabled = true; };
      if (sa) {
        q('#mdU').oninput = q('#mdK').oninput = function () { q('#mdT').disabled = true; };
        q('#mdS').onclick = function (e) { JP.UI.sibuk(e.currentTarget, JP.T('master.atur', { url: q('#mdU').value.trim(), kunci: q('#mdK').value.trim(), otomatis: q('#mdO').checked, situs: q('#mdW').value.trim() }).then(function (r) { q('#mdK').value = ''; q('#mdK').placeholder = 'Tersimpan: ' + r.kunci; q('#mdR').innerHTML = ''; JP.UI.toast('Sambungan tersimpan. Memeriksa…', 'ok'); jalan(true, q('#mdP')); }, galat)); };
      }
      function jalan(dry, btn) {
        var o = dry ? { bukanTulis: true, batasMs: 120000 } : { sesudah: SD_MASTER(), batasMs: 180000 };
        JP.UI.sibuk(btn, JP.T('master.tarik', { dryRun: dry, nonaktifkanLain: q('#mdN').checked }, o).then(function (r) {
          if (!dry) { JP.UI.toast('Selesai: ' + r.inserted + ' baru, ' + r.updated + ' diperbarui.', 'ok'); m.tutup(); JP.Router.render('master', {}); return; }
          q('#mdR').innerHTML = '<div class="note ' + (r.skipped ? 'warn' : 'ok') + '">' + ik(r.skipped ? 'alert' : 'check') + '<div><b>Hasil pemeriksaan (belum ada yang diubah):</b> ' + r.total + ' siswa di masterdata. ' + r.inserted + ' baru, ' + r.updated + ' diperbarui, ' + r.sama + ' sama, ' + r.nonaktif + ' akan dinonaktifkan, ' + r.skipped + ' dilewati.' + (r.lain ? ' ' + r.lain + ' siswa di aplikasi ini tidak ada di masterdata (dibiarkan).' : '') + (r.kelasBaru.length ? '<br>Kelas baru: ' + h(r.kelasBaru.join(', ')) : '') + (r.guru ? '<br><b>Guru:</b> ' + r.guru.baru + ' baru, ' + r.guru.ubah + ' diperbarui, ' + r.guru.nonaktif + ' dinonaktifkan.' + (r.guru.tanpaEmail ? ' ' + r.guru.tanpaEmail + ' tanpa email (tidak bisa SSO).' : '') + '<br><b>Wali kelas:</b> ' + r.wali.ubah + ' diperbarui.' + r.catatan.map(function (c) { return '<br>' + h(c); }).join('') : '') + (r.galat.length ? '<ul style="margin:8px 0 0 18px">' + r.galat.map(function (g) { return '<li>' + h(g.nama) + ': ' + h(g.alasan) + '</li>'; }).join('') + '</ul>' : '') + '</div></div>';
          q('#mdT').disabled = !(r.inserted || r.updated || r.nonaktif || r.sama || (r.guru && (r.guru.baru || r.guru.ubah)) );
        }, galat));
      }
      q('#mdP').onclick = function (e) { jalan(true, e.currentTarget); };
      q('#mdT').onclick = function (e) { jalan(false, e.currentTarget); };
    }, function (e) { JP.UI.galat(e && e.code === 'NOT_FOUND' ? new Error('Backend belum diperbarui. Tempel berkas Master, Kode, dan Setup di Apps Script, lalu deploy versi baru.') : e); });
  }
  function formSiswa(ctx, s) {
    var e = s || { nis: '', nama: '', kelas: ctx.st.kelas || JP.Sesi.boot.kelas[0].id, jk: 'L', status: 'Aktif' };
    var m = JP.UI.modal(s ? 'Ubah Siswa' : 'Tambah Siswa', '<div class="field"><label class="lbl" for="sN">NIS *</label><input class="inp" id="sN" value="' + h(e.nis) + '" ' + (s ? 'disabled' : '') + ' maxlength="20"></div><div class="field"><label class="lbl" for="sM">Nama lengkap *</label><input class="inp" id="sM" value="' + h(e.nama) + '" maxlength="80"></div><div class="row"><div class="field"><label class="lbl" for="sK">Kelas</label><select class="sel" id="sK">' + JP.kelasOpt(e.kelas) + '</select></div><div class="field"><label class="lbl" for="sJ">Jenis kelamin</label><select class="sel" id="sJ">' + JP.opt([['L', 'Laki-laki'], ['P', 'Perempuan']], e.jk) + '</select></div><div class="field"><label class="lbl" for="sS">Status</label><select class="sel" id="sS">' + JP.opt(['Aktif', 'Nonaktif'], e.status) + '</select></div></div><div id="sE" class="note bad" hidden></div>',
      { aksi: '<button class="btn" data-tutup>Batal</button><button class="btn pri" id="sOk">' + ik('check') + 'Simpan</button>' });
    m.q('#sOk').onclick = function (ev) { JP.UI.sibuk(ev.currentTarget, JP.T('siswa.simpan', { baru: !s, nis: m.q('#sN').value.trim(), nama: m.q('#sM').value.trim(), kelas: m.q('#sK').value, jk: m.q('#sJ').value, status: m.q('#sS').value }, { sesudah: SD_MASTER() }).then(function () { JP.UI.toast('Data siswa tersimpan.', 'ok'); m.tutup(); JP.Router.render('master', {}); }, function (er) { var b = m.q('#sE'); b.textContent = er.message; b.hidden = false; })); };
  }
  function formKelas(ctx, k) {
    var m = JP.UI.modal(k ? 'Ubah Kelas' : 'Tambah Kelas', '<div class="field"><label class="lbl" for="kN">Nama kelas *</label><input class="inp" id="kN" value="' + h(k ? k.nama : '') + '" maxlength="20" placeholder="mis. X-5"></div><div class="field"><label class="lbl" for="kW">Wali kelas</label><input class="inp" id="kW" value="' + h(k ? k.wali : '') + '" maxlength="80"></div><div id="kE" class="note bad" hidden></div>', { aksi: '<button class="btn" data-tutup>Batal</button><button class="btn pri" id="kOk">Simpan</button>' });
    m.q('#kOk').onclick = function (ev) { JP.UI.sibuk(ev.currentTarget, JP.T('kelas.simpan', { baru: !k, id: k && k.id, nama: m.q('#kN').value.trim(), wali: m.q('#kW').value.trim() }, { sesudah: SD_MASTER() }).then(function () { JP.UI.toast('Kelas tersimpan.', 'ok'); m.tutup(); JP.Router.render('master', {}); }, function (er) { var b = m.q('#kE'); b.textContent = er.message; b.hidden = false; })); };
  }
  JP.Router.daftar('master', {
    judul: 'Data Master', muat: function () { return [['master.data', {}]]; },
    render: function (ctx) {
      var st = ctx.st; st.tab = st.tab || 'siswa'; st.kelas = st.kelas || ''; st.stat = st.stat === undefined ? 'Aktif' : st.stat;
      return JP.Q('master.data', {}).then(function (d) {
        if (ctx.basi()) return; var km = {}; d.kelas.forEach(function (k) { km[k.id] = k.nama; });
        var tS, tK = new JP.Tabel({ ukuran: 15, rows: d.kelas, cariTeks: 'Cari kelas / wali…', kolom: [{ k: 'nama', j: 'Kelas' }, { k: 'wali', j: 'Wali kelas', fmt: function (r) { return h(r.wali || '—'); } }, { k: 'jumlah', j: 'Jumlah siswa aktif' }, { j: 'Aksi', urut: false, fmt: function (r) { return '<button class="btn sm" data-ek="' + h(r.id) + '">' + ik('edit', 'sm') + 'Ubah</button> <button class="btn sm bad" data-hk="' + h(r.id) + '" aria-label="Hapus kelas">' + ik('trash', 'sm') + '</button>'; } }] });
        function buatS() { var rows = d.siswa.filter(function (s) { return (!st.kelas || s.kelas === st.kelas) && (!st.stat || s.status === st.stat); }); tS = new JP.Tabel({ ukuran: 15, rows: rows, cariTeks: 'Cari nama atau NIS…', sort: 1, kolom: [{ k: 'nis', j: 'NIS' }, { k: 'nama', j: 'Nama' }, { j: 'Kelas', v: function (r) { return km[r.kelas] || ''; }, fmt: function (r) { return h(km[r.kelas] || r.kelas); } }, { k: 'jk', j: 'JK' }, { k: 'status', j: 'Status', fmt: function (r) { return JP.badge(r.status === 'Aktif' ? 'ok' : 'warn', r.status, r.status === 'Aktif' ? 'check' : 'lock'); } }, { j: 'Aksi', urut: false, fmt: function (r) { return '<button class="btn sm" data-es="' + h(r.nis) + '" aria-label="Ubah ' + h(r.nama) + '">' + ik('edit', 'sm') + '</button> <button class="btn sm bad" data-hs="' + h(r.nis) + '" aria-label="Hapus ' + h(r.nama) + '">' + ik('trash', 'sm') + '</button>'; } }] }); tS.ikat(ctx.el); }
        function badan() {
          if (st.tab === 'kelas') return '<div class="tools"><button class="btn pri" id="mkT">' + ik('plus') + 'Tambah Kelas</button></div>' + tK.html();
          buatS(); return '<div class="tools"><button class="btn pri" id="msM">' + ik('upload') + 'Tarik dari Masterdata</button><button class="btn" id="msT">' + ik('plus') + 'Tambah Siswa</button><button class="btn" id="msI">' + ik('upload') + 'Impor CSV/Excel</button><select class="sel" id="msK" aria-label="Filter kelas">' + JP.kelasOpt(st.kelas, 'Semua kelas') + '</select><select class="sel" id="msS" aria-label="Filter status">' + JP.opt(['Aktif', 'Nonaktif'], st.stat, 'Semua status') + '</select></div>' + tS.html();
        }
        ctx.el.innerHTML = '<div class="card-top"><div><h2 style="font-size:22px">Data Master</h2><span class="muted">' + d.siswa.filter(function (s) { return s.status === 'Aktif'; }).length + ' siswa aktif · ' + d.kelas.length + ' kelas</span></div></div><div class="tabs"><button data-tab="siswa" class="' + (st.tab === 'siswa' ? 'on' : '') + '">Siswa</button><button data-tab="kelas" class="' + (st.tab === 'kelas' ? 'on' : '') + '">Kelas</button></div><div id="mdBody">' + badan() + '</div>';
        tK.ikat(ctx.el); var E = function (s) { return JP.$(s, ctx.el); };
        function pasang() { if (E('#msT')) { E('#msT').onclick = function () { formSiswa(ctx); }; E('#msI').onclick = function () { modalImpor(ctx); }; E('#msM').onclick = function () { modalMaster(ctx); }; E('#msK').onchange = function (e) { st.kelas = e.target.value; E('#mdBody').innerHTML = badan(); pasang(); }; E('#msS').onchange = function (e) { st.stat = e.target.value; E('#mdBody').innerHTML = badan(); pasang(); }; } if (E('#mkT')) E('#mkT').onclick = function () { formKelas(ctx); }; }
        pasang();
        ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); JP.$$('.tabs [data-tab]', ctx.el).forEach(function (x) { x.classList.toggle('on', x === b); }); E('#mdBody').innerHTML = badan(); pasang(); });
        ctx.on('click', '[data-es]', function (e, b) { formSiswa(ctx, d.siswa.filter(function (s) { return s.nis === b.getAttribute('data-es'); })[0]); });
        ctx.on('click', '[data-hs]', function (e, b) { var s = d.siswa.filter(function (x) { return x.nis === b.getAttribute('data-hs'); })[0]; JP.UI.konfirmasi('Hapus siswa ' + s.nama + '? Jika sudah punya riwayat absensi/kejadian, siswa hanya dinonaktifkan.', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) JP.T('siswa.hapus', { nis: s.nis }, { sesudah: SD_MASTER() }).then(function (r) { JP.UI.toast(r.nonaktif ? 'Siswa dinonaktifkan (punya riwayat).' : 'Siswa dihapus.', 'ok'); JP.Router.render('master', {}); }, JP.UI.galat); }); });
        ctx.on('click', '[data-ek]', function (e, b) { formKelas(ctx, d.kelas.filter(function (k) { return k.id === b.getAttribute('data-ek'); })[0]); });
        ctx.on('click', '[data-hk]', function (e, b) { JP.UI.konfirmasi('Hapus kelas ini? Kelas yang masih memiliki siswa tidak dapat dihapus.', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) JP.T('kelas.hapus', { id: b.getAttribute('data-hk') }, { sesudah: SD_MASTER() }).then(function () { JP.UI.toast('Kelas dihapus.', 'ok'); JP.Router.render('master', {}); }, JP.UI.galat); }); });
      });
    }
  });

  /* =================== PENGGUNA & JADWAL =================== */
  function tampilPin(nama, pin) {
    var m = JP.UI.modal('PIN Pengguna', '<p>PIN untuk <b>' + h(nama) + '</b>:</p><div style="font-size:42px;font-weight:800;letter-spacing:.25em;text-align:center;margin:18px 0;font-family:monospace" id="pinV">' + h(pin) + '</div><div class="note warn">' + ik('alert') + '<div>PIN hanya ditampilkan <b>sekali</b> ini dan tidak dapat dilihat lagi. Sampaikan kepada pengguna secara aman; mereka dapat menggantinya lewat menu profil.</div></div>', { aksi: '<button class="btn" id="pinC">' + ik('copy') + 'Salin PIN</button><button class="btn pri" data-tutup>Selesai</button>', kunci: true });
    m.q('#pinC').onclick = function () { JP.UI.salin(pin); };
  }
  function formUser(ctx, u) {
    var e = u || { nama: '', username: '', peran: 'Guru Piket', email: '', status: 'Aktif' };
    var m = JP.UI.modal(u ? 'Ubah Pengguna' : 'Tambah Pengguna', '<div class="field"><label class="lbl" for="uN">Nama lengkap *</label><input class="inp" id="uN" value="' + h(e.nama) + '" maxlength="80"></div><div class="row"><div class="field"><label class="lbl" for="uU">Username *</label><input class="inp" id="uU" value="' + h(e.username) + '" maxlength="30" autocapitalize="none"></div><div class="field"><label class="lbl" for="uP">Peran</label><select class="sel" id="uP">' + JP.opt(R, e.peran) + '</select></div></div><div class="row"><div class="field"><label class="lbl" for="uE">Email (opsional)</label><input class="inp" id="uE" type="email" value="' + h(e.email) + '"></div><div class="field"><label class="lbl" for="uS">Status</label><select class="sel" id="uS">' + JP.opt(['Aktif', 'Nonaktif'], e.status) + '</select></div></div>' + (u ? '' : '<p class="tiny">PIN 6 digit dibuat otomatis dan ditampilkan sekali setelah disimpan.</p>') + '<div id="uEr" class="note bad" hidden></div>', { aksi: '<button class="btn" data-tutup>Batal</button><button class="btn pri" id="uOk">' + ik('check') + 'Simpan</button>' });
    m.q('#uOk').onclick = function (ev) { var namaU = m.q('#uN').value.trim(); JP.UI.sibuk(ev.currentTarget, JP.T('user.simpan', { id: u && u.id, nama: namaU, username: m.q('#uU').value.trim(), peran: m.q('#uP').value, email: m.q('#uE').value.trim(), status: m.q('#uS').value }, { sesudah: [['user.list', {}]] }).then(function (r) { m.tutup(); JP.UI.toast('Pengguna tersimpan.', 'ok'); JP.Router.render('pengguna', {}); if (r.pin) tampilPin(namaU, r.pin); }, function (er) { var b = m.q('#uEr'); b.textContent = er.message; b.hidden = false; })); };
  }
  function bulanGrid(b) { var awal = b, dow = (JP.tgl.hariKe(awal) + 6) % 7, dari = JP.tgl.tambah(awal, -dow); return { dari: dari, sampai: JP.tgl.tambah(dari, 41) }; }
  function modalHari(ctx, tgl, d, g) {
    var ada = d.rows.filter(function (x) { return x.tgl === tgl; }), pl = function () { return [['jadwal.list', g], ['dash.data', {}], JP.sdKal()]; };
    var m = JP.UI.modal('Piket ' + JP.tgl.panjang(tgl), '<div id="jdL">' + (ada.length ? ada.map(function (x) { return '<div class="kj"><div><b>' + h(x.nama) + '</b><small>' + h(x.catatan || '') + '</small></div><button class="btn sm bad" data-hj="' + h(x.id) + '" aria-label="Hapus jadwal">' + ik('trash', 'sm') + '</button></div>'; }).join('') : '<p class="muted" style="margin-bottom:12px">Belum ada guru piket.</p>') + '</div><div class="field"><label class="lbl" for="jdG">Tambah guru piket</label><select class="sel" id="jdG">' + JP.opt(d.guru.map(function (x) { return [x.id, x.nama]; }), '') + '</select></div><div class="field"><label class="lbl" for="jdC">Catatan (opsional)</label><input class="inp" id="jdC" maxlength="120"></div>', { aksi: '<button class="btn" data-tutup>Tutup</button><button class="btn pri" id="jdOk">' + ik('plus') + 'Tambahkan</button>' });
    m.q('#jdOk').onclick = function (e) { JP.UI.sibuk(e.currentTarget, JP.T('jadwal.simpan', { tanggal: tgl, id_user: m.q('#jdG').value, catatan: m.q('#jdC').value }, { sesudah: pl() }).then(function () { JP.UI.toast('Jadwal ditambahkan.', 'ok'); m.tutup(); JP.Router.render('pengguna', {}); }, JP.UI.galat)); };
    m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-hj]'); if (b) JP.T('jadwal.hapus', { id: b.getAttribute('data-hj') }, { sesudah: pl() }).then(function () { JP.UI.toast('Jadwal dihapus.', 'ok'); m.tutup(); JP.Router.render('pengguna', {}); }, JP.UI.galat); });
  }
  function modalMassal(ctx, d, g) {
    var hr = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], t = JP.hariIni();
    var m = JP.UI.modal('Isi Jadwal Massal', '<div class="field"><label class="lbl" for="mG">Guru piket</label><select class="sel" id="mG">' + JP.opt(d.guru.map(function (x) { return [x.id, x.nama]; }), '') + '</select></div><div class="row"><div class="field"><label class="lbl" for="mD">Dari</label><input class="inp" type="date" id="mD" value="' + t + '"></div><div class="field"><label class="lbl" for="mS">Sampai</label><input class="inp" type="date" id="mS" value="' + JP.tgl.tambah(t, 30) + '"></div></div><div class="field"><span class="lbl">Hari piket</span><div class="chips" id="mH">' + [1, 2, 3, 4, 5, 6, 0].map(function (i) { return '<button type="button" class="chip ' + (i >= 1 && i <= 5 ? 'on' : '') + '" data-d="' + i + '">' + hr[i] + '</button>'; }).join('') + '</div></div><div class="field"><label class="lbl" for="mC">Catatan</label><input class="inp" id="mC" maxlength="120"></div>', { aksi: '<button class="btn" data-tutup>Batal</button><button class="btn pri" id="mOk">Buat Jadwal</button>' });
    m.q('#mH').onclick = function (e) { var b = e.target.closest('[data-d]'); if (b) b.classList.toggle('on'); };
    m.q('#mOk').onclick = function (e) { var hari = JP.$$('#mH .on', m.el).map(function (b) { return +b.getAttribute('data-d'); }); JP.UI.sibuk(e.currentTarget, JP.T('jadwal.massal', { id_user: m.q('#mG').value, dari: m.q('#mD').value, sampai: m.q('#mS').value, hari: hari, catatan: m.q('#mC').value }, { sesudah: [['jadwal.list', g], ['dash.data', {}], JP.sdKal()] }).then(function (r) { JP.UI.toast(r.dibuat + ' jadwal dibuat.', 'ok'); m.tutup(); JP.Router.render('pengguna', {}); }, JP.UI.galat)); };
  }
  JP.Router.daftar('pengguna', {
    judul: 'Pengguna & Jadwal', muat: function () { var st = JP.HST.pengguna || {}, g = bulanGrid(st.bulan || JP.tgl.awalBulan(JP.hariIni())); return [['user.list', {}], ['jadwal.list', g]]; },
    render: function (ctx) {
      var st = ctx.st; st.tab = st.tab || 'user'; st.bulan = st.bulan || JP.tgl.awalBulan(JP.hariIni());
      var g = bulanGrid(st.bulan);
      return Promise.all([JP.Q('user.list', {}), JP.Q('jadwal.list', g)]).then(function (r) {
        if (ctx.basi()) return; var us = r[0].users, jd = r[1];
        var tU = new JP.Tabel({ ukuran: 12, rows: us, cariTeks: 'Cari nama atau username…', kolom: [{ k: 'nama', j: 'Nama' }, { k: 'username', j: 'Username' }, { k: 'peran', j: 'Peran', fmt: function (x) { return JP.badge('Lainnya', x.peran, 'user'); } }, { k: 'email', j: 'Email', fmt: function (x) { return h(x.email || '—'); } }, { k: 'status', j: 'Status', fmt: function (x) { return JP.badge(x.status === 'Aktif' ? 'ok' : 'warn', x.status, x.status === 'Aktif' ? 'check' : 'lock'); } }, { j: 'Aksi', urut: false, fmt: function (x) { return '<button class="btn sm" data-eu="' + h(x.id) + '">' + ik('edit', 'sm') + 'Ubah</button> <button class="btn sm" data-ru="' + h(x.id) + '">' + ik('key', 'sm') + 'Reset PIN</button>'; } }] });
        function kal() {
          var cells = '', t = JP.hariIni(), bln = st.bulan.slice(0, 7);
          ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].forEach(function (x) { cells += '<div class="h">' + x + '</div>'; });
          for (var i = 0; i < 42; i++) { var tg = JP.tgl.tambah(g.dari, i), ada = jd.rows.filter(function (x) { return x.tgl === tg; }); cells += '<button class="d ' + (tg.slice(0, 7) !== bln ? 'x ' : '') + (tg === t ? 't' : '') + '" data-tg="' + tg + '" aria-label="' + JP.tgl.panjang(tg) + '"><b>' + (+tg.slice(8)) + '</b>' + ada.slice(0, 2).map(function (x) { return '<span>' + h(x.nama.split(' ')[0]) + '</span>'; }).join('') + (ada.length > 2 ? '<span>+' + (ada.length - 2) + '</span>' : '') + '</button>'; }
          return '<div class="card-top"><div style="display:flex;gap:8px;align-items:center"><button class="icbtn" data-bln="-1" aria-label="Bulan sebelumnya">' + ik('chevL') + '</button><h2 style="min-width:170px;text-align:center">' + JP.BLN[+st.bulan.slice(5, 7) - 1] + ' ' + st.bulan.slice(0, 4) + '</h2><button class="icbtn" data-bln="1" aria-label="Bulan berikutnya">' + ik('chevR') + '</button></div><button class="btn" id="jdM">' + ik('calendar') + 'Isi massal</button></div><div class="cal">' + cells + '</div>';
        }
        function badan() { return st.tab === 'user' ? '<div class="tools"><button class="btn pri" id="usT">' + ik('plus') + 'Tambah Pengguna</button></div>' + tU.html() : '<div class="card">' + kal() + '</div>'; }
        ctx.el.innerHTML = '<div class="card-top"><div><h2 style="font-size:22px">Pengguna & Jadwal Piket</h2><span class="muted">' + us.length + ' pengguna terdaftar</span></div></div><div class="tabs"><button data-tab="user" class="' + (st.tab === 'user' ? 'on' : '') + '">Pengguna</button><button data-tab="jadwal" class="' + (st.tab === 'jadwal' ? 'on' : '') + '">Jadwal Piket</button></div><div id="pgBody">' + badan() + '</div>';
        tU.ikat(ctx.el); var E = function (s) { return JP.$(s, ctx.el); };
        function pasang() { if (E('#usT')) E('#usT').onclick = function () { formUser(ctx); }; if (E('#jdM')) E('#jdM').onclick = function () { modalMassal(ctx, jd, g); }; }
        pasang();
        ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); JP.$$('.tabs [data-tab]', ctx.el).forEach(function (x) { x.classList.toggle('on', x === b); }); E('#pgBody').innerHTML = badan(); pasang(); });
        ctx.on('click', '[data-eu]', function (e, b) { formUser(ctx, us.filter(function (x) { return x.id === b.getAttribute('data-eu'); })[0]); });
        ctx.on('click', '[data-ru]', function (e, b) { var u = us.filter(function (x) { return x.id === b.getAttribute('data-ru'); })[0]; JP.UI.konfirmasi('Reset PIN untuk ' + u.nama + '? PIN lama tidak berlaku lagi.', { ya: 'Reset PIN' }).then(function (y) { if (y) JP.T('user.reset_pin', { id: u.id }).then(function (r) { tampilPin(u.nama, r.pin); }, JP.UI.galat); }); });
        ctx.on('click', '[data-bln]', function (e, b) { var d = new Date(st.bulan + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + +b.getAttribute('data-bln')); st.bulan = d.toISOString().slice(0, 10); JP.Router.render('pengguna', {}); });
        ctx.on('click', '[data-tg]', function (e, b) { modalHari(ctx, b.getAttribute('data-tg'), jd, g); });
      });
    }
  });

  /* =================== PENGATURAN =================== */
  /* ---- Logo, gambar sekolah, kop surat (Superadmin) ---- */
  var ASET = [
    ['logo', 'Logo Sekolah', 'Logo persegi atau transparan (PNG/JPG). Tampil di menu samping, halaman masuk, dan laporan bila tidak ada kop surat.', { dim: 512, byte: 350000, png: true }],
    ['gambar', 'Gambar Sekolah', 'Foto gedung atau kegiatan sekolah (JPG/PNG, disarankan 16:9, minimal 1200 px). Tampil di banner dashboard.', { dim: 1600, byte: 900000 }],
    ['login', 'Latar Halaman Login', 'Foto latar halaman masuk (JPG/PNG, disarankan 16:9, minimal 1600 px). Bila kosong, memakai Gambar Sekolah.', { dim: 1800, byte: 900000 }],
    ['kop', 'Contoh Kop Surat', 'Gambar kop surat sekolah selebar halaman (PNG/JPG, minimal 1200 px). Dipakai di atas laporan PDF dan email rekap harian.', { dim: 1800, byte: 900000, png: true }]
  ];
  function tileAset(ctx, a) {
    var b = JP.Sesi.boot.branding, id = b[a[0]], src = (ctx.pv && ctx.pv[a[0]]) || (id ? JP.aset(id, a[0] === 'logo' ? 400 : 1200) : ''), pakaiGambar = a[0] === 'login' && !id && b.gambar;
    if (pakaiGambar) src = (ctx.pv && ctx.pv.gambar) || JP.aset(b.gambar, 1200);
    return '<div class="aset" data-jenis="' + a[0] + '"><div class="aset-pv ' + a[0] + '">' + (src ? '<img data-fb="aset" alt="' + h(a[1]) + '" src="' + h(src) + '">' : JP.ik('image', 'lg')) + '</div><div><b>' + a[1] + '</b><p class="tiny" style="margin-top:4px">' + a[2] + '</p>' + (pakaiGambar ? '<p class="tiny" style="margin-top:4px;color:var(--warn)">Saat ini memakai Gambar Sekolah.</p>' : '') + '</div><div class="btns"><button class="btn sm pri" data-up>' + JP.ik('upload', 'sm') + (id ? 'Ganti' : 'Unggah') + '</button>' + (a[0] === 'kop' && id ? '<button class="btn sm" data-pvkop>' + JP.ik('eye', 'sm') + 'Pratinjau laporan</button>' : '') + (id ? '<button class="btn sm bad" data-hps aria-label="Hapus ' + h(a[1]) + '">' + JP.ik('trash', 'sm') + '</button>' : '') + '</div></div>';
  }
  function kartuAset(ctx) { ctx.pv = ctx.st.pv = ctx.st.pv || {}; return '<div class="card mb" id="cAset"><div class="card-top"><h2>Logo, Gambar &amp; Kop Surat</h2></div><div class="aset-grid">' + ASET.map(function (a) { return tileAset(ctx, a); }).join('') + '</div><div class="lat-wrap"><div class="lat-pv" id="latPv" aria-hidden="true"><div class="lb"></div><div class="lk">Halaman masuk</div></div><div><label class="lbl" for="latOp">Kepekatan foto latar halaman login: <b id="latVal">' + ctx.opas + '%</b></label><input type="range" id="latOp" min="0" max="100" step="5" value="' + ctx.opas + '" aria-describedby="latKet"><p class="tiny" id="latKet">0% = tanpa foto (polos) · 100% = foto paling jelas. Kartu login tetap terbaca di semua pengaturan. Hanya Superadmin yang dapat mengubahnya.</p><p class="tiny" id="latTanpa" style="color:var(--warn);margin-top:4px" hidden>Belum ada foto: unggah Latar Halaman Login atau Gambar Sekolah.</p><div class="btns" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sm pri" id="latSimpan">' + JP.ik('check', 'sm') + 'Simpan kepekatan</button><button class="btn sm" id="latReset">Kembalikan 40%</button></div></div></div><p class="tiny" style="margin-top:12px">Gambar diperkecil otomatis sebelum diunggah. Tersimpan di folder Google Drive <b>Aset Sekolah</b>.</p></div>'; }
  function pratinjauKop() {
    var b = JP.Sesi.boot.branding, kop = { nama: b.nama, alamat: '', tahun: b.tahun, logoId: b.logo, kopId: b.kop };
    JP.UI.modal('Pratinjau kop pada laporan', '<div style="background:#fff;color:#111;padding:18px;border-radius:10px;font:12px/1.4 Arial,sans-serif;overflow:auto">' + JP.kopHtml(kop) + '<h3 style="margin:6px 0">Laporan Piket — contoh</h3><table style="width:100%;border-collapse:collapse"><tr style="background:#e8eefc"><th style="border:1px solid #444;padding:4px 6px;text-align:left">Tanggal</th><th style="border:1px solid #444;padding:4px 6px;text-align:left">Kelas</th><th style="border:1px solid #444;padding:4px 6px;text-align:left">Nama</th><th style="border:1px solid #444;padding:4px 6px;text-align:left">Status</th></tr><tr><td style="border:1px solid #444;padding:4px 6px">19 Des 2026</td><td style="border:1px solid #444;padding:4px 6px">X-1</td><td style="border:1px solid #444;padding:4px 6px">Contoh Siswa</td><td style="border:1px solid #444;padding:4px 6px">Sakit</td></tr></table></div>', { lebar: true, aksi: '<button class="btn pri" data-tutup>Tutup</button>' });
  }
  function pasangAset(ctx) {
    var segar = function (jenis) { var a = ASET.filter(function (x) { return x[0] === jenis; })[0], el = JP.$('.aset[data-jenis="' + jenis + '"]', ctx.el); if (el) el.outerHTML = tileAset(ctx, a); };
    ctx.on('click', '.aset [data-up]', function (e, btn) {
      var jenis = btn.closest('.aset').getAttribute('data-jenis'), a = ASET.filter(function (x) { return x[0] === jenis; })[0], f = document.createElement('input'); f.type = 'file'; f.accept = 'image/png,image/jpeg,image/webp';
      f.onchange = function () {
        if (!f.files[0]) return; btn.classList.add('load'); btn.disabled = true;
        JP.berkas.kompres(f.files[0], a[3].dim, a[3].byte, { png: a[3].png, hanyaGambar: true }).then(function (x) {
          return JP.T('brand.simpan', { jenis: jenis, mime: x.mime, b64: x.b64 }, { bukanTulis: false, sesudah: [['auth.boot', {}], ['pub.brand', {}]] }).then(function () { ctx.pv[jenis] = x.preview; JP.UI.toast(a[1] + ' tersimpan.', 'ok'); segar(jenis); if (jenis === 'gambar' || jenis === 'login') { segar('login'); gambarLat(); } });
        }).catch(function (er) { btn.classList.remove('load'); btn.disabled = false; JP.UI.galat(er); });
      }; f.click();
    });
    ctx.on('click', '.aset [data-hps]', function (e, btn) {
      var jenis = btn.closest('.aset').getAttribute('data-jenis'), a = ASET.filter(function (x) { return x[0] === jenis; })[0];
      JP.UI.konfirmasi('Hapus ' + a[1].toLowerCase() + '? Tampilan kembali ke bawaan.', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) JP.T('brand.hapus', { jenis: jenis }, { sesudah: [['auth.boot', {}], ['pub.brand', {}]] }).then(function () { delete ctx.pv[jenis]; JP.UI.toast(a[1] + ' dihapus.', 'ok'); segar(jenis); if (jenis === 'gambar' || jenis === 'login') { segar('login'); gambarLat(); } }, JP.UI.galat); });
    });
    function srcLatar() { var b = JP.Sesi.boot.branding; return ctx.pv.login || (b.login ? JP.aset(b.login, 900) : (ctx.pv.gambar || (b.gambar ? JP.aset(b.gambar, 900) : ''))); }
    function gambarLat() {
      var sl = JP.$('#latOp', ctx.el); if (!sl) return; var v = +sl.value, src = srcLatar(), lb = JP.$('#latPv .lb', ctx.el);
      lb.style.backgroundImage = src ? 'url("' + src + '")' : 'none'; lb.style.opacity = v / 100; JP.$('#latVal', ctx.el).textContent = v + '%'; JP.$('#latTanpa', ctx.el).hidden = !!src;
    }
    gambarLat(); ctx.el.addEventListener('input', function (e) { if (e.target.id === 'latOp') gambarLat(); });
    ctx.on('click', '#latReset', function () { JP.$('#latOp', ctx.el).value = 40; gambarLat(); });
    ctx.on('click', '#latSimpan', function (e, btn) {
      var v = String(JP.$('#latOp', ctx.el).value);
      JP.UI.sibuk(btn, JP.T('set.simpan', { nilai: { LOGIN_OPASITAS: v } }, { sesudah: [['set.get', {}], ['auth.boot', {}], ['pub.brand', {}]] }).then(function () { JP.UI.toast('Kepekatan latar login disimpan: ' + v + '%.', 'ok'); }, JP.UI.galat));
    });
    ctx.on('click', '.aset [data-pvkop]', pratinjauKop);
  }
  JP.Router.daftar('pengaturan', {
    judul: 'Pengaturan', tanpaDiam: true, muat: function () { return [['set.get', {}]].concat(JP.Sesi.me && JP.Sesi.me.peran === 'Superadmin' ? [['log.list', {}]] : []); },
    render: function (ctx) {
      var sa = JP.Sesi.me.peran === 'Superadmin';
      return Promise.all(JP.Halaman.pengaturan.muat().map(function (x) { return JP.Q(x[0], x[1]); })).then(function (r) {
        if (ctx.basi()) return; var v = r[0].nilai, log = r[1];
        var f = function (k, lbl, tipe, ket) { return '<div class="field"><label class="lbl" for="p_' + k + '">' + lbl + '</label><input class="inp" id="p_' + k + '" data-k="' + k + '" type="' + (tipe || 'text') + '" value="' + h(v[k]) + '">' + (ket ? '<span class="tiny">' + ket + '</span>' : '') + '</div>'; };
        var kartu = function (id, jud, isi) { return '<div class="card mb" id="' + id + '"><div class="card-top"><h2>' + jud + '</h2><button class="btn pri sm" data-simpan="' + id + '">' + ik('check', 'sm') + 'Simpan</button></div>' + isi + '</div>'; };
        var o = '<div class="card-top"><div><h2 style="font-size:22px">Pengaturan</h2><span class="muted">' + (sa ? 'Identitas, operasional, dan pemeliharaan sistem' : 'Pengumuman untuk seluruh pengguna') + '</span></div></div>';
        ctx.opas = parseInt(v.LOGIN_OPASITAS, 10); if (isNaN(ctx.opas)) ctx.opas = 40;
        if (sa) o += kartuAset(ctx);
        if (sa) o += kartu('cIdent', 'Identitas Sekolah', '<div class="row">' + f('NAMA_SEKOLAH', 'Nama sekolah') + f('TAHUN_AJARAN', 'Tahun ajaran') + '</div>' + f('ALAMAT_SEKOLAH', 'Alamat (kop laporan)') + '<div class="row">' + f('NAMA_KEPSEK', 'Nama Kepala Sekolah (tanda tangan)') + f('EMAIL_KEPSEK', 'Email Kepala Sekolah (rekap harian)', 'email') + '</div>') +
          kartu('cOps', 'Operasional', '<div class="row">' + f('JAM_REKAP', 'Jam kirim rekap otomatis (0–23)', 'number') + f('KUNCI_HARI', 'Data terkunci setelah (hari)', 'number', '0 = hanya hari ini yang bisa diedit guru piket') + f('AMBANG_SERING', 'Ambang siswa sering tidak hadir', 'number') + f('IDLE_MENIT', 'Keluar otomatis (menit idle)', 'number') + '</div>');
        o += kartu('cPeng', 'Pengumuman (ticker dashboard)', '<div class="field"><label class="lbl" for="p_PENGUMUMAN">Satu pengumuman per baris</label><textarea class="inp" id="p_PENGUMUMAN" data-k="PENGUMUMAN" rows="4">' + h((v.PENGUMUMAN || '').split('|').map(function (x) { return x.trim(); }).join('\n')) + '</textarea></div>');
        if (sa) {
          o += '<div class="card mb"><div class="card-top"><h2>Pemeliharaan</h2></div><p class="muted" style="margin-bottom:12px">Gunakan bila Anda mengedit data langsung di Google Sheets agar tampilan aplikasi segera menyesuaikan.</p><button class="btn" id="pgCache">' + ik('refresh') + 'Segarkan cache server</button></div>';
          var tL = new JP.Tabel({ ukuran: 12, rows: log.rows, cariTeks: 'Cari aksi, pengguna, data…', kolom: [{ k: 'waktu', j: 'Waktu' }, { k: 'user', j: 'Pengguna' }, { k: 'aksi', j: 'Aksi' }, { k: 'data', j: 'Data' }, { j: 'Perubahan', v: function (r) { return r.lama + ' ' + r.baru; }, fmt: function (r) { return r.lama || r.baru ? '<span class="tiny">' + h(r.lama) + (r.lama && r.baru ? ' → ' : '') + h(r.baru) + '</span>' : ''; } }] });
          o += '<div class="card"><div class="card-top"><h2>Log Aktivitas</h2><span class="tiny">400 catatan terakhir</span></div>' + tL.html() + '</div>'; ctx.tL = tL;
        }
        ctx.el.innerHTML = o; if (ctx.tL) ctx.tL.ikat(ctx.el); if (sa) pasangAset(ctx);
        ctx.on('click', '[data-simpan]', function (e, b) {
          var kar = JP.$('#' + b.getAttribute('data-simpan'), ctx.el), nilai = {};
          JP.$$('[data-k]', kar).forEach(function (i) { var k = i.getAttribute('data-k'); nilai[k] = k === 'PENGUMUMAN' ? i.value.split('\n').map(function (x) { return x.trim().replace(/\|/g, '/'); }).filter(Boolean).join(' | ') : i.value.trim(); });
          JP.UI.sibuk(b, JP.T('set.simpan', { nilai: nilai }, { sesudah: [['set.get', {}], ['auth.boot', {}]] }).then(function (r) { JP.UI.toast(r.diubah ? 'Pengaturan disimpan.' : 'Tidak ada perubahan.', 'ok'); }, JP.UI.galat));
        });
        if (JP.$('#pgCache', ctx.el)) JP.$('#pgCache', ctx.el).onclick = function (e) { JP.UI.sibuk(e.currentTarget, JP.T('sys.bersihkan', {}).then(function () { JP.Data.hapusSemua(); JP.UI.toast('Cache dibersihkan. Memuat ulang data…', 'ok'); setTimeout(function () { location.reload(); }, 700); }, JP.UI.galat)); };
      });
    }
  });
})();
