package id.ponpeswu.wasiat;

import android.app.admin.DeviceAdminReceiver;

/**
 * Penerima "pengelola perangkat" (device owner) untuk HP milik pondok.
 * Bila aplikasi WASIAT dijadikan pengelola perangkat lewat ADB:
 *   adb shell dpm set-device-owner id.ponpeswu.wasiat/.AdminUjian
 * maka saat ujian CBT, tombol Beranda & Terbaru disembunyikan dan kunci layar tidak bisa
 * dilepas dengan menahan tombol Kembali + Terbaru. Tidak ada kebijakan lain yang diterapkan.
 */
public class AdminUjian extends DeviceAdminReceiver {
}
