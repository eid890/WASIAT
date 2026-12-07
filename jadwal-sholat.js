/* WASIAT · Jadwal Shalat metode Wahdah Islamiyah (lokasi otomatis dari perangkat)
 * Tombol apa pun dengan atribut data-buka-jadwal-sholat membuka jendela jadwal.
 * Pasang: <div id="jadwal-sholat-wahdah"></div> lalu <script src="jadwal-sholat.js" defer></script>
 * Rumus: Subuh 17,5° · Isya 18° · Ashar Syafi'i · ihtiyat Dzuhur +4, Maghrib +2 · dibulatkan ke atas (sama dengan WahdahApp). */
(function () {
'use strict';
/**
 * Waktu shalat metode Wahdah Islamiyah, ditulis ulang dari mesin WebPrayerCalculator di WahdahApp.
 *   Subuh 17,5° · Isya 18° · Ashar Syafi'i (bayangan 1x) · terbit/terbenam −0,833°
 *   Ihtiyat: Subuh 0 · Dzuhur +4 · Ashar 0 · Maghrib +2 · Isya 0 menit
 *   Setiap waktu dihitung sampai detik, ditambah ihtiyat, lalu dibulatkan KE ATAS ke menit berikutnya.
 *   Imsak = Subuh − 10 menit · Dhuha = Terbit + 15 menit
 *
 * Cara pakai (lokasi otomatis dari perangkat):
 *   const j = await waktuSholatOtomatis();          // hari ini, di lokasi HP/laptop
 *   console.log(j.subuh, j.lokasi.sumber);          // '04:31', 'gps'
 *
 * Cara pakai (koordinat manual):
 *   waktuSholatWahdah(new Date(2026, 11, 7), -1.3959, 120.7524, 8)
 *   → { imsak:'04:20', subuh:'04:30', terbit, dhuha, dzuhur, ashar, maghrib, isya }
 */
function waktuSholatWahdah(tanggal, lintang, bujur, zonaJam = 8, opsi = {}) {
  const o = { sudutSubuh: 17.5, sudutIsya: 18, mazhab: 'syafii',
    ihtiyat: { subuh: 0, dzuhur: 4, ashar: 0, maghrib: 2, isya: 0 }, ...opsi };
  const rad = Math.PI / 180, deg = 180 / Math.PI;

  // Hari Julian tengah hari (2000-01-01 = 2451545)
  const th = tanggal.getFullYear(), bl = tanggal.getMonth() + 1, tg = tanggal.getDate();
  const y = bl <= 2 ? th - 1 : th, mp = (bl + 9) % 12;
  const jd = tg + Math.floor((153 * mp + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + 1721119;
  const T = (jd - 2451545) / 36525;

  // Posisi matahari (deklinasi) dan perata waktu
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * rad)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M * rad) + 0.000289 * Math.sin(3 * M * rad);
  const lambda = ((L0 + C) % 360 + 360) % 360;
  const eps = 23.4392911 - 0.0130042 * T - 1.6e-7 * T * T + 5.04e-7 * T * T * T;
  const dekl = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad)) * deg;
  const yy = Math.tan(eps * rad / 2) ** 2;
  const eot = 4 * deg * (yy * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad)
    + 4 * e * yy * Math.sin(M * rad) * Math.cos(2 * L0 * rad)
    - 0.5 * yy * yy * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad)); // menit

  const zuhur = 12 + zonaJam - bujur / 15 - eot / 60;
  const sudutJam = (sudut) => Math.acos((Math.sin(-sudut * rad) - Math.sin(lintang * rad) * Math.sin(dekl * rad))
    / (Math.cos(lintang * rad) * Math.cos(dekl * rad))) * deg / 15;
  const faktor = o.mazhab === 'hanafi' ? 2 : 1;
  const tinggiAsr = Math.atan(1 / (faktor + Math.tan(Math.abs(lintang - dekl) * rad))) * deg;
  const asrJam = Math.acos((Math.sin(tinggiAsr * rad) - Math.sin(lintang * rad) * Math.sin(dekl * rad))
    / (Math.cos(lintang * rad) * Math.cos(dekl * rad))) * deg / 15;

  // jam desimal + ihtiyat (menit) → detik dibulatkan → naik ke menit berikutnya bila ada sisa detik
  const bulatkan = (jam, ihtiyat = 0) => {
    jam = ((jam % 24) + 24) % 24;
    let detik = Math.round(jam * 3600) + ihtiyat * 60;
    return Math.ceil(detik / 60); // menit sejak 00:00
  };
  const hhmm = (mnt) => `${String(Math.floor(mnt / 60) % 24).padStart(2, '0')}:${String(mnt % 60).padStart(2, '0')}`;

  const subuh = bulatkan(zuhur - sudutJam(o.sudutSubuh), o.ihtiyat.subuh);
  const terbit = bulatkan(zuhur - sudutJam(0.833));
  return {
    imsak: hhmm(subuh - 10),
    subuh: hhmm(subuh),
    terbit: hhmm(terbit),
    dhuha: hhmm(terbit + 15),
    dzuhur: hhmm(bulatkan(zuhur, o.ihtiyat.dzuhur)),
    ashar: hhmm(bulatkan(zuhur + asrJam, o.ihtiyat.ashar)),
    maghrib: hhmm(bulatkan(zuhur + sudutJam(0.833), o.ihtiyat.maghrib)),
    isya: hhmm(bulatkan(zuhur + sudutJam(o.sudutIsya), o.ihtiyat.isya)),
  };
}

// ===================== lokasi otomatis dari perangkat =====================
// Cadangan bila GPS ditolak/tidak tersedia: titik kota Poso yang dipakai WahdahApp.
const LOKASI_CADANGAN = { lintang: -1.3959, bujur: 120.7524, nama: 'Poso' };
const KUNCI_SIMPAN = 'waktuSholatWahdah.lokasi';

/** Zona waktu perangkat dalam jam, mis. WITA = 8, WIB = 7, WIT = 9. */
function zonaPerangkat(tanggal = new Date()) {
  // dihitung pada pukul 12 siang hari itu, sama seperti WahdahApp
  const siang = new Date(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate(), 12);
  return -siang.getTimezoneOffset() / 60;
}

function bacaSimpanan() {
  try { return JSON.parse(localStorage.getItem(KUNCI_SIMPAN)); } catch { return null; }
}
function simpan(lok) {
  try { localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(lok)); } catch { /* penyimpanan tidak tersedia */ }
  // Aplikasi Android WASIAT: lokasi yang sama dipakai widget Jadwal Sholat di layar utama
  try { if (window.WasiatApp && WasiatApp.simpanLokasiSholat) WasiatApp.simpanLokasiSholat(lok.lintang, lok.bujur); } catch { /* bukan di aplikasi */ }
}
/** true bila dibuka di aplikasi Android WASIAT yang punya widget Jadwal Sholat. */
function diAplikasi() { try { return !!(window.WasiatApp && WasiatApp.pasangWidgetSholat); } catch { return false; } }
function pasangWidget() {
  let h = 'manual';
  try { h = WasiatApp.pasangWidgetSholat(); } catch { /* lama */ }
  if (h !== 'diminta') alert('Tekan lama bagian kosong di layar utama HP → Widget → cari WASIAT → seret "Jadwal Sholat" ke layar utama.');
}

/**
 * Ambil koordinat perangkat. Urutan: GPS -> lokasi terakhir yang tersimpan -> titik kota Poso.
 * Lokasi terakhir disimpan agar jadwal tetap muncul saat GPS mati atau tanpa internet.
 */
function lokasiPerangkat({ batasWaktuMs = 10000, umurMaksMs = 30 * 60 * 1000 } = {}) {
  return new Promise((selesai) => {
    const cadangan = () => {
      const s = bacaSimpanan();
      selesai(s ? { ...s, sumber: 'tersimpan' } : { ...LOKASI_CADANGAN, sumber: 'cadangan' });
    };
    if (typeof navigator === 'undefined' || !navigator.geolocation) return cadangan();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lok = { lintang: pos.coords.latitude, bujur: pos.coords.longitude, akurasiM: Math.round(pos.coords.accuracy), waktu: Date.now() };
        simpan(lok);
        selesai({ ...lok, sumber: 'gps' });
      },
      cadangan,
      { enableHighAccuracy: false, timeout: batasWaktuMs, maximumAge: umurMaksMs },
    );
  });
}

/**
 * Jadwal shalat metode Wahdah Islamiyah di lokasi perangkat saat ini.
 * @param {Date} tanggal hari yang dihitung (bawaan: hari ini)
 * @returns {Promise<object>} { imsak, subuh, terbit, dhuha, dzuhur, ashar, maghrib, isya, lokasi, zona }
 */
async function waktuSholatOtomatis(tanggal = new Date(), opsi = {}) {
  const lokasi = await lokasiPerangkat(opsi);
  const zona = zonaPerangkat(tanggal);
  return { ...waktuSholatWahdah(tanggal, lokasi.lintang, lokasi.bujur, zona, opsi), lokasi, zona };
}

/** Pantau perpindahan lokasi (mis. saat safar) dan panggil `ubah(jadwal)` setiap lokasi berubah > ~1 km. */
function pantauWaktuSholat(ubah, opsi = {}) {
  if (typeof navigator === 'undefined' || !navigator.geolocation) { waktuSholatOtomatis(new Date(), opsi).then(ubah); return () => {}; }
  let terakhir = null;
  const id = navigator.geolocation.watchPosition((pos) => {
    const { latitude: la, longitude: lo } = pos.coords;
    if (terakhir && Math.abs(la - terakhir[0]) < 0.01 && Math.abs(lo - terakhir[1]) < 0.01) return;
    terakhir = [la, lo];
    const lok = { lintang: la, bujur: lo, akurasiM: Math.round(pos.coords.accuracy), waktu: Date.now() };
    simpan(lok);
    const hari = new Date();
    ubah({ ...waktuSholatWahdah(hari, la, lo, zonaPerangkat(hari), opsi), lokasi: { ...lok, sumber: 'gps' }, zona: zonaPerangkat(hari) });
  }, () => waktuSholatOtomatis(new Date(), opsi).then(ubah), { maximumAge: 5 * 60 * 1000 });
  return () => navigator.geolocation.clearWatch(id);
}



// ===================== kartu jadwal untuk WASIAT =====================
const SHALAT = [['subuh', 'Subuh', 'الفجر'], ['dzuhur', 'Dzuhur', 'الظهر'], ['ashar', 'Ashar', 'العصر'], ['maghrib', 'Maghrib', 'المغرب'], ['isya', 'Isya', 'العشاء']];
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const keMenit = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
.wsj{--wsj-aksen:#1aa7e8;--wsj-teks:#16212b;--wsj-redup:#6b7785;--wsj-latar:#fff;--wsj-garis:#e6edf2;
  font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:var(--wsj-latar);color:var(--wsj-teks);border-radius:18px;padding:16px 18px;
  box-shadow:0 2px 10px rgba(16,40,60,.08);border:1px solid var(--wsj-garis);max-width:560px}
.wsj-atas{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:10px;font-size:13px;color:var(--wsj-redup)}
.wsj-atas{flex-wrap:wrap}.wsj-atas b{color:var(--wsj-teks);font-size:15px;white-space:nowrap}
.wsj-isi{display:grid;grid-template-columns:minmax(120px,.8fr) 1.4fr;gap:16px;align-items:center}
.wsj-menuju{color:var(--wsj-aksen);font-weight:700;font-size:15px}
.wsj-hitung{font-size:42px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.5px}
.wsj-jam{color:var(--wsj-redup);font-size:15px;font-variant-numeric:tabular-nums}
.wsj-daftar{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.wsj-daftar li{display:flex;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:9px;font-size:15px}
.wsj-daftar li.kini{color:var(--wsj-aksen);font-weight:700;background:color-mix(in srgb,var(--wsj-aksen) 10%,transparent)}
.wsj-daftar .ar{font-family:'Traditional Arabic','Amiri',serif;margin-left:4px;opacity:.85}
.wsj-daftar time{font-variant-numeric:tabular-nums;font-weight:600}
.wsj-bawah{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 12px;margin-top:12px;padding-top:10px;border-top:1px solid var(--wsj-garis);font-size:12.5px;color:var(--wsj-redup)}
.wsj-bawah button{font:inherit;color:var(--wsj-aksen);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}
@media (max-width:420px){.wsj-isi{grid-template-columns:1fr}.wsj-hitung{font-size:36px}}
@media (prefers-color-scheme:dark){.wsj.otomatis{--wsj-teks:#e8eef3;--wsj-redup:#9aa7b3;--wsj-latar:#16202a;--wsj-garis:#26323d}}
`;

function pasangCss() {
  if (document.getElementById('wsj-gaya')) return;
  const st = document.createElement('style'); st.id = 'wsj-gaya'; st.textContent = CSS; document.head.appendChild(st);
}

function tanggalHijriah(d) {
  try { return new Intl.DateTimeFormat('id-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch { return ''; }
}

/** Shalat yang sedang berjalan & berikutnya, plus sisa waktu (detik). */
function posisi(jadwal, besok, sekarang) {
  const mnt = sekarang.getHours() * 60 + sekarang.getMinutes() + sekarang.getSeconds() / 60;
  const urut = SHALAT.map(([k, n]) => ({ k, n, m: keMenit(jadwal[k]) }));
  let kini = null;
  for (const s of urut) if (mnt >= s.m) kini = s;
  let berikut = urut.find((s) => s.m > mnt);
  let sisa;
  if (berikut) sisa = (berikut.m - mnt) * 60;
  else { berikut = { k: 'subuh', n: 'Subuh', m: keMenit(besok.subuh) }; sisa = (24 * 60 - mnt + berikut.m) * 60; }
  if (!kini) kini = { k: 'isya' }; // lewat tengah malam: masih waktu Isya kemarin
  return { kini: kini.k, berikut, sisa: Math.max(0, Math.round(sisa)) };
}
const fmtSisa = (d) => { const j = Math.floor(d / 3600), m = Math.floor((d % 3600) / 60); return j ? `${j}:${String(m).padStart(2, '0')}` : `${m}:${String(d % 60).padStart(2, '0')}`; };

function teksLokasi(lok) {
  if (lok.sumber === 'gps') return `Lokasi perangkat${lok.akurasiM ? ` (±${lok.akurasiM} m)` : ''}`;
  if (lok.sumber === 'tersimpan') return 'Lokasi terakhir perangkat';
  return 'Poso (izinkan lokasi untuk waktu yang lebih tepat)';
}

function pasangKartu(el) {
  pasangCss();
  el.classList.add('wsj');
  if (!el.dataset.tema) el.classList.add('otomatis');
  el.setAttribute('aria-live', 'polite');
  let jadwal = null, besok = null, hariIni = '', lokasi = null, berhenti = null;

  const hitung = (lok) => {
    lokasi = lok;
    const d = new Date(), b = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    jadwal = waktuSholatWahdah(d, lok.lintang, lok.bujur, zonaPerangkat(d));
    besok = waktuSholatWahdah(b, lok.lintang, lok.bujur, zonaPerangkat(b));
    hariIni = d.toDateString();
    gambar();
  };

  const gambar = () => {
    if (!jadwal) { el.innerHTML = '<div class="wsj-atas"><b>Jadwal Shalat</b><span>Menentukan lokasi…</span></div>'; return; }
    const d = new Date();
    if (d.toDateString() !== hariIni) return hitung(lokasi); // ganti hari: hitung ulang
    const p = posisi(jadwal, besok, d);
    el.innerHTML = `
      <div class="wsj-atas"><b>Jadwal Shalat</b><span>${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} · ${esc(tanggalHijriah(d))}</span></div>
      <div class="wsj-isi">
        <div><div class="wsj-menuju">Menuju ${p.berikut.n}</div><div class="wsj-hitung">${fmtSisa(p.sisa)}</div><div class="wsj-jam">${p.berikut.k === 'subuh' && p.kini === 'isya' && d.getHours() >= 12 ? besok.subuh : jadwal[p.berikut.k]}</div></div>
        <ul class="wsj-daftar">${SHALAT.map(([k, n, ar]) => `<li class="${k === p.kini ? 'kini' : ''}"><span>${n}<span class="ar"> · ${ar}</span></span><time>${jadwal[k]}</time></li>`).join('')}</ul>
      </div>
      <div class="wsj-bawah"><span>Imsak ${jadwal.imsak} · Terbit ${jadwal.terbit} · Dhuha ${jadwal.dhuha}</span>
        <span>${esc(teksLokasi(lokasi))} · <button type="button" data-wsj="lokasi">Perbarui lokasi</button></span></div>`;
  };

  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-wsj="lokasi"]')) { e.target.textContent = 'Mencari…'; lokasiPerangkat({ umurMaksMs: 0 }).then(hitung); }
  });

  gambar();
  lokasiPerangkat().then(hitung);
  const t = setInterval(gambar, 1000);
  // pantau perpindahan lokasi (mis. sedang safar)
  if (navigator.geolocation && navigator.geolocation.watchPosition) {
    berhenti = pantauWaktuSholat((j) => { if (!lokasi || Math.abs(j.lokasi.lintang - lokasi.lintang) > 0.01 || Math.abs(j.lokasi.bujur - lokasi.bujur) > 0.01) hitung(j.lokasi); });
  }
  return () => { clearInterval(t); if (berhenti) berhenti(); };
}

// ---------- jendela "Jadwal Sholat" dari menu ibadah WASIAT ----------
const CSS_JENDELA = `
#wsj-jendela{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(10,22,34,.55)}
#wsj-jendela.buka{display:flex}
#wsj-jendela .wsj-panel{position:relative;width:100%;max-width:560px}
#wsj-jendela .wsj{max-width:none;box-shadow:0 20px 50px rgba(0,0,0,.25)}
#wsj-jendela .wsj-tutup{position:absolute;top:-12px;right:-6px;width:36px;height:36px;border-radius:50%;border:0;background:#fff;color:#16212b;font-size:22px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2);z-index:1}
#wsj-jendela .wsj-lengkap{display:block;text-align:center;margin-top:10px;color:#fff;font:13px 'Segoe UI',Roboto,Arial,sans-serif}
#wsj-jendela .wsj-lengkap a{color:#fff}
`;
function bukaJendela() {
  let j = document.getElementById('wsj-jendela');
  if (!j) {
    const st = document.createElement('style'); st.textContent = CSS_JENDELA; document.head.appendChild(st);
    j = document.createElement('div'); j.id = 'wsj-jendela';
    j.innerHTML = '<div class="wsj-panel" role="dialog" aria-modal="true" aria-label="Jadwal Shalat">'
      + '<button type="button" class="wsj-tutup" aria-label="Tutup">&times;</button><div data-jadwal-sholat></div>'
      + '<div class="wsj-lengkap">' + (diAplikasi() ? '<a href="#" data-wsj-widget>&#128204; Pasang widget di layar HP</a>' : '<a href="/jadwal-sholat/">&#128241; Pasang jadwal di layar utama</a>')
      + ' &nbsp;·&nbsp; <a href="https://salat.markazsunnah.com/" target="_blank" rel="noopener">Jadwal lengkap Wahdah Islamiyah &#8599;</a></div></div>';
    j.addEventListener('click', (e) => {
      if (e.target.closest('[data-wsj-widget]')) { e.preventDefault(); pasangWidget(); return; }
      if (e.target === j || e.target.closest('.wsj-tutup')) tutupJendela();
    });
    document.body.appendChild(j);
    mulai();
  }
  j.classList.add('buka');
  j.querySelector('.wsj-tutup').focus();
}
function tutupJendela() { const j = document.getElementById('wsj-jendela'); if (j) j.classList.remove('buka'); }
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('[data-buka-jadwal-sholat]');
  if (a) { e.preventDefault(); bukaJendela(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutupJendela(); });

// API untuk bagian lain WASIAT (layar jam-sholat masjid, pengingat, dll)
window.WasiatJadwalSholat = { waktuSholatWahdah, waktuSholatOtomatis, pantauWaktuSholat, lokasiPerangkat, zonaPerangkat, pasangKartu, bukaJendela, diAplikasi, pasangWidget };
function mulai() { document.querySelectorAll('#jadwal-sholat-wahdah, [data-jadwal-sholat]').forEach((el) => { if (!el.dataset.wsjAktif) { el.dataset.wsjAktif = '1'; pasangKartu(el); } }); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
// kartu yang muncul belakangan (halaman WASIAT dirender ulang) ikut dipasang; dicek paling sering sekali per frame
let tunggu = false;
new MutationObserver(() => { if (tunggu) return; tunggu = true; requestAnimationFrame(() => { tunggu = false; mulai(); }); })
  .observe(document.documentElement, { childList: true, subtree: true });
})();
