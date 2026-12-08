'use strict';
/*
 * WASIAT Ujian untuk Windows
 * Membuka halaman ujian CBT WASIAT dalam layar penuh yang terkunci:
 *  - tidak ada tombol tutup / perkecil, tidak ada bilah alamat, menu, atau DevTools
 *  - Alt+F4, Ctrl+W, F5, F11, Esc, Ctrl/Alt + tombol lain diblokir
 *  - bila jendela kehilangan fokus (Alt+Tab, tombol Windows, Ctrl+Alt+Del), jendela langsung
 *    kembali ke depan dan kejadian itu dilaporkan ke halaman ujian -> ujian dijeda sampai
 *    pengawas memasukkan PIN
 *  - tangkapan layar / rekam layar menghasilkan gambar hitam
 *  - keluar aplikasi hanya lewat tombol di halaman ujian yang memeriksa PIN ke server
 *  - SEJAK aplikasi dibuka (seperti exam browser): tombol Windows, Alt+Tab, Alt+Esc, Ctrl+Esc,
 *    Ctrl+Shift+Esc, Print Screen ditahan oleh pengunci keyboard (kunci-keyboard.exe), dan
 *    Task Manager, Kunci layar, Ganti sandi, Keluar akun dimatikan sementara (kebijakan pengguna
 *    HKCU, tanpa hak admin). Semua dipulihkan saat aplikasi ditutup dengan PIN.
 * Batasan Windows: layar Ctrl+Alt+Del tetap muncul (hanya tombol Batal & daya), tetapi tercatat.
 */
const { app, BrowserWindow, ipcMain, Menu, screen, powerSaveBlocker } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, execFileSync } = require('child_process');

// ---------- kebijakan Windows sementara (dipulihkan saat keluar) ----------
const KEBIJAKAN = [
  ['HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System', 'DisableTaskMgr'],
  ['HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System', 'DisableLockWorkstation'],
  ['HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System', 'DisableChangePassword'],
  ['HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer', 'NoLogoff']
];
function berkasCatatan() { return path.join(app.getPath('userData'), 'kebijakan-asal.json'); }
function bacaNilai(kunci, nama) {
  try {
    const out = execFileSync('reg', ['query', kunci, '/v', nama], { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const m = out.match(/REG_DWORD\s+0x([0-9a-f]+)/i);
    return m ? parseInt(m[1], 16) : null;
  } catch (e) { return null; }   // belum ada
}
function tulisNilai(kunci, nama, nilai) {
  try {
    if (nilai === null) execFileSync('reg', ['delete', kunci, '/v', nama, '/f'], { windowsHide: true, stdio: 'ignore' });
    else execFileSync('reg', ['add', kunci, '/v', nama, '/t', 'REG_DWORD', '/d', String(nilai), '/f'], { windowsHide: true, stdio: 'ignore' });
  } catch (e) { /* tidak diizinkan oleh kebijakan komputer: lewati */ }
}
function pulihkanKebijakan() {
  if (process.platform !== 'win32') return;
  let asal = null;
  try { asal = JSON.parse(fs.readFileSync(berkasCatatan(), 'utf8')); } catch (e) { return; }
  (asal || []).forEach((x) => tulisNilai(x.k, x.n, x.v));
  try { fs.unlinkSync(berkasCatatan()); } catch (e) {}
}
function terapkanKebijakan() {
  if (process.platform !== 'win32') return;
  pulihkanKebijakan();   // sisa sesi sebelumnya (mis. komputer mati mendadak) dipulihkan dulu
  const asal = KEBIJAKAN.map(([k, n]) => ({ k, n, v: bacaNilai(k, n) }));
  try { fs.mkdirSync(path.dirname(berkasCatatan()), { recursive: true }); fs.writeFileSync(berkasCatatan(), JSON.stringify(asal)); } catch (e) { return; }
  KEBIJAKAN.forEach(([k, n]) => tulisNilai(k, n, 1));
}

// ---------- pengunci keyboard ----------
let prosesKunci = null;
function mulaiKunciKeyboard() {
  if (process.platform !== 'win32' || prosesKunci) return;
  const exe = app.isPackaged ? path.join(process.resourcesPath, 'kunci-keyboard.exe') : path.join(__dirname, 'kunci-keyboard.exe');
  if (!fs.existsSync(exe)) return;
  try {
    prosesKunci = spawn(exe, [String(process.pid)], { windowsHide: true, detached: false, stdio: 'ignore' });
    prosesKunci.on('exit', () => {
      prosesKunci = null;
      if (!bolehTutup) setTimeout(mulaiKunciKeyboard, 1000);   // dihentikan paksa: jalankan lagi
    });
  } catch (e) { prosesKunci = null; }
}
function hentikanKunciKeyboard() { try { if (prosesKunci) prosesKunci.kill(); } catch (e) {} prosesKunci = null; }
function bereskan() { hentikanKunciKeyboard(); pulihkanKebijakan(); }

const SITUS = 'https://www.wihdatulummah.online';
const ALAMAT_UJIAN = SITUS + '/cbt';
const HOST_IZIN = ['www.wihdatulummah.online', 'wihdatulummah.online', 'wasiat.vercel.app'];

let win = null;
let bolehTutup = false;
let ujianBerjalan = false;
let terakhirLapor = 0;
let monitorGandaDilapor = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}
app.on('second-instance', () => { kembalikan(); });

app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling');

function hostIzin(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'data:' || u.protocol === 'about:') return true;
    return u.protocol === 'https:' && HOST_IZIN.indexOf(u.hostname) >= 0;
  } catch (e) { return false; }
}

function lapor(jenis) {
  if (!ujianBerjalan || bolehTutup || !win) return;
  const kini = Date.now();
  if (kini - terakhirLapor < 3000) return;   // satu kejadian sering memicu beberapa sinyal
  terakhirLapor = kini;
  win.webContents.executeJavaScript(
    "window.wasiatUjianPelanggaran && window.wasiatUjianPelanggaran(" + JSON.stringify(jenis) + ")", true
  ).catch(() => {});
}

function kembalikan() {
  if (!win || win.isDestroyed() || bolehTutup) return;
  try {
    if (win.isMinimized()) win.restore();
    if (!win.isKiosk()) win.setKiosk(true);
    win.setAlwaysOnTop(true, 'screen-saver');
    win.show();
    win.moveTop();
    win.focus();
    win.webContents.focus();
  } catch (e) { /* jendela sedang ditutup */ }
}

function halamanGagal(kode, sebab) {
  const html = '<!DOCTYPE html><meta charset="utf-8"><title>WASIAT Ujian</title>' +
    '<body style="margin:0;background:#0b3a66;color:#fff;font:18px system-ui,Segoe UI,Arial;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center">' +
    '<div><div style="font-size:54px">&#128268;</div><h2>Tidak dapat membuka halaman ujian</h2>' +
    '<p>Periksa sambungan internet komputer ini, lalu tekan Coba lagi.</p><p style="opacity:.6;font-size:13px">' + String(kode) + ' ' + String(sebab || '').replace(/[<>&]/g, '') + '</p>' +
    '<button onclick="location.href=\'' + ALAMAT_UJIAN + '\'" style="font:inherit;font-weight:800;padding:14px 30px;border-radius:12px;border:0;background:#fbbf24;color:#422006;cursor:pointer">Coba lagi</button>' +
    '<p style="opacity:.75;font-size:14px;margin-top:22px">Untuk menutup aplikasi tanpa internet, pengawas dapat memakai Ctrl+Alt+Del &rarr; Task Manager.</p></div></body>';
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}

function buatJendela() {
  win = new BrowserWindow({
    show: false,
    kiosk: true,
    fullscreen: true,
    frame: false,
    alwaysOnTop: true,
    minimizable: false,
    maximizable: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    autoHideMenuBar: true,
    backgroundColor: '#0b3a66',
    title: 'WASIAT Ujian',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setContentProtection(true);         // tangkapan layar / rekam layar menjadi hitam
  win.once('ready-to-show', () => { win.show(); kembalikan(); });
  win.loadURL(ALAMAT_UJIAN);

  // ---- tidak bisa ditutup / diperkecil tanpa PIN ----
  win.on('close', (e) => { if (!bolehTutup) { e.preventDefault(); lapor('tutup-paksa'); kembalikan(); } });
  win.on('minimize', (e) => { if (!bolehTutup) { e.preventDefault && e.preventDefault(); lapor('minimize'); setTimeout(kembalikan, 50); } });
  win.on('leave-full-screen', () => { if (!bolehTutup) setTimeout(kembalikan, 50); });
  win.on('blur', () => {
    if (bolehTutup) return;
    lapor('fokus-hilang');
    setTimeout(kembalikan, 80);
  });

  const wc = win.webContents;
  // ---- tombol & kombinasi yang diblokir ----
  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' && input.type !== 'rawKeyDown') return;
    const k = String(input.key || '').toLowerCase();
    const fungsi = /^f\d{1,2}$/.test(k);
    const ctrlBoleh = input.control && !input.alt && !input.meta && ['a', 'c', 'v', 'x', 'z', 'y', 'backspace', 'delete', 'arrowleft', 'arrowright'].indexOf(k) >= 0;
    if (fungsi || k === 'escape' || k === 'printscreen' || k === 'contextmenu' || k === 'browserback' || k === 'browserforward' || k === 'browserrefresh' ||
        input.meta || input.alt || (input.control && !ctrlBoleh)) {
      e.preventDefault();
      if (input.alt && (k === 'f4' || k === 'tab')) lapor('tombol-terlarang');
    }
  });
  // ---- tetap di situs WASIAT ----
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('will-navigate', (e, url) => { if (!hostIzin(url)) e.preventDefault(); });
  wc.on('will-redirect', (e, url) => { if (!hostIzin(url)) e.preventDefault(); });
  wc.on('did-fail-load', (e, kode, sebab, url, utama) => {
    if (!utama || kode === -3) return;   // -3 = dibatalkan (navigasi lain)
    wc.loadURL(halamanGagal(kode, sebab));
  });
  wc.on('render-process-gone', () => { setTimeout(() => { if (win && !win.isDestroyed()) wc.loadURL(ALAMAT_UJIAN); }, 800); });
  wc.on('context-menu', (e) => e.preventDefault());
  wc.setZoomFactor(1);
  wc.on('zoom-changed', () => wc.setZoomFactor(1));

  // jaga-jaga: bila jendela tidak di depan, kembalikan
  setInterval(() => {
    if (!win || win.isDestroyed() || bolehTutup) return;
    if (!win.isFocused() || win.isMinimized() || !win.isVisible()) kembalikan();
    if (ujianBerjalan && !monitorGandaDilapor && screen.getAllDisplays().length > 1) { monitorGandaDilapor = true; lapor('monitor-ganda'); }
  }, 1000);
}

ipcMain.on('ujian', (e, perintah) => {
  if (!win || e.sender !== win.webContents || !hostIzin(e.senderFrame ? e.senderFrame.url : wc_url())) return;
  if (perintah === 'kunci') { ujianBerjalan = true; monitorGandaDilapor = false; kembalikan(); }
  else if (perintah === 'buka') { ujianBerjalan = false; }
  else if (perintah === 'keluar') { ujianBerjalan = false; bolehTutup = true; bereskan(); try { win.setKiosk(false); } catch (x) {} app.quit(); }
});
function wc_url() { try { return win.webContents.getURL(); } catch (e) { return ''; } }
ipcMain.on('versi', (e) => { e.returnValue = app.getVersion(); });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  try { powerSaveBlocker.start('prevent-display-sleep'); } catch (e) {}
  // terkunci sejak aplikasi dibuka, bukan baru saat ujian dimulai
  terapkanKebijakan();
  mulaiKunciKeyboard();
  buatJendela();
});
app.on('will-quit', bereskan);
process.on('exit', () => { try { bereskan(); } catch (e) {} });
app.on('window-all-closed', () => { app.quit(); });
// cegah pembukaan jendela/webview tambahan dari halaman
app.on('web-contents-created', (e, contents) => {
  contents.on('will-attach-webview', (ev) => ev.preventDefault());
});
