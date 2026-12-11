import { describe, it, expect, beforeEach, vi } from 'vitest';
import { usePlayerStore } from '../src/store/usePlayerStore';

describe('Spotify Free Native Compatibility (GSMTC)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes with default native session state', () => {
    const state = usePlayerStore.getState();
    expect(state.spotifyNativeSession).toBeNull();
    expect(typeof state.spotifyConnectionState).toBe('string');
  });

  it('populates playback state from native GSMTC session for Spotify Free users', async () => {
    const mockNativeData = {
      available: true,
      state: 'Spotify playing',
      isSpotify: true,
      title: 'Test Free Song',
      artist: 'Free Artist',
      album: 'Free Album',
      artwork: null,
      isPlaying: true,
      status: 'Playing',
      timeline: { position: 42.5, duration: 210.0 },
      controls: { canPlay: false, canPause: true, canNext: true, canPrev: true },
    };

    window.electronAPI = {
      ...window.electronAPI,
      windowsGetActiveMediaSession: vi.fn().mockResolvedValue(mockNativeData),
    };

    const store = usePlayerStore.getState();
    await store.pollSpotifyPlayback();

    const updated = usePlayerStore.getState();
    expect(updated.spotifyConnectionState).toBe('Spotify playing');
    expect(updated.spotifyPlayback).not.toBeNull();
    expect(updated.spotifyPlayback.item.title).toBe('Test Free Song');
    expect(updated.spotifyPlayback.item.artist).toBe('Free Artist');
    expect(updated.spotifyPlayback.isPlaying).toBe(true);
    expect(updated.spotifyPlayback.progress).toBe(42.5);
    expect(updated.spotifyPlayback.duration).toBe(210.0);
    expect(updated.spotifyPlayback.isNative).toBe(true);
  });

  it('routes unified controls to native Windows SMTC when on Spotify Free', async () => {
    const mockSendControl = vi.fn().mockResolvedValue({ success: true });
    window.electronAPI = {
      ...window.electronAPI,
      windowsSendSessionControl: mockSendControl,
    };

    const store = usePlayerStore.getState();
    usePlayerStore.setState({
      mediaSource: 'spotify',
      spotifyPlayback: {
        isPlaying: false,
        isNative: true,
        item: { title: 'Test Track' },
      },
    });

    // Toggle play
    await store.unifiedTogglePlay();
    expect(mockSendControl).toHaveBeenCalledWith('play', 'spotify');

    // Next track
    await store.unifiedNext();
    expect(mockSendControl).toHaveBeenCalledWith('next', 'spotify');

    // Previous track
    await store.unifiedPrevious();
    expect(mockSendControl).toHaveBeenCalledWith('prev', 'spotify');
  });
});
