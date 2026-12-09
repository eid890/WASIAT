/* Kwitansi Pembayaran Jasa -- penggambar PNG (kanvas) + bantalan tanda tangan.
 * Dipakai bersama oleh menu Bendahara (app.js) dan halaman tanda tangan penerima (/ttd).
 * Tanpa pustaka luar, kecuali QR (/surat/lib/qr.min.js) yang dimuat bila perlu. */
(function (G) {
  'use strict';
  var SERIF = '"Times New Roman","Liberation Serif","Noto Serif",Georgia,serif';
  var ARAB = '"Amiri","Noto Naskh Arabic","Traditional Arabic","Times New Roman",serif';
  var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  function rupiah(n) { return 'Rp' + (Number(n) || 0).toLocaleString('id-ID'); }
  function tglPanjang(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1] : String(s || ''); }
  function waktuPanjang(s) { var m = String(s || '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/); return m ? tglPanjang(m[1]) + ' pukul ' + m[2] + '.' + m[3] : String(s || ''); }
  function kodeTampil(k) { return String(k || '').replace(/^(.{4})(.{4})(.*)$/, '$1-$2-$3'); }
  function gambar(src) {
    return new Promise(function (res) { if (!src) return res(null); var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; });
  }
  var _qr = null;
  function muatQr() {
    if (G.QR && G.QR.dataUrl) return Promise.resolve(true);
    if (_qr) return _qr;
    _qr = new Promise(function (res) {
      var s = document.createElement('script'); s.src = '/surat/lib/qr.min.js';
      s.onload = function () { res(!!(G.QR && G.QR.dataUrl)); }; s.onerror = function () { _qr = null; res(false); };
      document.head.appendChild(s);
    });
    return _qr;
  }
  function bungkus(c, teks, lebar) {
    var kata = String(teks || '').split(/\s+/).filter(Boolean), baris = [], kini = '';
    kata.forEach(function (k) { var coba = kini ? kini + ' ' + k : k; if (kini && c.measureText(coba).width > lebar) { baris.push(kini); kini = k; } else kini = coba; });
    if (kini) baris.push(kini);
    return baris.length ? baris : [''];
  }

  /** d: {kop, logo, nomor, tanggal, penerima, keterangan, untuk, nominal, terbilang, metode, bendahara,
   *      ttdBendahara, ttdPenerima, status, ditandatanganiPada, kode, urlVerifikasi} -> Promise<dataURL PNG> */
  function gambarKwitansi(d) {
    var kop = d.kop || {};
    return Promise.all([gambar(d.logo || '/icon-512.png'), gambar(d.ttdBendahara), gambar(d.ttdPenerima), muatQr()]).then(function (h) {
      var logo = h[0], tB = h[1], tP = h[2];
      var qrSrc = h[3] && d.kode ? (function () { try { return G.QR.dataUrl(d.urlVerifikasi || (location.origin + '/surat/verifikasi.html?k=' + d.kode), 300, 1); } catch (e) { return ''; } })() : '';
      return gambar(qrSrc).then(function (qr) {
        var W = 1600, ML = 100, MR = 100, LB = W - ML - MR;
        var cv = document.createElement('canvas'); cv.width = W; cv.height = 2400;
        var c = cv.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, W, cv.height); c.fillStyle = '#000'; c.textBaseline = 'alphabetic';
        function teks(t, x, y, f, al, warna, arah) { c.save(); c.font = f; c.textAlign = al || 'left'; c.direction = arah || 'ltr'; c.fillStyle = warna || '#000'; c.fillText(t, x, y); c.restore(); }
        var y = 70;
        // ---- kop ----
        var kiri = String(kop.kopKiri || '').split(/\r?\n/), kanan = String(kop.kopKanan || '').split(/\r?\n/);
        var cx1 = ML + LB * 0.2, cx2 = ML + LB * 0.5, cx3 = ML + LB * 0.8;
        kiri.forEach(function (l, i) { teks(l, cx1, y + 38 + i * 40, 'bold 29px ' + SERIF, 'center'); });
        kanan.forEach(function (l, i) { teks(l, cx3, y + 40 + i * 48, 'bold 37px ' + ARAB, 'center', '#000', 'rtl'); });
        if (logo) { var lh = 165, lw = Math.min(lh * logo.width / logo.height, 230); c.drawImage(logo, cx2 - lw / 2, y - 10, lw, lh * (lw / (lh * logo.width / logo.height) || 1)); }
        y += 175;
        if (kop.kopBar) { c.fillStyle = kop.warnaKop || '#01B0F1'; c.fillRect(ML - 20, y, LB + 40, 44); teks(kop.kopBar, W / 2, y + 30, 'italic bold 21px Calibri,Arial,sans-serif', 'center', '#fff'); y += 54; }
        c.fillStyle = '#000'; c.fillRect(ML - 20, y, LB + 40, 6); c.fillRect(ML - 20, y + 10, LB + 40, 2); y += 72;
        // ---- judul ----
        var judul = 'KWITANSI PEMBAYARAN JASA';
        c.font = 'bold 46px ' + SERIF; var lj = c.measureText(judul).width;
        teks(judul, W / 2, y, 'bold 46px ' + SERIF, 'center'); c.fillRect(W / 2 - lj / 2, y + 8, lj, 3); y += 50;
        teks('Nomor: ' + (d.nomor || '-'), W / 2, y, '28px ' + SERIF, 'center'); y += 70;
        // ---- isian ----
        var U = 31, LH = 46, LK = 330, VX = ML + LK + 30, VW = W - MR - VX;
        function baris(label, nilai, gaya) {
          teks(label, ML, y, U + 'px ' + SERIF); teks(':', ML + LK, y, U + 'px ' + SERIF);
          c.font = (gaya || '') + U + 'px ' + SERIF;
          bungkus(c, nilai, VW).forEach(function (b, i) {
            if (i) y += LH;
            teks(b, VX, y, (gaya || '') + U + 'px ' + SERIF);
            c.save(); c.strokeStyle = '#777'; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(VX, y + 10); c.lineTo(W - MR, y + 10); c.stroke(); c.restore();
          });
          y += LH + 8;
        }
        baris('Telah terima dari', 'Bendahara ' + (kop.namaResmi || 'Pondok Pesantren Wihdatul Ummah Poso'));
        baris('Uang sejumlah', d.terbilang || '', 'italic ');
        baris('Untuk pembayaran', d.untuk || '');
        baris('Cara pembayaran', d.metode || 'Tunai');
        y += 48;
        // ---- nominal + cap ----
        var nom = rupiah(d.nominal) + ',-';
        c.font = 'bold 44px ' + SERIF; var nw = c.measureText(nom).width + 50;
        c.fillStyle = '#f1f1f1'; c.fillRect(ML, y - 50, nw, 72); c.lineWidth = 3; c.strokeStyle = '#000'; c.strokeRect(ML, y - 50, nw, 72);
        teks(nom, ML + 25, y + 4, 'bold 44px ' + SERIF);
        var cap = d.status === 'Dibatalkan' ? ['DIBATALKAN', '#b42318'] : (d.status === 'Sah' ? ['LUNAS', '#0a7d3e'] : ['BELUM DITANDATANGANI', '#64748b']);
        c.save(); c.translate(ML + nw + 60, y - 12); c.rotate(-0.12); c.font = 'bold 38px ' + SERIF; var cw = c.measureText(cap[0]).width + 34;
        c.strokeStyle = cap[1]; c.lineWidth = 4; c.strokeRect(0, -34, cw, 56); c.lineWidth = 1.5; c.strokeRect(5, -29, cw - 10, 46);
        c.fillStyle = cap[1]; c.fillText(cap[0], 17, 8); c.restore();
        y += 90;
        // ---- tanda tangan ----
        var kx = ML + LB * 0.22, kn = ML + LB * 0.78, TH = 175;
        teks((kop.kota || 'Poso') + ', ' + tglPanjang(d.tanggal), kn, y, U + 'px ' + SERIF, 'center');
        y += LH;
        teks('Yang menyerahkan,', kx, y, U + 'px ' + SERIF, 'center'); teks('Yang menerima,', kn, y, U + 'px ' + SERIF, 'center');
        y += LH - 6;
        teks('Bendahara', kx, y, U + 'px ' + SERIF, 'center'); if (d.keterangan) teks(d.keterangan, kn, y, U + 'px ' + SERIF, 'center');
        y += 14;
        function ttd(im, cx) { if (!im) return false; var h2 = TH, w2 = Math.min(460, h2 * im.width / im.height); if (w2 === 460) h2 = w2 * im.height / im.width; c.drawImage(im, cx - w2 / 2, y + (TH - h2) / 2, w2, h2); return true; }
        ttd(tB, kx);
        if (!ttd(tP, kn)) { c.save(); c.strokeStyle = '#94a3b8'; c.setLineDash([10, 8]); c.lineWidth = 2; c.strokeRect(kn - 210, y + 15, 420, TH - 30); c.restore(); teks('belum ditandatangani', kn, y + TH / 2 + 10, 'italic 24px ' + SERIF, 'center', '#94a3b8'); }
        y += TH + 30;
        function namaGaris(n, cx) { c.font = 'bold ' + U + 'px ' + SERIF; var w = c.measureText(n).width; teks(n, cx, y, 'bold ' + U + 'px ' + SERIF, 'center'); c.fillStyle = '#000'; c.fillRect(cx - w / 2, y + 7, w, 2.5); }
        namaGaris(d.bendahara || '', kx); namaGaris(d.penerima || '', kn);
        y += 60;
        // ---- QR & keterangan ----
        c.fillStyle = '#cbd5e1'; c.fillRect(ML, y, LB, 2); y += 26;
        var qs = 190, tx = ML;
        if (qr) { c.drawImage(qr, ML, y, qs, qs); tx = ML + qs + 30; }
        var ty = y + 36;
        teks('Verifikasi keaslian kwitansi', tx, ty, 'bold 27px ' + SERIF); ty += 38;
        teks('Pindai QR atau buka halaman verifikasi pondok.' + (d.kode ? '  Kode: ' + kodeTampil(d.kode) : ''), tx, ty, '24px ' + SERIF); ty += 36;
        var tanda = d.status === 'Sah' && d.ditandatanganiPada ? 'Ditandatangani secara elektronik oleh penerima pada ' + waktuPanjang(d.ditandatanganiPada) + '.' :
          (d.status === 'Dibatalkan' ? 'Kwitansi ini telah DIBATALKAN dan tidak berlaku.' : 'Menunggu tanda tangan elektronik penerima.');
        c.font = '24px ' + SERIF;
        bungkus(c, tanda, W - MR - tx).forEach(function (b) { teks(b, tx, ty, '24px ' + SERIF, 'left', d.status === 'Dibatalkan' ? '#b42318' : '#000'); ty += 32; });
        c.font = '21px ' + SERIF;
        bungkus(c, 'Kwitansi ini diterbitkan oleh sistem keuangan ' + (kop.namaResmi || 'pondok') + ' dan sah tanpa tanda tangan basah.', W - MR - tx).forEach(function (b) { teks(b, tx, ty, '21px ' + SERIF, 'left', '#475569'); ty += 28; });
        y = Math.max(y + qs, ty) + 50;
        var akhir = document.createElement('canvas'); akhir.width = W; akhir.height = Math.round(y);
        var a = akhir.getContext('2d'); a.fillStyle = '#fff'; a.fillRect(0, 0, W, y); a.drawImage(cv, 0, 0);
        a.strokeStyle = '#0b3a66'; a.lineWidth = 6; a.strokeRect(20, 20, W - 40, y - 40);
        return akhir.toDataURL('image/png');
      });
    });
  }

  /** Kwitansi RESMI (SPP & pemasukan lain dari menu Terima Pembayaran) sebagai PNG siap kirim ke WA.
   *  d: {kop, logo, nomor, tanggal, diterimaDari, terbilang, untuk, metode, nominal, penerima, status, kode, urlVerifikasi}
   *  -> Promise<dataURL PNG>. Isinya sama dengan PDF kwitansi resmi. */
  function gambarKwitansiResmi(d) {
    var kop = d.kop || {};
    return Promise.all([gambar(d.logo || '/icon-512.png'), muatQr()]).then(function (h) {
      var logo = h[0];
      var qrSrc = h[1] && d.kode ? (function () { try { return G.QR.dataUrl(d.urlVerifikasi || (location.origin + '/surat/verifikasi.html?k=' + d.kode), 300, 1); } catch (e) { return ''; } })() : '';
      return gambar(qrSrc).then(function (qr) {
        var W = 1600, ML = 100, MR = 100, LB = W - ML - MR;
        var cv = document.createElement('canvas'); cv.width = W; cv.height = 2400;
        var c = cv.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, W, cv.height); c.fillStyle = '#000'; c.textBaseline = 'alphabetic';
        function teks(t, x, y, f, al, warna, arah) { c.save(); c.font = f; c.textAlign = al || 'left'; c.direction = arah || 'ltr'; c.fillStyle = warna || '#000'; c.fillText(t, x, y); c.restore(); }
        var y = 70;
        // ---- kop ----
        var kiri = String(kop.kopKiri || '').split(/\r?\n/), kanan = String(kop.kopKanan || '').split(/\r?\n/);
        var cx1 = ML + LB * 0.2, cx2 = ML + LB * 0.5, cx3 = ML + LB * 0.8;
        kiri.forEach(function (l, i) { teks(l, cx1, y + 38 + i * 40, 'bold 29px ' + SERIF, 'center'); });
        kanan.forEach(function (l, i) { teks(l, cx3, y + 40 + i * 48, 'bold 37px ' + ARAB, 'center', '#000', 'rtl'); });
        if (logo) { var lh = 165, lw = Math.min(lh * logo.width / logo.height, 230), lh2 = lw * logo.height / logo.width; c.drawImage(logo, cx2 - lw / 2, y - 10 + (lh - lh2) / 2, lw, lh2); }
        y += 175;
        if (kop.kopBar) { c.fillStyle = kop.warnaKop || '#01B0F1'; c.fillRect(ML - 20, y, LB + 40, 44); teks(kop.kopBar, W / 2, y + 30, 'italic bold 21px Calibri,Arial,sans-serif', 'center', '#fff'); y += 54; }
        c.fillStyle = '#000'; c.fillRect(ML - 20, y, LB + 40, 6); c.fillRect(ML - 20, y + 10, LB + 40, 2); y += 72;
        // ---- judul ----
        var judul = 'KWITANSI';
        c.font = 'bold 50px ' + SERIF; var lj = c.measureText(judul).width + 12 * (judul.length - 1);
        c.save(); c.font = 'bold 50px ' + SERIF; c.textAlign = 'left'; c.fillStyle = '#000';
        var jx = W / 2 - lj / 2; judul.split('').forEach(function (ch) { c.fillText(ch, jx, y); jx += c.measureText(ch).width + 12; }); c.restore();
        c.fillRect(W / 2 - lj / 2, y + 8, lj, 3); y += 52;
        teks('Nomor: ' + (d.nomor || '-'), W / 2, y, '28px ' + SERIF, 'center'); y += 70;
        // ---- isian ----
        var U = 31, LH = 46, LK = 330, VX = ML + LK + 30, VW = W - MR - VX;
        function baris(label, nilai, gaya) {
          teks(label, ML, y, U + 'px ' + SERIF); teks(':', ML + LK, y, U + 'px ' + SERIF);
          c.font = (gaya || '') + U + 'px ' + SERIF;
          bungkus(c, nilai, VW).forEach(function (b, i) {
            if (i) y += LH;
            teks(b, VX, y, (gaya || '') + U + 'px ' + SERIF);
            c.save(); c.strokeStyle = '#777'; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(VX, y + 10); c.lineTo(W - MR, y + 10); c.stroke(); c.restore();
          });
          y += LH + 8;
        }
        baris('Telah terima dari', d.diterimaDari || '', 'bold ');
        baris('Uang sejumlah', d.terbilang || '', 'italic ');
        baris('Untuk pembayaran', d.untuk || '');
        baris('Cara bayar', d.metode || 'Tunai');
        y += 48;
        // ---- nominal + cap ----
        var nom = rupiah(d.nominal) + ',-';
        c.font = 'bold 44px ' + SERIF; var nw = c.measureText(nom).width + 50;
        c.fillStyle = '#f1f1f1'; c.fillRect(ML, y - 50, nw, 72); c.lineWidth = 3; c.strokeStyle = '#000'; c.strokeRect(ML, y - 50, nw, 72);
        teks(nom, ML + 25, y + 4, 'bold 44px ' + SERIF);
        var batal = d.status === 'Dibatalkan', cap = batal ? ['DIBATALKAN', '#b42318'] : ['LUNAS', '#0a7d3e'];
        c.save(); c.translate(ML + nw + 60, y - 12); c.rotate(-0.12); c.font = 'bold 40px ' + SERIF; var cw = c.measureText(cap[0]).width + 34;
        c.strokeStyle = cap[1]; c.lineWidth = 4; c.strokeRect(0, -34, cw, 56); c.lineWidth = 1.5; c.strokeRect(5, -29, cw - 10, 46);
        c.fillStyle = cap[1]; c.fillText(cap[0], 17, 9); c.restore();
        y += 90;
        // ---- QR (kiri) & penerima (kanan) ----
        var kn = ML + LB * 0.76, qs = 230, awal = y;
        teks((kop.kota || 'Poso') + ', ' + tglPanjang(d.tanggal), kn, y, U + 'px ' + SERIF, 'center'); y += LH;
        teks('Yang menerima,', kn, y, U + 'px ' + SERIF, 'center'); y += LH - 6;
        teks('Bendahara', kn, y, U + 'px ' + SERIF, 'center'); y += 150;
        c.font = 'bold ' + U + 'px ' + SERIF; var pw = c.measureText(d.penerima || '').width;
        teks(d.penerima || '', kn, y, 'bold ' + U + 'px ' + SERIF, 'center'); c.fillStyle = '#000'; c.fillRect(kn - pw / 2, y + 7, pw, 2.5);
        if (qr) {
          var qy = awal - 30; c.drawImage(qr, ML, qy, qs, qs);
          var tx = ML + qs + 24, tw = kn - 230 - tx, ty = qy + 40;
          c.font = 'bold 24px ' + SERIF; bungkus(c, 'Verifikasi keaslian kwitansi', tw).forEach(function (b) { teks(b, tx, ty, 'bold 24px ' + SERIF); ty += 32; });
          c.font = '22px ' + SERIF; bungkus(c, 'Pindai QR ini atau buka halaman verifikasi pondok.', tw).forEach(function (b) { teks(b, tx, ty, '22px ' + SERIF); ty += 30; });
          if (d.kode) { teks('Kode: ' + kodeTampil(d.kode), tx, ty + 4, 'bold 22px ' + SERIF); }
          y = Math.max(y, qy + qs);
        }
        y += 50;
        c.fillStyle = '#cbd5e1'; c.fillRect(ML, y, LB, 2); y += 40;
        var catatan = batal ? 'Kwitansi ini telah DIBATALKAN dan tidak berlaku.' :
          'Kwitansi ini diterbitkan oleh sistem keuangan ' + (kop.namaResmi || 'pondok') + ' dan sah tanpa tanda tangan basah. Keaslian dapat diperiksa melalui QR di atas.';
        c.font = '23px ' + SERIF;
        bungkus(c, catatan, LB).forEach(function (b) { teks(b, ML, y, '23px ' + SERIF, 'left', batal ? '#b42318' : '#475569'); y += 32; });
        y += 40;
        var akhir = document.createElement('canvas'); akhir.width = W; akhir.height = Math.round(y);
        var a = akhir.getContext('2d'); a.fillStyle = '#fff'; a.fillRect(0, 0, W, y); a.drawImage(cv, 0, 0);
        a.strokeStyle = '#0b3a66'; a.lineWidth = 6; a.strokeRect(20, 20, W - 40, y - 40);
        if (batal) { a.save(); a.translate(W / 2, y / 2); a.rotate(-0.35); a.font = 'bold 190px ' + SERIF; a.textAlign = 'center'; a.fillStyle = 'rgba(180,35,24,.16)'; a.fillText('DIBATALKAN', 0, 60); a.restore(); }
        return akhir.toDataURL('image/png');
      });
    });
  }

  /** Bantalan tanda tangan pada <canvas>. Mengembalikan {kosong(), hapus(), png()} */
  function bantalan(cv, opsi) {
    opsi = opsi || {};
    var c = cv.getContext('2d'), skala = Math.max(1, Math.min(3, G.devicePixelRatio || 1)), coret = [], kini = null, ada = false;
    function ukur() {
      var r = cv.getBoundingClientRect();
      cv.width = Math.round(r.width * skala); cv.height = Math.round(r.height * skala);
      c.setTransform(skala, 0, 0, skala, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = opsi.warna || '#0b1f4d';
      gambarUlang();
    }
    function gambarUlang() {
      c.clearRect(0, 0, cv.width, cv.height);
      coret.forEach(function (s) { garis(s); });
    }
    function garis(s) {
      if (s.length < 2) { c.beginPath(); c.arc(s[0].x, s[0].y, 1.6, 0, 7); c.fillStyle = c.strokeStyle; c.fill(); return; }
      for (var i = 1; i < s.length; i++) {
        var p0 = s[i - 1], p1 = s[i], v = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        c.lineWidth = Math.max(1.6, Math.min(3.6, 3.8 - v * 0.08));
        c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke();
      }
    }
    function titik(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } kini = [titik(e)]; coret.push(kini); ada = true; garis(kini); if (opsi.berubah) opsi.berubah(); });
    cv.addEventListener('pointermove', function (e) { if (!kini) return; e.preventDefault(); var p = titik(e), l = kini[kini.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) < 1.2) return; kini.push(p); garis(kini.slice(-2)); });
    function lepas() { kini = null; }
    cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas); cv.addEventListener('pointerleave', lepas);
    G.addEventListener('resize', function () { var s = coret.slice(); ukur(); coret = s; gambarUlang(); });
    ukur();
    return {
      kosong: function () { return !ada || coret.reduce(function (n, s) { return n + s.length; }, 0) < 8; },
      hapus: function () { coret = []; ada = false; gambarUlang(); if (opsi.berubah) opsi.berubah(); },
      // PNG transparan yang dipangkas ke area coretan
      png: function () {
        var minX = 1e9, minY = 1e9, maxX = -1, maxY = -1;
        coret.forEach(function (s) { s.forEach(function (p) { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }); });
        if (maxX < 0) return '';
        var pad = 12, k = 2, w = Math.ceil(maxX - minX + pad * 2), h = Math.ceil(maxY - minY + pad * 2);
        var o = document.createElement('canvas'); o.width = w * k; o.height = h * k;
        var x = o.getContext('2d'); x.setTransform(k, 0, 0, k, -(minX - pad) * k, -(minY - pad) * k);
        x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = opsi.warna || '#0b1f4d';
        var simpan = c; c = x; coret.forEach(function (s) { garis(s); }); c = simpan;
        return o.toDataURL('image/png');
      }
    };
  }
  /** Gambar unggahan (foto tanda tangan di kertas) -> PNG lebar maks 900 px */
  function kecilkanGambar(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { gambar(fr.result).then(function (im) {
        if (!im) return rej(new Error('Berkas bukan gambar.'));
        var k = Math.min(1, 900 / im.width), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        var c = cv.getContext('2d'); c.drawImage(im, 0, 0, cv.width, cv.height);
        // latar putih/terang dijadikan transparan supaya tidak menutupi kwitansi
        try { var d = c.getImageData(0, 0, cv.width, cv.height), a = d.data; for (var i = 0; i < a.length; i += 4) { if (a[i] > 205 && a[i + 1] > 205 && a[i + 2] > 205) a[i + 3] = 0; } c.putImageData(d, 0, 0); } catch (e) { }
        res(cv.toDataURL('image/png'));
      }); };
      fr.onerror = function () { rej(new Error('Gagal membaca berkas.')); };
      fr.readAsDataURL(file);
    });
  }
  G.KwitansiJasa = { gambar: gambarKwitansi, gambarResmi: gambarKwitansiResmi, bantalan: bantalan, kecilkanGambar: kecilkanGambar, rupiah: rupiah, tglPanjang: tglPanjang, waktuPanjang: waktuPanjang };
})(window);
