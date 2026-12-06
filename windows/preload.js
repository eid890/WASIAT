// Jembatan kecil untuk halaman ujian (cbt.html): window.wasiatUjian.*
// Halaman TIDAK mendapat akses Node/berkas; hanya perintah kunci/buka/keluar.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('wasiatUjian', {
  kunci: () => ipcRenderer.send('ujian', 'kunci'),     // ujian mulai: pelanggaran mulai dilaporkan
  buka: () => ipcRenderer.send('ujian', 'buka'),       // ujian selesai / keluar dengan PIN
  keluar: () => ipcRenderer.send('ujian', 'keluar'),   // tutup aplikasi (setelah PIN diperiksa server)
  versi: () => ipcRenderer.sendSync('versi')
});
