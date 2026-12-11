$source = @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public class WinFinder {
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

    public static List<string> FindWindows(uint targetPid) {
        var list = new List<string>();
        EnumWindows((hWnd, lParam) => {
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            if (pid == targetPid) {
                var sb = new StringBuilder(256);
                GetWindowText(hWnd, sb, 256);
                RECT r;
                GetWindowRect(hWnd, out r);
                bool vis = IsWindowVisible(hWnd);
                list.Add(string.Format("hWnd: 0x{0:X}, Vis: {1}, Rect: [{2}, {3}, {4}, {5}], Title: '{6}'",
                    hWnd.ToInt64(), vis, r.Left, r.Top, r.Right - r.Left, r.Bottom - r.Top, sb.ToString()));
            }
            return true;
        }, IntPtr.Zero);
        return list;
    }
}
'@

Add-Type -TypeDefinition $source

$procs = Get-Process | Where-Object { $_.ProcessName -like '*VIBE*' -or $_.ProcessName -like '*electron*' }
foreach ($p in $procs) {
    $wins = [WinFinder]::FindWindows($p.Id)
    if ($wins.Count -gt 0) {
        Write-Host "Process $($p.ProcessName) ($($p.Id)):"
        foreach ($w in $wins) {
            Write-Host "  $w"
        }
    }
}
