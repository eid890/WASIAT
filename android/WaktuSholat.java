package id.ponpeswu.wasiat;

/**
 * Waktu shalat metode Wahdah Islamiyah (sama dengan jadwal-sholat.js di situs WASIAT):
 * Subuh 17,5° · Isya 18° · Ashar Syafi'i · terbit/terbenam −0,833° ·
 * ihtiyat Dzuhur +4, Maghrib +2 menit · dibulatkan KE ATAS ke menit berikutnya.
 * Hasil dalam menit sejak 00:00 waktu setempat.
 */
public final class WaktuSholat {
    public static final int IMSAK = 0, SUBUH = 1, TERBIT = 2, DHUHA = 3, DZUHUR = 4, ASHAR = 5, MAGHRIB = 6, ISYA = 7;

    private WaktuSholat() {}

    /** @param bulan 1-12 · @param zonaJam mis. WITA = 8 */
    public static int[] hitung(int tahun, int bulan, int tanggal, double lintang, double bujur, double zonaJam) {
        final double rad = Math.PI / 180, deg = 180 / Math.PI;
        int y = bulan <= 2 ? tahun - 1 : tahun, mp = (bulan + 9) % 12;
        double jd = tanggal + Math.floor((153 * mp + 2) / 5.0) + 365.0 * y + Math.floor(y / 4.0) - Math.floor(y / 100.0) + Math.floor(y / 400.0) + 1721119;
        double T = (jd - 2451545) / 36525;

        double L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
        double M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
        double e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
        double C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * rad)
                + (0.019993 - 0.000101 * T) * Math.sin(2 * M * rad) + 0.000289 * Math.sin(3 * M * rad);
        double lambda = ((L0 + C) % 360 + 360) % 360;
        double eps = 23.4392911 - 0.0130042 * T - 1.6e-7 * T * T + 5.04e-7 * T * T * T;
        double dekl = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad)) * deg;
        double yy = Math.pow(Math.tan(eps * rad / 2), 2);
        double eot = 4 * deg * (yy * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad)
                + 4 * e * yy * Math.sin(M * rad) * Math.cos(2 * L0 * rad)
                - 0.5 * yy * yy * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));

        double zuhur = 12 + zonaJam - bujur / 15 - eot / 60;
        double tinggiAsr = Math.atan(1 / (1 + Math.tan(Math.abs(lintang - dekl) * rad))) * deg;
        double asrJam = Math.acos((Math.sin(tinggiAsr * rad) - Math.sin(lintang * rad) * Math.sin(dekl * rad))
                / (Math.cos(lintang * rad) * Math.cos(dekl * rad))) * deg / 15;

        int subuh = bulatkan(zuhur - sudutJam(17.5, lintang, dekl), 0);
        int terbit = bulatkan(zuhur - sudutJam(0.833, lintang, dekl), 0);
        int[] h = new int[8];
        h[IMSAK] = subuh - 10;
        h[SUBUH] = subuh;
        h[TERBIT] = terbit;
        h[DHUHA] = terbit + 15;
        h[DZUHUR] = bulatkan(zuhur, 4);
        h[ASHAR] = bulatkan(zuhur + asrJam, 0);
        h[MAGHRIB] = bulatkan(zuhur + sudutJam(0.833, lintang, dekl), 2);
        h[ISYA] = bulatkan(zuhur + sudutJam(18, lintang, dekl), 0);
        return h;
    }

    private static double sudutJam(double sudut, double lintang, double dekl) {
        final double rad = Math.PI / 180, deg = 180 / Math.PI;
        return Math.acos((Math.sin(-sudut * rad) - Math.sin(lintang * rad) * Math.sin(dekl * rad))
                / (Math.cos(lintang * rad) * Math.cos(dekl * rad))) * deg / 15;
    }

    private static int bulatkan(double jam, int ihtiyat) {
        jam = ((jam % 24) + 24) % 24;
        long detik = Math.round(jam * 3600) + ihtiyat * 60L;
        return (int) Math.ceil(detik / 60.0);
    }

    public static String hhmm(int menit) {
        int m = ((menit % 1440) + 1440) % 1440;
        return String.format(java.util.Locale.US, "%02d:%02d", m / 60, m % 60);
    }
}
