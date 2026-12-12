/* =====================================================================
 * WASIAT -- Mushaf Madinah (604 halaman, 15 baris)
 * Teks per baris disusun sendiri di layar (bukan gambar):
 *  - teks & huruf     : KFGQPC Uthmanic Script HAFS v18 (Kompleks Raja Fahd, Madinah)
 *  - tata letak       : zonetecde/mushaf-layout (cetakan 1405 H, 15 baris, posisi tiap kata)
 *  - terjemah         : Terjemahan Kementerian Agama RI
 * Data ada di /quran/ (h0..h30 = halaman, t0..t30 = terjemah, per 20 halaman),
 * disimpan service worker sehingga bisa dibuka tanpa internet setelah sekali dibuka.
 *
 * Pemakaian:  var m = MushafWU.pasang(elemen, {mode:'penuh'|'panel', halaman:1});
 *             m.ke(25); m.sorot([{s:2, a1:6, a2:16}]); m.lepas();
 * ===================================================================== */
(function(){
  'use strict';
  var BASE = '/quran/';
  var VER = 'v=1';
  var NAMA = ["Al-Fatihah", "Al-Baqarah", "Ali 'Imran", "An-Nisa", "Al-Ma'idah", "Al-An'am", "Al-A'raf", "Al-Anfal", "At-Taubah", "Yunus", "Hud", "Yusuf", "Ar-Ra'd", "Ibrahim", "Al-Hijr", "An-Nahl", "Al-Isra", "Al-Kahf", "Maryam", "Ta-Ha", "Al-Anbiya", "Al-Hajj", "Al-Mu'minun", "An-Nur", "Al-Furqan", "Asy-Syu'ara", "An-Naml", "Al-Qasas", "Al-'Ankabut", "Ar-Rum", "Luqman", "As-Sajdah", "Al-Ahzab", "Saba'", "Fatir", "Ya-Sin", "As-Saffat", "Sad", "Az-Zumar", "Gafir", "Fussilat", "Asy-Syura", "Az-Zukhruf", "Ad-Dukhan", "Al-Jasiyah", "Al-Ahqaf", "Muhammad", "Al-Fath", "Al-Hujurat", "Qaf", "Az-Zariyat", "At-Tur", "An-Najm", "Al-Qamar", "Ar-Rahman", "Al-Waqi'ah", "Al-Hadid", "Al-Mujadilah", "Al-Hasyr", "Al-Mumtahanah", "As-Saf", "Al-Jumu'ah", "Al-Munafiqun", "At-Tagabun", "At-Talaq", "At-Tahrim", "Al-Mulk", "Al-Qalam", "Al-Haqqah", "Al-Ma'arij", "Nuh", "Al-Jinn", "Al-Muzzammil", "Al-Muddassir", "Al-Qiyamah", "Al-Insan", "Al-Mursalat", "An-Naba", "An-Nazi'at", "'Abasa", "At-Takwir", "Al-Infitar", "Al-Mutaffifin", "Al-Insyiqaq", "Al-Buruj", "At-Tariq", "Al-A'la", "Al-Gasyiyah", "Al-Fajr", "Al-Balad", "Asy-Syams", "Al-Lail", "Ad-Duha", "Al-Insyirah", "At-Tin", "Al-'Alaq", "Al-Qadr", "Al-Bayyinah", "Az-Zalzalah", "Al-'Adiyat", "Al-Qari'ah", "At-Takasur", "Al-'Asr", "Al-Humazah", "Al-Fil", "Quraisy", "Al-Ma'un", "Al-Kausar", "Al-Kafirun", "An-Nasr", "Al-Masad", "Al-Ikhlas", "Al-Falaq", "An-Nas"];
  var AYAT = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
  var HAL_SURAH = [1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312, 322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, 467, 477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549, 551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, 582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, 598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604];
  var HAL_JUZ = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
  var BASMALAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
  var KUNCI_HAL = 'wasiatMushafHal';
  var KUNCI_ZOOM = 'wasiatMushafZoom';
  var KUNCI_TERJ = 'wasiatMushafTerj';

  var janjiHal = {}, janjiTerj = {};
  function potongan(p){ return Math.floor((p - 1) / 20); }
  function ambilJson(url){
    return fetch(url).then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function dataHal(p){
    var k = potongan(p);
    if (!janjiHal[k]) janjiHal[k] = ambilJson(BASE + 'h' + k + '.json?' + VER).catch(function(e){ delete janjiHal[k]; throw e; });
    return janjiHal[k].then(function(d){ return d.hal[String(p)]; });
  }
  function dataTerj(p){
    var k = potongan(p);
    if (!janjiTerj[k]) janjiTerj[k] = ambilJson(BASE + 't' + k + '.json?' + VER).catch(function(e){ delete janjiTerj[k]; throw e; });
    return janjiTerj[k];
  }
  function juzDariHal(p){ for (var j = 30; j >= 1; j--) if (p >= HAL_JUZ[j - 1]) return j; return 1; }
  function surahDariHal(p){ for (var s = 114; s >= 1; s--) if (p >= HAL_SURAH[s - 1]) return s; return 1; }
  function angkaArab(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function ambilLs(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : v; } catch(e){ return d; } }
  function taruhLs(k, v){ try { localStorage.setItem(k, v); } catch(e){} }

  var janjiHuruf = null;
  function siapkanGaya(){
    if (document.getElementById('gayaMushafWU')) return;
    var st = document.createElement('style'); st.id = 'gayaMushafWU';
    var S = function(sel){ return sel + ',#absensi-app ' + sel; };
    st.textContent =
      "@font-face{font-family:'WasiatHafs';src:url('" + BASE + "UthmanicHafs.woff2?" + VER + "') format('woff2');font-display:block}" +
      '.mwu{display:flex;flex-direction:column;height:100%;min-height:0;background:#fff}' +
      '.mwu-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;border-bottom:1px solid #e2e8f0;background:#f8fafc}' +
      // diawali #absensi-app juga supaya tidak tertimpa gaya umum tombol/kotak isian aplikasi
      S('.mwu .mwu-bar button') + '{margin:0;padding:7px 10px;font-size:13px;line-height:1.2;border-radius:8px;min-width:0;width:auto}' +
      S('.mwu .mwu-bar select') + '{margin:0;padding:6px;font-size:13px;width:auto;max-width:150px;height:auto}' +
      S('.mwu .mwu-nomor') + '{display:flex;align-items:center;gap:4px;margin:0;font-size:13px;color:#475569;font-weight:600}' +
      S('.mwu .mwu-nomor input') + '{margin:0;width:72px;padding:5px 4px;text-align:center;font-weight:700;font-size:16px;border:2px solid #0d9488;border-radius:8px}' +
      '.mwu-info{font-size:12px;color:#64748b;padding:4px 10px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;gap:8px}' +
      '.mwu-area{flex:1;min-height:0;overflow:auto;padding:10px;background:#eef2ee;touch-action:pan-y pinch-zoom}' +
      '.mwu-kertas{margin:0 auto;background:#fffdf4;border:1px solid #d8cfa3;border-radius:6px;box-shadow:0 1px 6px rgba(0,0,0,.08);padding:2.5% 4% 2%;box-sizing:border-box;max-width:none!important}' +
      '.mwu-kepala{display:flex;justify-content:space-between;font-size:11px;color:#8a7a3a;margin-bottom:4px;direction:ltr}' +
      '.mwu-hal{font-family:WasiatHafs,"Amiri Quran",serif;color:#111;margin:0 auto;max-width:none!important}' +
      '.mwu-hal.awal{display:flex;flex-direction:column;justify-content:center}' +
      '.mwu-b{display:flex;align-items:center;white-space:nowrap;max-width:none!important}' +
      '.mwu-t{justify-content:space-between}' +
      '.mwu-t.tengah,.mwu-hal.awal .mwu-t{justify-content:center;gap:.28em}' +
      '.mwu-w,.mwu-n{flex:none;max-width:none!important;border-radius:4px;transition:background .2s}' +
      '.mwu-n{color:#0f5f58}' +
      '.mwu-sur{justify-content:center;border:1px solid #b9a25a;border-radius:6px;background:linear-gradient(#f4edd3,#fbf7e7);color:#5b4a12;font-size:.82em}' +
      '.mwu-bas{justify-content:center}' +
      '.mwu-sorot{background:rgba(250,204,21,.45)}' +
      '.mwu-kaki{text-align:center;font-size:13px;color:#8a7a3a;margin-top:4px;font-family:WasiatHafs,serif}' +
      '.mwu-pesan{padding:30px 10px;text-align:center;color:#64748b;font-size:14px}' +
      '.mwu-terj{max-width:720px;margin:12px auto 0;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 12px;font-size:13.5px;line-height:1.6}' +
      '.mwu-terj p{margin:6px 0}.mwu-terj b{color:#0f766e}' +
      '.mwu.panel .mwu-bar{padding:6px}' + S('.mwu.panel .mwu-bar select') + '{max-width:120px}';
    document.head.appendChild(st);
  }
  function hurufSiap(){
    if (!janjiHuruf) {
      janjiHuruf = (document.fonts && document.fonts.load)
        ? document.fonts.load('24px WasiatHafs', 'بسم').catch(function(){})
        : Promise.resolve();
    }
    return janjiHuruf;
  }

  function htmlBaris(data, p){
    return data.map(function(L){
      if (L[0] === 'h') return '<div class="mwu-b mwu-sur" data-s="' + L[1] + '"><span>' + esc(L[2] || ('سورة ' + L[1])) + '</span></div>';
      if (L[0] === 'b') return '<div class="mwu-b mwu-bas"><span>' + BASMALAH + '</span></div>';
      return '<div class="mwu-b mwu-t">' + L[1].map(function(w){
        return '<span class="' + (w[3] ? 'mwu-n' : 'mwu-w') + '" data-s="' + w[0] + '" data-a="' + w[1] + '">' + esc(w[2]) + '</span>';
      }).join('') + '</div>';
    }).join('');
  }

  function pasang(el, opsi){
    opsi = opsi || {};
    siapkanGaya();
    var panel = opsi.mode === 'panel';
    var hal = Math.min(604, Math.max(1, Number(opsi.halaman) || Number(ambilLs(KUNCI_HAL, 1)) || 1));
    var zoom = Number(ambilLs(KUNCI_ZOOM, 1)) || 1;
    var terj = opsi.terjemah != null ? !!opsi.terjemah : (!panel && ambilLs(KUNCI_TERJ, '0') === '1');
    var sorotan = [];
    var dataSkrg = null, nomorMuat = 0, hidup = true;

    var opsiSurah = NAMA.map(function(n, i){ return '<option value="' + (i + 1) + '">' + (i + 1) + '. ' + esc(n) + '</option>'; }).join('');
    var opsiJuz = HAL_JUZ.map(function(h, i){ return '<option value="' + (i + 1) + '">Juz ' + (i + 1) + '</option>'; }).join('');
    el.innerHTML =
      '<div class="mwu' + (panel ? ' panel' : '') + '">' +
        '<div class="mwu-bar">' +
          '<button type="button" class="secondary mwu-lanjut" title="Halaman berikutnya">&#9664;</button>' +
          '<label class="mwu-nomor">Hal <input type="number" inputmode="numeric" min="1" max="604" class="mwu-no" value="' + hal + '"></label>' +
          '<button type="button" class="secondary mwu-mundur" title="Halaman sebelumnya">&#9654;</button>' +
          '<select class="mwu-surah" title="Lompat ke surah"><option value="">Surah…</option>' + opsiSurah + '</select>' +
          '<select class="mwu-juz" title="Lompat ke juz"><option value="">Juz…</option>' + opsiJuz + '</select>' +
          '<button type="button" class="secondary mwu-kecil" title="Perkecil">A&minus;</button>' +
          '<button type="button" class="secondary mwu-besar" title="Perbesar">A+</button>' +
          '<button type="button" class="secondary mwu-tgterj" title="Tampilkan terjemah Kemenag">' + (terj ? 'Sembunyikan terjemah' : 'Terjemah') + '</button>' +
          (!panel ? '<button type="button" class="secondary mwu-offline" title="Unduh seluruh mushaf agar bisa dibuka tanpa internet">&#11015; Simpan offline</button>' : '') +
          (opsi.onTutup ? '<button type="button" class="secondary mwu-tutup" title="Tutup mushaf">&#10005;</button>' : '') +
        '</div>' +
        '<div class="mwu-info"><span class="mwu-ket"></span><span class="mwu-stat"></span></div>' +
        '<div class="mwu-area"><div class="mwu-kertas"><div class="mwu-pesan">Memuat mushaf…</div></div><div class="mwu-terj" style="display:none"></div></div>' +
      '</div>';
    var akar = el.querySelector('.mwu'), area = el.querySelector('.mwu-area'), kertas = el.querySelector('.mwu-kertas');
    var inNo = el.querySelector('.mwu-no'), selS = el.querySelector('.mwu-surah'), selJ = el.querySelector('.mwu-juz');
    var ket = el.querySelector('.mwu-ket'), stat = el.querySelector('.mwu-stat'), kotakTerj = el.querySelector('.mwu-terj');

    function terapkanSorot(){
      if (!sorotan.length) return;
      kertas.querySelectorAll('.mwu-w,.mwu-n').forEach(function(sp){
        var s = Number(sp.dataset.s), a = Number(sp.dataset.a);
        var kena = sorotan.some(function(r){ return r.s === s && a >= r.a1 && a <= r.a2; });
        sp.classList.toggle('mwu-sorot', kena);
      });
    }

    function tataLetak(){
      var halEl = kertas.querySelector('.mwu-hal'); if (!halEl || !hidup) return;
      var aw = Math.max(200, area.clientWidth - 22), ah = Math.max(200, area.clientHeight - 22);
      var Wp = panel ? Math.min(aw, ah / 1.72) : Math.min(aw, 640);
      // panel sempit (HP): pakai lebar penuh & gulir, supaya huruf tidak terlalu kecil
      var lebarPenuh = panel && aw < 560 && Wp < aw * 0.85;
      if (lebarPenuh) Wp = aw;
      Wp = Math.max(220, Math.min(aw * (zoom > 1 ? zoom : 1), Wp * zoom));
      for (var ulang = 0; ulang < 2; ulang++) {
        kertas.style.width = Wp + 'px';
        var W = Wp * 0.92;
        halEl.style.width = W + 'px';
        var F0 = W / 16; halEl.style.fontSize = F0 + 'px';
        var baris = Array.prototype.slice.call(halEl.querySelectorAll('.mwu-t'));
        baris.forEach(function(b){ b.classList.remove('tengah'); });
        var awal = halEl.classList.contains('awal');
        var lebar = baris.map(function(b){
          var t = 0, n = 0; Array.prototype.forEach.call(b.children, function(c){ t += c.getBoundingClientRect().width; n++; });
          return t + Math.max(0, n - 1) * F0 * 0.12;
        });
        var maks = Math.max.apply(null, lebar.concat([1]));
        var F = awal ? Math.min(W / 13, F0 * (W * 0.78) / maks) : F0 * (W * 0.965) / maks;
        F = Math.max(W / 24, Math.min(W / 11.5, F));
        halEl.style.fontSize = F + 'px';
        var tinggi = F * 1.92;
        halEl.querySelectorAll('.mwu-b').forEach(function(b){ b.style.height = tinggi + 'px'; });
        if (awal) halEl.style.minHeight = (tinggi * 15) + 'px'; else halEl.style.minHeight = '';
        baris.forEach(function(b, i){ if (!awal && lebar[i] * F / F0 < W * 0.5) b.classList.add('tengah'); });
        if (!panel || lebarPenuh || ulang) break;
        var hk = kertas.offsetHeight;
        if (hk <= ah + 2) break;
        Wp = Math.max(220, Wp * (ah / hk));
      }
    }

    function tampil(){
      if (!dataSkrg) return;
      var p = hal, s = surahDariHal(p), j = juzDariHal(p);
      var awal = p <= 2;
      kertas.innerHTML =
        '<div class="mwu-kepala"><span>Juz ' + j + '</span><span>' + esc(NAMA[s - 1]) + '</span></div>' +
        '<div class="mwu-hal' + (awal ? ' awal' : '') + '" dir="rtl" lang="ar">' + htmlBaris(dataSkrg, p) + '</div>' +
        '<div class="mwu-kaki">' + angkaArab(p) + '</div>';
      tataLetak();
      terapkanSorot();
      tampilTerj();
    }

    function tampilTerj(){
      if (!terj) { kotakTerj.style.display = 'none'; return; }
      kotakTerj.style.display = ''; kotakTerj.innerHTML = '<p class="mwu-pesan" style="padding:6px">Memuat terjemah…</p>';
      var p = hal, kunci = [], ada = {};
      (dataSkrg || []).forEach(function(L){ if (L[0] === 'x') L[1].forEach(function(w){ var k = w[0] + ':' + w[1]; if (!ada[k]) { ada[k] = 1; kunci.push(k); } }); });
      dataTerj(p).then(function(t){
        if (p !== hal) return;
        kotakTerj.innerHTML = '<div style="font-size:11.5px;color:#64748b">Terjemahan Kementerian Agama RI</div>' + kunci.map(function(k){
          var b = k.split(':');
          return '<p><b>' + esc(NAMA[b[0] - 1]) + ' ' + b[1] + '</b> &mdash; ' + esc(t[k] || '') + '</p>';
        }).join('');
      }).catch(function(){ if (p === hal) kotakTerj.innerHTML = '<p class="mwu-pesan" style="padding:6px">Terjemah belum bisa dimuat (periksa internet).</p>'; });
    }

    function ke(p, dariKetik){
      p = Math.round(Number(p));
      if (!p || p < 1 || p > 604) return;
      hal = p; taruhLs(KUNCI_HAL, p);
      if (!dariKetik || document.activeElement !== inNo) inNo.value = p;
      var s = surahDariHal(p), j = juzDariHal(p);
      selS.value = ''; selJ.value = '';
      ket.textContent = 'Juz ' + j + ' · ' + NAMA[s - 1] + ' · Hal ' + p + '/604';
      var nomor = ++nomorMuat;
      if (!dataSkrg) kertas.innerHTML = '<div class="mwu-pesan">Memuat halaman ' + p + '…</div>';
      Promise.all([dataHal(p), hurufSiap()]).then(function(r){
        if (nomor !== nomorMuat || !hidup) return;
        if (!r[0]) throw new Error('kosong');
        dataSkrg = r[0]; tampil();
        area.scrollTop = 0;
        stat.textContent = '';
        // siapkan potongan berikutnya supaya pindah halaman tetap cepat
        if (p % 20 >= 17 && p < 600) dataHal(p + 4).catch(function(){});
        if (opsi.onGanti) try { opsi.onGanti(p); } catch(e){}
      }).catch(function(){
        if (nomor !== nomorMuat) return;
        dataSkrg = null;
        kertas.innerHTML = '<div class="mwu-pesan">Halaman ' + p + ' belum bisa dimuat. Periksa internet lalu coba lagi.<br><button type="button" class="secondary mwu-ulang" style="margin-top:8px">Coba lagi</button></div>';
        var b = kertas.querySelector('.mwu-ulang'); if (b) b.onclick = function(){ ke(p); };
      });
    }

    // ---- kendali ----
    var tundaKetik = null;
    inNo.addEventListener('focus', function(){ try { inNo.select(); } catch(e){} });
    inNo.addEventListener('input', function(){
      clearTimeout(tundaKetik);
      var v = Number(inNo.value);
      if (!v || v < 1 || v > 604) return;
      tundaKetik = setTimeout(function(){ ke(v, true); }, 350);
    });
    inNo.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tundaKetik); ke(inNo.value); inNo.select(); } });
    inNo.addEventListener('blur', function(){ inNo.value = hal; });
    el.querySelector('.mwu-lanjut').onclick = function(){ ke(Math.min(604, hal + 1)); };
    el.querySelector('.mwu-mundur').onclick = function(){ ke(Math.max(1, hal - 1)); };
    selS.onchange = function(){ if (selS.value) ke(HAL_SURAH[selS.value - 1]); };
    selJ.onchange = function(){ if (selJ.value) ke(HAL_JUZ[selJ.value - 1]); };
    el.querySelector('.mwu-kecil').onclick = function(){ zoom = Math.max(0.6, +(zoom - 0.1).toFixed(2)); taruhLs(KUNCI_ZOOM, zoom); tataLetak(); };
    el.querySelector('.mwu-besar').onclick = function(){ zoom = Math.min(2.5, +(zoom + 0.1).toFixed(2)); taruhLs(KUNCI_ZOOM, zoom); tataLetak(); };
    var bTerj = el.querySelector('.mwu-tgterj');
    bTerj.onclick = function(){ terj = !terj; if (!panel) taruhLs(KUNCI_TERJ, terj ? '1' : '0'); bTerj.textContent = terj ? 'Sembunyikan terjemah' : 'Terjemah'; tampilTerj(); };
    var bTutup = el.querySelector('.mwu-tutup'); if (bTutup) bTutup.onclick = function(){ opsi.onTutup(); };
    var bOff = el.querySelector('.mwu-offline');
    if (bOff) bOff.onclick = function(){
      bOff.disabled = true; var n = 0, total = 62, gagal = 0;
      var daftar = []; for (var k = 0; k <= 30; k++) { daftar.push(BASE + 'h' + k + '.json?' + VER); daftar.push(BASE + 't' + k + '.json?' + VER); }
      (function lanjut(){
        if (!daftar.length) { bOff.disabled = false; stat.textContent = gagal ? (gagal + ' berkas gagal, coba lagi') : '✓ Seluruh mushaf tersimpan offline'; return; }
        var u = daftar.shift();
        fetch(u).then(function(r){ if (!r.ok) gagal++; }).catch(function(){ gagal++; }).then(function(){ n++; stat.textContent = 'Menyimpan ' + Math.round(n * 100 / total) + '%'; lanjut(); });
      })();
    };
    // geser (swipe): ke kanan = halaman berikutnya, seperti membalik mushaf
    var x0 = null, y0 = null;
    area.addEventListener('touchstart', function(e){ if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } else x0 = null; }, {passive:true});
    area.addEventListener('touchend', function(e){
      if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && area.scrollWidth <= area.clientWidth + 2) ke(dx > 0 ? Math.min(604, hal + 1) : Math.max(1, hal - 1));
    }, {passive:true});
    function tombol(e){
      if (!hidup) return;
      if (!document.body.contains(el)) { ctrl.lepas(); return; }
      var t = e.target, ketik = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (ketik) return;
      if (panel && !akar.contains(t)) return;
      if (e.key === 'ArrowLeft') { ke(Math.min(604, hal + 1)); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { ke(Math.max(1, hal - 1)); e.preventDefault(); }
    }
    document.addEventListener('keydown', tombol);
    var tundaUkur = null, ro = null;
    function ukurUlang(){ clearTimeout(tundaUkur); tundaUkur = setTimeout(tataLetak, 120); }
    if (window.ResizeObserver) { ro = new ResizeObserver(ukurUlang); ro.observe(area); } else window.addEventListener('resize', ukurUlang);

    ke(hal);
    var ctrl = {
      ke: function(p){ ke(p); },
      halaman: function(){ return hal; },
      sorot: function(daftar){
        sorotan = (daftar || []).filter(function(r){ return r && r.s; }).map(function(r){ var a1 = Number(r.a1) || 1; return {s: Number(r.s), a1: a1, a2: Math.max(a1, Number(r.a2) || a1)}; });
        kertas.querySelectorAll('.mwu-sorot').forEach(function(sp){ sp.classList.remove('mwu-sorot'); });
        terapkanSorot();
      },
      lepas: function(){
        hidup = false; document.removeEventListener('keydown', tombol);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', ukurUlang);
      },
      hidup: function(){ return hidup && document.body.contains(el); }
    };
    return ctrl;
  }

  window.MushafWU = {
    pasang: pasang,
    halamanSurah: function(s){ return HAL_SURAH[Number(s) - 1] || null; },
    halamanJuz: function(j){ return HAL_JUZ[Number(j) - 1] || null; },
    namaSurah: function(s){ return NAMA[Number(s) - 1] || ''; }
  };
})();
