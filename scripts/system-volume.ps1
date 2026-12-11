param (
    [string]$Action = "set",
    [double]$Level = 1.0,
    [bool]$Mute = $false
)

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAudioEndpointVolume {
    [PreserveSig] int RegisterControlChangeNotify(IntPtr pNotify);
    [PreserveSig] int UnregisterControlChangeNotify(IntPtr pNotify);
    [PreserveSig] int GetChannelCount(out uint pnChannelCount);
    [PreserveSig] int SetMasterVolumeLevel(float fLevelDB, Guid pguidEventContext);
    [PreserveSig] int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
    [PreserveSig] int GetMasterVolumeLevel(out float pfLevelDB);
    [PreserveSig] int GetMasterVolumeLevelScalar(out float pfLevel);
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool pbMute);
}

[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IMMDevice {
    [PreserveSig] int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
}

[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IMMDeviceEnumerator {
    [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr ppDevices);
    [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IntPtr ppDevice);
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
public class MMDeviceEnumeratorComObject { }

public class MasterVolumeControl {
    public static float GetVolume() {
        var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
        IntPtr pDev;
        enumerator.GetDefaultAudioEndpoint(0, 1, out pDev);
        var dev = (IMMDevice)Marshal.GetObjectForIUnknown(pDev);
        var iid = typeof(IAudioEndpointVolume).GUID;
        object o;
        dev.Activate(ref iid, 0, IntPtr.Zero, out o);
        var ep = (IAudioEndpointVolume)o;
        float vol;
        ep.GetMasterVolumeLevelScalar(out vol);
        Marshal.Release(pDev);
        return vol;
    }

    public static bool GetMute() {
        var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
        IntPtr pDev;
        enumerator.GetDefaultAudioEndpoint(0, 1, out pDev);
        var dev = (IMMDevice)Marshal.GetObjectForIUnknown(pDev);
        var iid = typeof(IAudioEndpointVolume).GUID;
        object o;
        dev.Activate(ref iid, 0, IntPtr.Zero, out o);
        var ep = (IAudioEndpointVolume)o;
        bool mute;
        ep.GetMute(out mute);
        Marshal.Release(pDev);
        return mute;
    }

    public static void SetVolume(float level) {
        var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
        IntPtr pDev;
        enumerator.GetDefaultAudioEndpoint(0, 1, out pDev);
        var dev = (IMMDevice)Marshal.GetObjectForIUnknown(pDev);
        var iid = typeof(IAudioEndpointVolume).GUID;
        object o;
        dev.Activate(ref iid, 0, IntPtr.Zero, out o);
        var ep = (IAudioEndpointVolume)o;
        ep.SetMasterVolumeLevelScalar(level, Guid.Empty);
        Marshal.Release(pDev);
    }

    public static void SetMute(bool mute) {
        var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
        IntPtr pDev;
        enumerator.GetDefaultAudioEndpoint(0, 1, out pDev);
        var dev = (IMMDevice)Marshal.GetObjectForIUnknown(pDev);
        var iid = typeof(IAudioEndpointVolume).GUID;
        object o;
        dev.Activate(ref iid, 0, IntPtr.Zero, out o);
        var ep = (IAudioEndpointVolume)o;
        ep.SetMute(mute, Guid.Empty);
        Marshal.Release(pDev);
    }
}
"@ -ErrorAction SilentlyContinue

try {
    if ($Action -eq "get") {
        $vol = [MasterVolumeControl]::GetVolume()
        $mute = [MasterVolumeControl]::GetMute()
        $res = @{ volume = [Math]::Round($vol, 2); isMuted = [bool]$mute }
        $res | ConvertTo-Json -Compress
    } elseif ($Action -eq "set") {
        [MasterVolumeControl]::SetVolume([float]$Level)
        $res = @{ success = $true; volume = [Math]::Round($Level, 2) }
        $res | ConvertTo-Json -Compress
    } elseif ($Action -eq "mute") {
        [MasterVolumeControl]::SetMute($Mute)
        $res = @{ success = $true; isMuted = [bool]$Mute }
        $res | ConvertTo-Json -Compress
    }
} catch {
    $errRes = @{ success = $false; error = $_.Exception.Message }
    $errRes | ConvertTo-Json -Compress
}
