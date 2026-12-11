<#
.SYNOPSIS
  Windows GSMTC (Global System Media Transport Controls) Native Bridge for VIBE
  Retrieves active media sessions, especially Spotify Desktop (Free & Premium),
  extracts metadata, album art stream to base64, timeline, and controls playback.
#>
param (
    [string]$Action = "get",
    [string]$Target = "spotify",
    [double]$Position = 0
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { 
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' 
})[0]

function Await-Operation($op, $type) {
    if ($null -eq $op) { return $null }
    $task = $asTaskGeneric.MakeGenericMethod($type).Invoke($null, @($op))
    if ($task.Wait(2500)) {
        return $task.Result
    }
    return $null
}

# Add fallback user32 keybd_event for media keys
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NativeMediaKeys {
    [DllImport("user32.dll")]
    public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    public static void Send(string cmd) {
        byte vk = 0;
        if (cmd == "play" || cmd == "pause" || cmd == "toggle") vk = 0xB3; // VK_MEDIA_PLAY_PAUSE
        else if (cmd == "next") vk = 0xB0; // VK_MEDIA_NEXT_TRACK
        else if (cmd == "prev") vk = 0xB1; // VK_MEDIA_PREV_TRACK
        else if (cmd == "stop") vk = 0xB2; // VK_MEDIA_STOP
        
        if (vk != 0) {
            keybd_event(vk, 0, 0, UIntPtr.Zero);
            keybd_event(vk, 0, 2, UIntPtr.Zero);
        }
    }

    public static void SendCtrlKey(byte key) {
        const byte VK_CONTROL = 0x11;
        keybd_event(VK_CONTROL, 0, 0, UIntPtr.Zero);
        keybd_event(key, 0, 0, UIntPtr.Zero);
        keybd_event(key, 0, 2, UIntPtr.Zero);
        keybd_event(VK_CONTROL, 0, 2, UIntPtr.Zero);
    }
}
"@ -ErrorAction SilentlyContinue

try {
    [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media, ContentType=WindowsRuntime] | Out-Null
    $mgrOp = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
    $mgr = Await-Operation $mgrOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

    if ($null -eq $mgr) {
        $result = @{
            available = $false
            state = "Media session unavailable"
            error = "Could not initialize GSMTC Session Manager"
        }
        $result | ConvertTo-Json -Compress
        exit 0
    }

    $sessions = $mgr.GetSessions()
    $targetSession = $null

    # Search for Spotify session first if requested
    if ($Target -eq "spotify" -or $Target -eq "any") {
        foreach ($s in $sessions) {
            $appId = $s.SourceAppUserModelId
            if ($appId -match "Spotify") {
                $targetSession = $s
                break
            }
        }
    }

    # If no Spotify session found and Target is any, or fallback to current
    if ($null -eq $targetSession) {
        if ($Target -ne "spotify") {
            $targetSession = $mgr.GetCurrentSession()
            if ($null -eq $targetSession -and $sessions.Count -gt 0) {
                $targetSession = $sessions[0]
            }
        }
    }

    if ($null -eq $targetSession) {
        # Check if Spotify process is running
        $spotifyProc = Get-Process -Name "*spotify*" -ErrorAction SilentlyContinue | Select-Object -First 1
        $stateText = if ($spotifyProc) { "Spotify detected (idle)" } else { "Media session unavailable" }
        
        $result = @{
            available = $false
            state = $stateText
            isSpotifyRunning = ($null -ne $spotifyProc)
            target = $Target
            sessionsCount = $sessions.Count
        }
        $result | ConvertTo-Json -Compress
        exit 0
    }

    # Handle control actions
    if ($Action -ne "get") {
        $actionSuccess = $false
        try {
            if ($Action -eq "play") {
                $op = $targetSession.TryPlayAsync()
                $actionSuccess = Await-Operation $op ([System.Boolean])
            } elseif ($Action -eq "pause") {
                $op = $targetSession.TryPauseAsync()
                $actionSuccess = Await-Operation $op ([System.Boolean])
            } elseif ($Action -eq "toggle") {
                $op = $targetSession.TryTogglePlayPauseAsync()
                $actionSuccess = Await-Operation $op ([System.Boolean])
            } elseif ($Action -eq "next") {
                $op = $targetSession.TrySkipNextAsync()
                $actionSuccess = Await-Operation $op ([System.Boolean])
            } elseif ($Action -eq "prev") {
                $op = $targetSession.TrySkipPreviousAsync()
                $actionSuccess = Await-Operation $op ([System.Boolean])
            } elseif ($Action -eq "seek") {
                $ticks = [Int64]($Position * 10000000)
                $op = $targetSession.TryChangePlaybackPositionAsync($ticks)
                $actionSuccess = Await-Operation $op ([System.Boolean])
            } elseif ($Action -eq "shuffle") {
                $pb = $targetSession.GetPlaybackInfo()
                $desiredShuffle = if ($Position -ge 0) { ($Position -gt 0.5) } else { -not [bool]$pb.IsShuffleActive }
                $op = $targetSession.TryChangeShuffleActiveAsync($desiredShuffle)
                $actionSuccess = Await-Operation $op ([System.Boolean])
                if (-not $actionSuccess) {
                    [NativeMediaKeys]::SendCtrlKey(0x53) # VK_S (Spotify Ctrl+S toggles shuffle)
                    $actionSuccess = $true
                }
            } elseif ($Action -eq "repeat") {
                $modeEnum = [Windows.Media.MediaPlaybackAutoRepeatMode]::None
                if ($Position -eq 1) {
                    $modeEnum = [Windows.Media.MediaPlaybackAutoRepeatMode]::Track
                } elseif ($Position -eq 2) {
                    $modeEnum = [Windows.Media.MediaPlaybackAutoRepeatMode]::List
                } else {
                    $pb = $targetSession.GetPlaybackInfo()
                    $currentMode = [int]$pb.AutoRepeatMode
                    if ($currentMode -eq 0) { $modeEnum = [Windows.Media.MediaPlaybackAutoRepeatMode]::List }
                    elseif ($currentMode -eq 2) { $modeEnum = [Windows.Media.MediaPlaybackAutoRepeatMode]::Track }
                    else { $modeEnum = [Windows.Media.MediaPlaybackAutoRepeatMode]::None }
                }
                $op = $targetSession.TryChangeAutoRepeatModeAsync($modeEnum)
                $actionSuccess = Await-Operation $op ([System.Boolean])
                if (-not $actionSuccess) {
                    [NativeMediaKeys]::SendCtrlKey(0x52) # VK_R (Spotify Ctrl+R toggles repeat)
                    $actionSuccess = $true
                }
            }
        } catch {
            $actionSuccess = $false
        }

        # Fallback to keybd_event if Try*Async did not succeed
        if (-not $actionSuccess) {
            [NativeMediaKeys]::Send($Action)
            $actionSuccess = $true
        }

        # Short delay to allow OS state to update
        Start-Sleep -Milliseconds 50
    }

    # Retrieve media properties
    $mediaPropsOp = $targetSession.TryGetMediaPropertiesAsync()
    $props = Await-Operation $mediaPropsOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])

    # Retrieve playback info
    $playback = $targetSession.GetPlaybackInfo()
    $statusString = "Closed"
    $isPlaying = $false

    if ($null -ne $playback) {
        $statusNum = [int]$playback.PlaybackStatus
        # 0=Closed, 1=Opened, 2=Changing, 3=Stopped, 4=Playing, 5=Paused
        switch ($statusNum) {
            4 { $statusString = "Playing"; $isPlaying = $true }
            5 { $statusString = "Paused"; $isPlaying = $false }
            3 { $statusString = "Stopped"; $isPlaying = $false }
            1 { $statusString = "Opened"; $isPlaying = $false }
            default { $statusString = "Closed"; $isPlaying = $false }
        }
    }

    # Retrieve timeline properties
    $timeline = $targetSession.GetTimelineProperties()
    $position = 0
    $duration = 0
    if ($null -ne $timeline) {
        $position = [Math]::Round($timeline.Position.TotalSeconds, 1)
        $duration = [Math]::Round($timeline.EndTime.TotalSeconds, 1)
    }

    # Extract base64 thumbnail if available
    $thumbnailBase64 = $null
    if ($null -ne $props -and $null -ne $props.Thumbnail) {
        try {
            $thumbStreamOp = $props.Thumbnail.OpenReadAsync()
            $thumbStream = Await-Operation $thumbStreamOp ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
            if ($null -ne $thumbStream -and $thumbStream.Size -gt 0) {
                $netStream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($thumbStream)
                $memStream = New-Object System.IO.MemoryStream
                $netStream.CopyTo($memStream)
                $bytes = $memStream.ToArray()
                $contentType = if ($thumbStream.ContentType) { $thumbStream.ContentType } else { "image/jpeg" }
                $thumbnailBase64 = "data:$contentType;base64," + [Convert]::ToBase64String($bytes)
                $memStream.Dispose()
                $netStream.Dispose()
            }
        } catch {
            $thumbnailBase64 = $null
        }
    }

    $isSpotify = ($targetSession.SourceAppUserModelId -match "Spotify")
    $stateName = if ($isSpotify) {
        if ($isPlaying) { "Spotify playing" } else { "Spotify paused" }
    } else {
        if ($isPlaying) { "Media playing" } else { "Media paused" }
    }

    $controls = @{
        canPlay = if ($playback) { [bool]$playback.Controls.IsPlayEnabled } else { $true }
        canPause = if ($playback) { [bool]$playback.Controls.IsPauseEnabled } else { $true }
        canNext = if ($playback) { [bool]$playback.Controls.IsNextEnabled } else { $true }
        canPrev = if ($playback) { [bool]$playback.Controls.IsPreviousEnabled } else { $true }
        canShuffle = if ($playback) { [bool]$playback.Controls.IsShuffleEnabled } else { $true }
        canRepeat = if ($playback) { [bool]$playback.Controls.IsRepeatEnabled } else { $true }
    }

    $output = @{
        available = $true
        state = $stateName
        appId = $targetSession.SourceAppUserModelId
        isSpotify = $isSpotify
        title = if ($props) { $props.Title } else { "" }
        artist = if ($props) { $props.Artist } else { "" }
        album = if ($props) { $props.AlbumTitle } else { "" }
        albumArtist = if ($props) { $props.AlbumArtist } else { "" }
        artwork = $thumbnailBase64
        status = $statusString
        isPlaying = $isPlaying
        isShuffle = if ($null -ne $playback -and $null -ne $playback.IsShuffleActive) { [bool]$playback.IsShuffleActive } else { $false }
        repeatMode = if ($null -ne $playback) { [int]$playback.AutoRepeatMode } else { 0 }
        timeline = @{
            position = $position
            duration = $duration
        }
        controls = $controls
    }

    $output | ConvertTo-Json -Compress -Depth 4
} catch {
    $errObj = @{
        available = $false
        state = "Media session unavailable"
        error = $_.Exception.Message
    }
    $errObj | ConvertTo-Json -Compress
}
