const { execSync } = require('child_process');

try {
  const psScript = `
    Add-Type @"
      using System;
      using System.Text;
      using System.Runtime.InteropServices;
      public class WinHelper {
        [DllImport("user32.dll")]
        public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
        public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
        [DllImport("user32.dll")]
        public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
        [DllImport("user32.dll")]
        public static extern bool IsWindowVisible(IntPtr hWnd);
        [DllImport("user32.dll")]
        public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
        [DllImport("user32.dll")]
        public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
        public struct RECT { public int Left, Top, Right, Bottom; }

        public static void Dump() {
          EnumWindows((hWnd, lParam) => {
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            RECT r;
            GetWindowRect(hWnd, out r);
            bool vis = IsWindowVisible(hWnd);
            int w = r.Right - r.Left;
            int h = r.Bottom - r.Top;
            var sb = new StringBuilder(256);
            GetWindowText(hWnd, sb, 256);
            try {
              var p = System.Diagnostics.Process.GetProcessById((int)pid);
              if (p.ProcessName.ToLower().IndexOf("vibe") >= 0 || p.ProcessName.ToLower().IndexOf("electron") >= 0) {
                Console.WriteLine(string.Format("PID: {0} ({1}), Vis: {2}, Rect: [{3},{4} {5}x{6}], Title: '{7}'",
                  pid, p.ProcessName, vis, r.Left, r.Top, w, h, sb.ToString()));
              }
            } catch {}
            return true;
          }, IntPtr.Zero);
        }
      }
"@
    [WinHelper]::Dump()
  `;
  const res = execSync(`powershell -NoProfile -Command "${psScript.replace(/"/g, '\\"')}"`, { encoding: 'utf8' });
  console.log('Result:\n', res);
} catch (e) {
  console.error(e.message);
}
