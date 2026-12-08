// Pengunci keyboard WASIAT Ujian (dijalankan oleh aplikasi WASIAT Ujian selama aplikasi terbuka).
// Menahan tombol yang dipakai untuk keluar dari layar ujian: tombol Windows, Alt+Tab, Alt+Esc,
// Alt+F4, Alt+Spasi, Ctrl+Esc, Ctrl+Shift+Esc, Print Screen, tombol menu konteks.
// Berhenti sendiri ketika aplikasi WASIAT Ujian (proses induk) ditutup.
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows.Forms;

public static class KunciKeyboard
{
    private const int WH_KEYBOARD_LL = 13;
    private delegate IntPtr LowLevelKeyboardProc(int nCode, IntPtr wParam, IntPtr lParam);
    private static readonly LowLevelKeyboardProc Proc = Tangkap;
    private static IntPtr hook = IntPtr.Zero;

    [StructLayout(LayoutKind.Sequential)]
    private struct KBDLLHOOKSTRUCT { public int vkCode; public int scanCode; public int flags; public int time; public IntPtr dwExtraInfo; }

    [DllImport("user32.dll", SetLastError = true)] private static extern IntPtr SetWindowsHookEx(int idHook, LowLevelKeyboardProc lpfn, IntPtr hMod, uint dwThreadId);
    [DllImport("user32.dll")] private static extern bool UnhookWindowsHookEx(IntPtr hhk);
    [DllImport("user32.dll")] private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);
    [DllImport("kernel32.dll")] private static extern IntPtr GetModuleHandle(string lpModuleName);
    [DllImport("user32.dll")] private static extern short GetAsyncKeyState(int vKey);

    private static bool Ditekan(int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; }

    private static IntPtr Tangkap(int nCode, IntPtr wParam, IntPtr lParam)
    {
        if (nCode >= 0)
        {
            KBDLLHOOKSTRUCT k = (KBDLLHOOKSTRUCT)Marshal.PtrToStructure(lParam, typeof(KBDLLHOOKSTRUCT));
            int vk = k.vkCode;
            bool alt = (k.flags & 0x20) != 0;
            bool ctrl = Ditekan(0x11);
            if (vk == 0x5B || vk == 0x5C) return (IntPtr)1;                       // tombol Windows kiri/kanan
            if (alt && (vk == 0x09 || vk == 0x1B || vk == 0x73 || vk == 0x20)) return (IntPtr)1; // Alt+Tab/Esc/F4/Spasi
            if (ctrl && vk == 0x1B) return (IntPtr)1;                              // Ctrl+Esc, Ctrl+Shift+Esc
            if (vk == 0x2C || vk == 0x5D) return (IntPtr)1;                        // Print Screen, tombol menu
        }
        return CallNextHookEx(hook, nCode, wParam, lParam);
    }

    [STAThread]
    public static void Main(string[] args)
    {
        int induk = 0;
        if (args.Length > 0) int.TryParse(args[0], out induk);
        using (Process p = Process.GetCurrentProcess())
        using (ProcessModule m = p.MainModule)
        {
            hook = SetWindowsHookEx(WH_KEYBOARD_LL, Proc, GetModuleHandle(m.ModuleName), 0);
        }
        Timer t = new Timer();
        t.Interval = 1000;
        t.Tick += delegate
        {
            if (induk <= 0) return;
            try { Process.GetProcessById(induk); }
            catch { Application.Exit(); }
        };
        t.Start();
        Application.Run();
        if (hook != IntPtr.Zero) UnhookWindowsHookEx(hook);
    }
}
