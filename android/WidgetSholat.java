package id.ponpeswu.wasiat;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.icu.util.IslamicCalendar;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.SystemClock;
import android.widget.RemoteViews;

import java.util.Calendar;
import java.util.TimeZone;

/**
 * Widget layar utama "Jadwal Sholat" (metode Wahdah Islamiyah).
 * Menampilkan shalat berikutnya dengan hitung mundur langsung, lima waktu hari ini,
 * tanggal Masehi & Hijriah. Dihitung di HP (tanpa internet) dari lokasi terakhir:
 * lokasi yang dikirim halaman Jadwal Sholat WASIAT, lokasi terakhir HP, atau Poso.
 */
public class WidgetSholat extends AppWidgetProvider {
    static final String AKSI_SEGARKAN = "id.ponpeswu.wasiat.SEGARKAN_WIDGET_SHOLAT";
    static final String PREF = "jadwal_sholat";
    static final double POSO_LINTANG = -1.3959, POSO_BUJUR = 120.7524;

    private static final int[] URUT = {WaktuSholat.SUBUH, WaktuSholat.DZUHUR, WaktuSholat.ASHAR, WaktuSholat.MAGHRIB, WaktuSholat.ISYA};
    private static final String[] NAMA = {"Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya"};
    private static final int[] ID_KOTAK = {R.id.k1, R.id.k2, R.id.k3, R.id.k4, R.id.k5};
    private static final int[] ID_NAMA = {R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5};
    private static final int[] ID_JAM = {R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5};
    private static final String[] HARI = {"Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jum'at", "Sabtu"};
    private static final String[] BULAN = {"Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"};
    private static final String[] BULAN_H = {"Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir",
            "Rajab", "Sya'ban", "Ramadhan", "Syawal", "Dzulqa'dah", "Dzulhijjah"};

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { perbarui(c); }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        String a = i.getAction();
        if (AKSI_SEGARKAN.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a)
                || Intent.ACTION_DATE_CHANGED.equals(a)) perbarui(c);
    }

    @Override
    public void onDisabled(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(intentSegarkan(c));
    }

    /** Disimpan oleh halaman Jadwal Sholat di aplikasi (lewat WasiatApp.simpanLokasiSholat). */
    static void simpanLokasi(Context c, double lintang, double bujur) {
        if (Double.isNaN(lintang) || Double.isNaN(bujur) || Math.abs(lintang) > 90 || Math.abs(bujur) > 180) return;
        c.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit()
                .putString("lintang", String.valueOf(lintang)).putString("bujur", String.valueOf(bujur))
                .putString("sumber", "gps").putLong("waktu", System.currentTimeMillis()).apply();
        perbarui(c);
    }

    static boolean adaWidget(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        return m != null && m.getAppWidgetIds(new ComponentName(c, WidgetSholat.class)).length > 0;
    }

    /** Lokasi: simpanan aplikasi → lokasi terakhir HP (bila diizinkan) → Poso. {lintang, bujur, sumber 0/1/2} */
    static double[] lokasi(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        try {
            String la = p.getString("lintang", null), lo = p.getString("bujur", null);
            if (la != null && lo != null) return new double[]{Double.parseDouble(la), Double.parseDouble(lo), 0};
        } catch (Exception ignored) {}
        try {
            if (c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
                Location best = null;
                if (lm != null) for (String pv : lm.getProviders(true)) {
                    Location l = lm.getLastKnownLocation(pv);
                    if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
                }
                if (best != null) return new double[]{best.getLatitude(), best.getLongitude(), 1};
            }
        } catch (Exception ignored) {}
        return new double[]{POSO_LINTANG, POSO_BUJUR, 2};
    }

    static int[] jadwal(Calendar hari, double[] lok) {
        Calendar siang = (Calendar) hari.clone();
        siang.set(Calendar.HOUR_OF_DAY, 12); siang.set(Calendar.MINUTE, 0);
        double zona = TimeZone.getDefault().getOffset(siang.getTimeInMillis()) / 3600000.0;
        return WaktuSholat.hitung(hari.get(Calendar.YEAR), hari.get(Calendar.MONTH) + 1, hari.get(Calendar.DAY_OF_MONTH), lok[0], lok[1], zona);
    }

    static long jamKeMilis(Calendar hari, int menit) {
        Calendar k = (Calendar) hari.clone();
        k.set(Calendar.HOUR_OF_DAY, 0); k.set(Calendar.MINUTE, 0); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
        return k.getTimeInMillis() + menit * 60000L;
    }

    static String hijriah(Calendar hari) {
        try {
            IslamicCalendar ic = new IslamicCalendar();
            ic.setCalculationType(IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
            ic.setTimeInMillis(hari.getTimeInMillis());
            return ic.get(IslamicCalendar.DAY_OF_MONTH) + " " + BULAN_H[ic.get(IslamicCalendar.MONTH)] + " " + ic.get(IslamicCalendar.YEAR) + " H";
        } catch (Throwable t) { return ""; }
    }

    static void perbarui(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null) return;
        int[] ids = m.getAppWidgetIds(new ComponentName(c, WidgetSholat.class));
        if (ids.length == 0) return;

        long kini = System.currentTimeMillis();
        Calendar hari = Calendar.getInstance();
        Calendar besok = (Calendar) hari.clone(); besok.add(Calendar.DAY_OF_MONTH, 1);
        double[] lok = lokasi(c);
        int[] j = jadwal(hari, lok), jb = jadwal(besok, lok);

        // shalat yang sedang berjalan & berikutnya
        int kiniIdx = -1, berikutIdx = -1;
        for (int i = 0; i < URUT.length; i++) {
            long t = jamKeMilis(hari, j[URUT[i]]);
            if (kini >= t) kiniIdx = i;
            else if (berikutIdx < 0) berikutIdx = i;
        }
        long target; String namaBerikut; String jamBerikut;
        if (berikutIdx >= 0) {
            target = jamKeMilis(hari, j[URUT[berikutIdx]]);
            namaBerikut = NAMA[berikutIdx]; jamBerikut = WaktuSholat.hhmm(j[URUT[berikutIdx]]);
        } else {
            target = jamKeMilis(besok, jb[WaktuSholat.SUBUH]);
            namaBerikut = "Subuh"; jamBerikut = WaktuSholat.hhmm(jb[WaktuSholat.SUBUH]);
            kiniIdx = 4;
        }

        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_sholat);
        v.setTextViewText(R.id.tanggal, HARI[hari.get(Calendar.DAY_OF_WEEK) - 1] + ", " + hari.get(Calendar.DAY_OF_MONTH) + " "
                + BULAN[hari.get(Calendar.MONTH)] + " · " + hijriah(hari));
        v.setTextViewText(R.id.menuju, "Menuju " + namaBerikut + " · " + jamBerikut);
        v.setChronometer(R.id.hitung, SystemClock.elapsedRealtime() + (target - kini), null, true);
        v.setChronometerCountDown(R.id.hitung, true);
        for (int i = 0; i < 5; i++) {
            v.setTextViewText(ID_NAMA[i], NAMA[i]);
            v.setTextViewText(ID_JAM[i], WaktuSholat.hhmm(j[URUT[i]]));
            boolean aktif = i == kiniIdx;
            v.setInt(ID_KOTAK[i], "setBackgroundResource", aktif ? R.drawable.widget_aktif : 0);
            v.setTextColor(ID_NAMA[i], aktif ? Color.parseColor("#0f5f73") : Color.parseColor("#D9FFFFFF"));
            v.setTextColor(ID_JAM[i], aktif ? Color.parseColor("#0f5f73") : Color.WHITE);
        }
        v.setTextViewText(R.id.lokasi, (lok[2] == 0 ? "Lokasi HP" : lok[2] == 1 ? "Lokasi terakhir HP" : "Poso (buka untuk lokasi Anda)")
                + " · Imsak " + WaktuSholat.hhmm(j[WaktuSholat.IMSAK]) + " · Terbit " + WaktuSholat.hhmm(j[WaktuSholat.TERBIT]));

        Intent buka = new Intent(c, MainActivity.class);
        buka.setAction("id.ponpeswu.wasiat.BUKA_JADWAL_SHOLAT");
        buka.putExtra("jadwalSholat", true);
        buka.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.akar, PendingIntent.getActivity(c, 7301, buka,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(ids, v);

        // segarkan lagi tepat saat waktu shalat berikutnya, atau tengah malam (ganti tanggal)
        Calendar tengahMalam = (Calendar) besok.clone();
        tengahMalam.set(Calendar.HOUR_OF_DAY, 0); tengahMalam.set(Calendar.MINUTE, 0); tengahMalam.set(Calendar.SECOND, 5);
        long berikutnya = Math.min(target + 1000, tengahMalam.getTimeInMillis());
        jadwalkan(c, berikutnya);
    }

    private static PendingIntent intentSegarkan(Context c) {
        Intent i = new Intent(c, WidgetSholat.class).setAction(AKSI_SEGARKAN);
        return PendingIntent.getBroadcast(c, 7302, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void jadwalkan(Context c, long kapan) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = intentSegarkan(c);
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC, kapan, pi);
            else am.setExactAndAllowWhileIdle(AlarmManager.RTC, kapan, pi);
        } catch (Exception e) {
            try { am.set(AlarmManager.RTC, kapan, pi); } catch (Exception ignored) {}
        }
    }
}
