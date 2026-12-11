param (
    [string]$command
)

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WindowsMediaBridge {
    [DllImport("user32.dll")]
    public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    public static void Send(string cmd) {
        byte vk = 0;
        if (cmd == "play_pause") vk = 0xB3;
        else if (cmd == "next") vk = 0xB0;
        else if (cmd == "prev") vk = 0xB1;
        else if (cmd == "stop") vk = 0xB2;
        
        if (vk != 0) {
            keybd_event(vk, 0, 0, UIntPtr.Zero);
            keybd_event(vk, 0, 2, UIntPtr.Zero);
        }
    }
}
"@ -ErrorAction SilentlyContinue

[WindowsMediaBridge]::Send($command)
Write-Output "OK"
