/* util.js — grafik SVG buatan sendiri, komponen tabel, penulis .xlsx, cetak PDF, kompres foto. Tanpa pustaka luar. */
(function () {
  var JP = window.JP, h = JP.h, nid = 0;
  /* ---------- Grafik ---------- */
  var C = JP.Chart = {
    donut: function (items, o) {
      o = o || {}; var S = 200, r = 78, sw = 28, cx = 100, cy = 100, circ = 2 * Math.PI * r, tot = items.reduce(function (a, i) { return a + i.v; }, 0), off = 0, out = '';
      out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke-width="' + sw + '" style="stroke:var(--surf3)"/>';
      if (tot > 0) items.forEach(function (i) { if (!i.v) return; var len = i.v / tot * circ; out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke-width="' + sw + '" style="stroke:' + i.c + '" stroke-dasharray="' + Math.max(0, len - 3) + ' ' + (circ - len + 3) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"><title>' + h(i.l) + ': ' + i.v + '</title></circle>'; off += len; });
      return '<svg viewBox="0 0 ' + S + ' ' + S + '" width="' + (o.size || 200) + '" height="' + (o.size || 200) + '" role="img" aria-label="' + h(o.label || 'Grafik donat') + '">' + out + '</svg>';
    },
    bars: function (items, o) {
      o = o || {}; var n = items.length || 1, VW = Math.max(560, 64 + n * 44), slot = (VW - 64) / n, bw = Math.min(34, slot * 0.55), H = o.h || 260, pt = 24, pb = 36, ph = H - pt - pb, id = 'bg' + (++nid), out = '';
      var max = Math.max(4, Math.max.apply(null, items.map(function (i) { return i.v; }).concat([0]))); max = Math.ceil(max / 4) * 4;
      out += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:#8b5cf6"/><stop offset="1" style="stop-color:#4d8eff"/></linearGradient></defs>';
      for (var g = 0; g <= 4; g++) { var y = pt + ph - ph * g / 4; out += '<line x1="38" x2="' + (VW - 8) + '" y1="' + y + '" y2="' + y + '" style="stroke:var(--line)" stroke-dasharray="3 4"/><text x="32" y="' + (y + 4) + '" text-anchor="end" font-size="11" style="fill:var(--tx3)">' + Math.round(max * g / 4) + '</text>'; }
      items.forEach(function (i, k) { var x = 48 + k * slot + (slot - bw) / 2, bh = i.v / max * ph, y = pt + ph - bh; out += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(bh, i.v ? 3 : 0) + '" rx="6" fill="url(#' + id + ')"><title>' + h(i.l) + ': ' + i.v + '</title></rect>' + (i.v ? '<text x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="11" font-weight="700" style="fill:var(--tx)">' + i.v + '</text>' : '') + '<text x="' + (x + bw / 2) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11" style="fill:var(--tx2)">' + h(i.l) + '</text>'; });
      // ukuran dibatasi: tidak pernah diregangkan melebihi ±1,2× ukuran aslinya, agar angka & batang tetap proporsional di layar lebar
      return '<svg viewBox="0 0 ' + VW + ' ' + H + '" role="img" aria-label="' + h(o.label || 'Grafik batang') + '" style="min-width:520px;max-width:' + Math.round(VW * 1.2) + 'px">' + out + '</svg>';
    },
    area: function (pts, o) {
      o = o || {}; var W = o.w || 520, H = o.h || 200, pl = 30, pr = 10, pt = 14, pb = 28, n = pts.length, max = Math.max(4, Math.max.apply(null, pts.map(function (p) { return p.v; }).concat([0]))), id = 'ag' + (++nid), out = '';
      max = Math.ceil(max / 4) * 4; var X = function (i) { return pl + (n < 2 ? 0 : i * (W - pl - pr) / (n - 1)); }, Y = function (v) { return pt + (H - pt - pb) * (1 - v / max); };
      out += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:#4d8eff;stop-opacity:.45"/><stop offset="1" style="stop-color:#4d8eff;stop-opacity:0"/></linearGradient></defs>';
      for (var g = 0; g <= 4; g++) { var y = Y(max * g / 4); out += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" style="stroke:var(--line)" stroke-dasharray="3 4"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" style="fill:var(--tx3)">' + Math.round(max * g / 4) + '</text>'; }
      if (n) {
        var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join(' ');
        out += '<path d="' + d + ' L' + X(n - 1) + ' ' + (H - pb) + ' L' + X(0) + ' ' + (H - pb) + 'Z" fill="url(#' + id + ')"/><path d="' + d + '" fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" style="stroke:var(--pri)"/>';
        var step = Math.max(1, Math.ceil(n / 5)); pts.forEach(function (p, i) { if (i % step === 0 || i === n - 1) out += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" style="fill:var(--tx2)">' + h(p.l) + '</text>'; out += '<circle cx="' + X(i) + '" cy="' + Y(p.v) + '" r="9" fill="transparent"><title>' + h(p.l) + ': ' + p.v + '</title></circle>'; });
      }
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + h(o.label || 'Grafik garis') + '" style="max-width:' + Math.round(W * 1.25) + 'px;display:block;margin:0 auto">' + out + '</svg>';
    },
    spark: function (vals, warna) {
      var n = vals.length, max = Math.max.apply(null, vals.concat([1])), min = Math.min.apply(null, vals.concat([0])), r = max - min || 1;
      var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + (i * 90 / Math.max(1, n - 1)).toFixed(1) + ' ' + (30 - (v - min) / r * 26).toFixed(1); }).join(' ');
      return '<svg viewBox="0 0 90 34" class="spk" aria-hidden="true"><path d="' + d + '" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="stroke:' + warna + '"/></svg>';
    }
  };

  /* ---------- Tabel (cari, urut, paginasi) ---------- */
  JP.Tabel = function (cfg) { this.cfg = cfg; this.s = { q: '', sort: cfg.sort == null ? -1 : cfg.sort, dir: cfg.dir || 1, page: 0 }; this.id = 'tb' + (++nid); };
  JP.Tabel.prototype = {
    teks: function (r, c) { var v = c.v ? c.v(r) : r[c.k]; return v == null ? '' : v; },
    saring: function () {
      var t = this, q = this.s.q.toLowerCase(), k = this.cfg.kolom, rows = this.cfg.rows.filter(function (r) { return !q || k.some(function (c) { return String(t.teks(r, c)).toLowerCase().indexOf(q) >= 0; }); });
      if (this.s.sort >= 0) { var c = k[this.s.sort], d = this.s.dir; rows = rows.slice().sort(function (a, b) { var x = t.teks(a, c), y = t.teks(b, c); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id')) * d; }); }
      return rows;
    },
    isi: function () {
      var t = this, c = this.cfg, rows = this.saring(), uk = c.ukuran || 15, hal = Math.max(0, Math.min(this.s.page, Math.ceil(rows.length / uk) - 1)); this.s.page = hal;
      var tampil = rows.slice(hal * uk, hal * uk + uk), a = rows.length ? hal * uk + 1 : 0, b = Math.min(rows.length, hal * uk + uk);
      var th = c.kolom.map(function (k, i) { return '<th' + (k.urut === false ? '' : ' data-sort="' + i + '" aria-sort="' + (t.s.sort === i ? (t.s.dir > 0 ? 'ascending' : 'descending') : 'none') + '"') + '>' + h(k.j) + (t.s.sort === i ? (t.s.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('');
      var tb = tampil.map(function (r) { return '<tr>' + c.kolom.map(function (k) { return '<td' + (k.cls ? ' class="' + k.cls + '"' : '') + '>' + (k.fmt ? k.fmt(r) : h(r[k.k])) + '</td>'; }).join('') + '</tr>'; }).join('');
      return '<div class="tw"><table class="tbl"><thead><tr>' + th + '</tr></thead><tbody>' + (tb || '<tr><td colspan="' + c.kolom.length + '">' + JP.UI.kosong('info', c.kosong || 'Tidak ada data.') + '</td></tr>') + '</tbody></table></div>' +
        '<div class="pg"><span class="tiny">Menampilkan ' + a + '–' + b + ' dari ' + rows.length + '</span><span style="display:flex;gap:8px"><button class="btn sm" data-pg="-1" ' + (hal <= 0 ? 'disabled' : '') + '>' + JP.ik('chevL', 'sm') + ' Sebelumnya</button><button class="btn sm" data-pg="1" ' + (b >= rows.length ? 'disabled' : '') + '>Berikutnya ' + JP.ik('chevR', 'sm') + '</button></span></div>';
    },
    html: function () { return (this.cfg.cari === false ? '' : '<div class="tools"><input class="inp" data-q type="search" placeholder="' + h(this.cfg.cariTeks || 'Cari…') + '" value="' + h(this.s.q) + '" aria-label="Cari di tabel"></div>') + '<div data-tb="' + this.id + '">' + this.isi() + '</div>'; },
    ikat: function (root) {
      var t = this, box = function () { return root.querySelector('[data-tb="' + t.id + '"]'); }, seg = function () { var b = box(); if (b) b.innerHTML = t.isi(); };
      root.addEventListener('input', function (e) { var q = e.target.closest('[data-q]'); if (q && root.contains(q) && q.closest('.hal,#mroot') && (!q.closest('[data-tb]'))) { var own = q.parentNode.nextElementSibling; if (own && own.getAttribute('data-tb') === t.id) { t.s.q = q.value; t.s.page = 0; seg(); } } });
      root.addEventListener('click', function (e) {
        var b = box(); if (!b || !b.contains(e.target)) return;
        var th = e.target.closest('th[data-sort]'), pg = e.target.closest('[data-pg]');
        if (th) { var i = +th.getAttribute('data-sort'); if (t.s.sort === i) t.s.dir *= -1; else { t.s.sort = i; t.s.dir = 1; } seg(); }
        if (pg) { t.s.page += +pg.getAttribute('data-pg'); seg(); }
      });
    }
  };

  /* ---------- Penulis .xlsx (zip tanpa kompresi) ---------- */
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    files.forEach(function (f) {
      var nm = enc.encode(f.n), d = enc.encode(f.d), crc = crc32(d), sz = d.length, lh = new Uint8Array(30 + nm.length), v = new DataView(lh.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(12, 0x21, true); v.setUint32(14, crc, true); v.setUint32(18, sz, true); v.setUint32(22, sz, true); v.setUint16(26, nm.length, true); lh.set(nm, 30);
      var ch = new Uint8Array(46 + nm.length), c = new DataView(ch.buffer);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true); ch.set(nm, 46);
      parts.push(lh, d); cen.push(ch); off += lh.length + sz;
    });
    var cs = cen.reduce(function (a, x) { return a + x.length; }, 0), end = new Uint8Array(22), e = new DataView(end.buffer);
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function kol(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function x(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  JP.Xlsx = {
    blob: function (sheets) {
      var H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
      var files = [
        { n: '[Content_Types].xml', d: H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
        { n: '_rels/.rels', d: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
        { n: 'xl/workbook.xml', d: H + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + x(String(s.nama).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' },
        { n: 'xl/_rels/workbook.xml.rels', d: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
        { n: 'xl/styles.xml', d: H + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5EEFF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
      ];
      sheets.forEach(function (s, si) {
        var rows = [s.header].concat(s.rows), lebar = s.header.map(function (_, ci) { var m = 8; rows.forEach(function (r) { m = Math.max(m, Math.min(60, String(r[ci] == null ? '' : r[ci]).length + 2)); }); return m; });
        files.push({ n: 'xl/worksheets/sheet' + (si + 1) + '.xml', d: H + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + rows.map(function (r, ri) {
          return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) { var ref = kol(ci) + (ri + 1); if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (ri ? '' : ' s="1"') + '><v>' + v + '</v></c>'; return '<c r="' + ref + '" t="inlineStr"' + (ri ? '' : ' s="1"') + '><is><t xml:space="preserve">' + x(v == null ? '' : v) + '</t></is></c>'; }).join('') + '</row>';
        }).join('') + '</sheetData></worksheet>' });
      });
      return zip(files);
    },
    unduh: function (nama, sheets) { var b = this.blob(sheets), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  };

  /* ---------- Cetak / simpan PDF lewat dialog cetak peramban ---------- */
  JP.kopHtml = function (k) {                                  // kepala laporan: gambar kop bila ada, jika tidak logo + nama sekolah
    var kopU = k.kopUrl || (k.kopId ? JP.aset(k.kopId, 1600) : ''), logoU = k.logoUrl || (k.logoId ? JP.aset(k.logoId, 300) : '');
    if (kopU) return '<div style="margin-bottom:14px"><img src="' + h(kopU) + '" alt="Kop surat" data-fb="aset" style="width:100%;display:block"></div>';
    return '<div style="display:flex;align-items:center;justify-content:center;gap:14px;text-align:center;border-bottom:3px double #111;padding-bottom:8px;margin-bottom:14px">' + (logoU ? '<img src="' + h(logoU) + '" alt="Logo" data-fb="hide" style="height:60px;width:auto">' : '') + '<div><b style="font-size:17px;display:block">' + h(k.nama) + '</b>' + h(k.alamat || '') + '<br>Tahun Ajaran ' + h(k.tahun || '') + '</div></div>';
  };
  JP.cetak = function (judul, kop, isi) {
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    var d = f.contentWindow.document; d.open();
    d.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + h(judul) + '</title><style>@page{size:A4;margin:16mm}body{font:12px/1.4 Arial,sans-serif;color:#111}h2{font-size:15px;margin:10px 0}table{width:100%;border-collapse:collapse;margin-bottom:14px}th,td{border:1px solid #444;padding:5px 7px;text-align:left;vertical-align:top}th{background:#e8eefc}.ttd{margin-top:28px;display:flex;justify-content:flex-end}.ttd div{text-align:center;width:240px}</style></head><body>' + JP.kopHtml(kop) + '<h2>' + h(judul) + '</h2>' + isi + '<div class="ttd"><div>Kepala Sekolah<br><br><br><br><u>' + h(kop.kepsek || '……………………') + '</u></div></div></body></html>');
    d.close();
    var gambar = Array.prototype.slice.call(d.images || []), tunggu = Promise.all(gambar.map(function (im) { return im.complete ? 1 : new Promise(function (r) { im.onload = im.onerror = r; }); }));
    Promise.race([tunggu, new Promise(function (r) { setTimeout(r, 3500); })]).then(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { JP.UI.toast('Gagal membuka dialog cetak.', 'err'); } setTimeout(function () { f.remove(); }, 4000); });
  };
  JP.tabelHtml = function (header, rows) { return '<table><thead><tr>' + header.map(function (x) { return '<th>' + h(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + h(v) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + header.length + '">Tidak ada data.</td></tr>') + '</tbody></table>'; };

  /* ---------- Berkas: kompres foto, base64, tautan thumbnail Drive ---------- */
  /* Pilih berkas; kamera=true → langsung membuka kamera belakang (HP). Input ditempel ke halaman agar hasil kamera tidak hilang di sebagian ponsel. */
  JP.pilihBerkas = function (accept, kamera, cb) {
    var lama = JP.$('#jpPilih'); if (lama) lama.remove();
    var f = document.createElement('input'); f.type = 'file'; f.id = 'jpPilih'; f.hidden = true; f.accept = accept; if (kamera) f.setAttribute('capture', 'environment');
    f.onchange = function () { var x = f.files[0]; f.remove(); if (x) cb(x); };
    document.body.appendChild(f); f.click();
  };
  JP.berkas = {
    kompres: function (file, maksDim, maksByte, opt) {
      opt = opt || {};
      return new Promise(function (ok, gagal) {
        if (file.type === 'application/pdf') { if (opt.hanyaGambar) return gagal(new Error('Gunakan gambar PNG, JPG, atau WEBP.')); if (file.size > maksByte * 1.4) return gagal(new Error('PDF terlalu besar (maks ±1,4 MB).')); var fr = new FileReader(); fr.onload = function () { ok({ mime: 'application/pdf', b64: String(fr.result).split(',')[1], nama: file.name }); }; fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); }; return fr.readAsDataURL(file); }
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return gagal(new Error('Gunakan foto/gambar JPG, PNG, atau WEBP' + (opt.hanyaGambar ? '.' : ' atau PDF.')));
        var img = new Image(), u = URL.createObjectURL(file);
        img.onload = function () {
          URL.revokeObjectURL(u);
          var s0 = Math.min(1, maksDim / Math.max(img.width, img.height));
          function kanvas(s, png) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.width * s)); cv.height = Math.max(1, Math.round(img.height * s)); var c = cv.getContext('2d'); if (!png) { c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); } c.drawImage(img, 0, 0, cv.width, cv.height); return cv; }
          var d = null, mime = 'image/jpeg';
          if (opt.png && file.type === 'image/png') { var s = s0; for (var i = 0; i < 5; i++) { var t = kanvas(s, true).toDataURL('image/png'); if (t.length * 0.75 <= maksByte) { d = t; mime = 'image/png'; break; } s *= 0.8; } }   // PNG dipertahankan (transparansi), diperkecil bila perlu
          if (!d) { var cv = kanvas(s0, false), q = 0.85; do { d = cv.toDataURL('image/jpeg', q); q -= 0.1; } while (d.length * 0.75 > maksByte && q > 0.3); }
          if (d.length * 0.75 > maksByte * 1.4) return gagal(new Error('Gambar terlalu besar, coba gambar lain.'));
          ok({ mime: mime, b64: d.split(',')[1], nama: file.name, preview: d });
        };
        img.onerror = function () { URL.revokeObjectURL(u); gagal(new Error('Gambar tidak dapat dibaca.')); }; img.src = u;
      });
    },
    unggah: function (jenis, f) { return JP.T('berkas.unggah', { jenis: jenis, mime: f.mime, b64: f.b64 }, { bukanTulis: true }).then(function (r) { return r.url; }); },
    thumbId: function (id, w) { return /^[\w-]{10,}$/.test(id || '') ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + (w || 800) : ''; },
    thumb: function (url, w) { var m = /\/d\/([\w-]+)/.exec(url || '') || /[?&]id=([\w-]+)/.exec(url || ''); return m ? JP.berkas.thumbId(m[1], w) : ''; }
  };
  JP.pct = function (n) { return n == null ? '—' : (Math.round(n * 10) / 10).toFixed(1).replace('.', ',') + '%'; };
  JP.aset = function (id, w) { return JP.berkas.thumbId(id, w); };
  JP.badge = function (kelas, teks, ikon) { return '<span class="badge b-' + h(kelas) + '">' + (ikon ? JP.ik(ikon) : '') + h(teks == null ? kelas : teks) + '</span>'; };
  var IK_ST = { Sakit: 'heart', Izin: 'file', Alpa: 'x', Hadir: 'check' }, IK_KAT = { Disiplin: 'shield', Kesehatan: 'heart', Fasilitas: 'wrench', Lainnya: 'info' };
  JP.bStatus = function (s) { return JP.badge(s, s, IK_ST[s]); };
  JP.bKat = function (s) { return JP.badge(s, s, IK_KAT[s]); };
  JP.bTL = function (s) { return JP.badge(s, s, s === 'Selesai' ? 'check' : s === 'Diproses' ? 'clock' : 'alert'); };
  JP.opt = function (arr, sel, semua) { return (semua != null ? '<option value="">' + h(semua) + '</option>' : '') + arr.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + h(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + h(t) + '</option>'; }).join(''); };
  JP.kelasOpt = function (sel, semua) { return JP.opt(JP.Sesi.boot.kelas.map(function (k) { return [k.id, k.nama]; }), sel, semua); };
  JP.bisa = function (peran) { return peran.indexOf(JP.Sesi.me.peran) >= 0; };
})();
