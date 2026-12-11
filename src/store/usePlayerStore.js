import { create } from 'zustand';
import { INITIAL_TRACKS, MOCK_LIBRARY } from '../data/mockTracks';
import { audioEngine } from '../audio/audioEngine';
import { spotifyService } from '../services/spotifyService';
import { artworkService } from '../services/artworkService';
import {
  DEFAULT_APPEARANCE,
  DEFAULT_PLAYER_SETTINGS,
  DEFAULT_VISUALIZER_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  validateAppearance,
  validatePlayerSettings,
  validateVisualizerSettings,
  validateAudioSettings,
  applyAppearanceToDOM,
} from '../utils/settingsDefaults';

let saveTimeout = null;
let externalPollInterval = null;
let nativeListenersInitialized = false;

const DEFAULT_SHORTCUTS = {
  playPause: 'CommandOrControl+Alt+Space',
  next: 'CommandOrControl+Alt+Right',
  prev: 'CommandOrControl+Alt+Left',
  toggleWindow: 'CommandOrControl+Alt+V',
};

export const usePlayerStore = create((set, get) => ({
  // Native Windows Desktop Settings & State
  isSettingsOpen: false,
  hasCompletedOnboarding: false,
  appVersion: '1.0.0',
  isCheckingForUpdates: false,
  updateStatus: null, // null | 'checking' | 'latest'
  launchAtStartup: false,
  alwaysOnTop: true,
  minimizeToTray: true,
  rememberPosition: true,
  defaultMode: 'compact', // 'compact' | 'expanded'
  shortcuts: { ...DEFAULT_SHORTCUTS },
  shortcutStatus: {},

  // Onboarding Actions
  completeOnboarding: () => {
    set({ hasCompletedOnboarding: true });
    get().persistData();
  },
  resetOnboarding: () => {
    set({ hasCompletedOnboarding: false });
    get().persistData();
  },

  // Update Architecture Action
  checkForUpdates: async () => {
    set({ isCheckingForUpdates: true, updateStatus: 'checking' });
    setTimeout(() => {
      set({
        isCheckingForUpdates: false,
        updateStatus: 'latest',
      });
      setTimeout(() => {
        set({ updateStatus: null });
      }, 5000);
    }, 1200);
  },

  // Volume Stepping (Keyboard shortcuts)
  adjustVolume: (delta) => {
    const { volume } = get();
    const newVol = Math.max(0, Math.min(1, Math.round((volume + delta) * 100) / 100));
    get().unifiedSetVolume(newVol);
  },

  // Personalization Slices
  appearance: { ...DEFAULT_APPEARANCE },
  playerSettings: { ...DEFAULT_PLAYER_SETTINGS },
  audioSettings: { ...DEFAULT_AUDIO_SETTINGS },
  audioOutputDevices: [],

  // Unified Media Controller Source
  mediaSource: 'local', // 'local' | 'spotify' | 'windows'
  
  // External Spotify state
  spotifyConnected: false,
  spotifyClientId: '',
  spotifyPlayback: null,
  spotifyError: null,
  spotifyNativeSession: null,
  spotifyConnectionState: 'Media session unavailable', // 'Spotify detected' | 'Spotify playing' | 'Spotify paused' | 'No active media session' | 'Media session unavailable' | 'Control unsupported'
  spotifyQueue: [],
  spotifySessionHistory: [],
  spotifyQueueRestricted: false,

  // External Windows media session state
  windowsSessions: [],
  windowsPlaying: false,
  activeWindowsSession: null,

  // Local Playback state
  currentTrack: INITIAL_TRACKS[0],
  isPlaying: false,
  progress: 0,
  duration: INITIAL_TRACKS[0]?.duration || 180,
  volume: 0.75,
  isMuted: false,
  isShuffle: false,
  playbackMode: 'none', // 'none' (off) | 'all' (repeat all) | 'one' (repeat one)
  playbackError: null,
  
  // Widget interface state
  isExpanded: false,
  isPinned: false,
  isHovered: false,
  isInteractingWithQueue: false,
  activeTab: 'queue', // 'queue' | 'library'
  libraryView: 'all', // 'all' | 'albums' | 'artists' | 'playlists' | 'favorites' | 'recent'
  selectedAlbum: null,
  selectedArtist: null,
  selectedPlaylistId: null,
  searchQuery: '',
  sortBy: 'title', // 'title' | 'artist' | 'album' | 'dateAdded' | 'duration'
  sortOrder: 'asc', // 'asc' | 'desc'
  
  // Visualizer controls & preferences
  visualizerEnabled: true,
  visualizerMode: 'bars', // 'bars' | 'wave' | 'circle'
  visualizerColor: 'neon', // 'neon' | 'cyber' | 'emerald' | 'sunset' | 'aurora' | 'monochrome'
  visualizerSensitivity: 1.0, // 0.5 to 2.5
  visualizerBarCount: 32, // 16, 24, 32, 48, 64
  visualizerSpeed: 0.82, // smoothingTimeConstant: 0.6 to 0.95
  visualizerSize: 'standard', // 'compact' | 'standard'

  // Queue & History state
  queue: INITIAL_TRACKS.slice(1),
  history: [],
  mockLibraryIndex: 0,

  // Library & Metadata
  library: [],
  playlists: [],
  favorites: [], // array of track IDs
  recentlyPlayed: [], // array of { trackId, track, lastPlayedAt, playCount }
  isImporting: false,
  importNotification: null,

  // Settings & Window Actions
  toggleSettings: () => set((state) => ({ isSettingsOpen: !state.isSettingsOpen })),
  setSettingsOpen: (open) => set({ isSettingsOpen: Boolean(open) }),

  // Personalization: Appearance Actions with Real-Time Live DOM Preview
  updateAppearance: (partial) => {
    const current = get().appearance;
    const merged = validateAppearance({ ...current, ...partial });
    set({ appearance: merged });
    applyAppearanceToDOM(merged);
    get().persistData();
  },

  // Personalization: Player Settings Actions
  updatePlayerSettings: (partial) => {
    const current = get().playerSettings;
    const merged = validatePlayerSettings({ ...current, ...partial });
    set({
      playerSettings: merged,
      alwaysOnTop: merged.alwaysOnTop,
      defaultMode: merged.defaultMode,
      rememberPosition: merged.rememberPosition,
      minimizeToTray: merged.minimizeToTray,
    });

    if (partial.alwaysOnTop !== undefined && window.electronAPI?.setAlwaysOnTop) {
      window.electronAPI.setAlwaysOnTop(merged.alwaysOnTop);
    }
    get().persistData();
  },

  // Personalization: Visualizer Settings Actions
  updateVisualizerSettings: (partial) => {
    const current = {
      visualizerEnabled: get().visualizerEnabled,
      visualizerMode: get().visualizerMode,
      visualizerSensitivity: get().visualizerSensitivity,
      visualizerBarCount: get().visualizerBarCount,
      visualizerSpeed: get().visualizerSpeed,
      visualizerSize: get().visualizerSize,
    };
    const merged = validateVisualizerSettings({ ...current, ...partial });
    set({
      visualizerEnabled: merged.visualizerEnabled,
      visualizerMode: merged.visualizerMode,
      visualizerSensitivity: merged.visualizerSensitivity,
      visualizerBarCount: merged.visualizerBarCount,
      visualizerSpeed: merged.visualizerSpeed,
      visualizerSize: merged.visualizerSize,
    });
    audioEngine.setSmoothing(merged.visualizerSpeed);
    get().persistData();
  },

  // Personalization: Audio Settings Actions
  updateAudioSettings: async (partial) => {
    const current = get().audioSettings;
    const merged = validateAudioSettings({ ...current, ...partial });
    set({ audioSettings: merged });

    if (partial.defaultVolume !== undefined) {
      set({ volume: merged.defaultVolume });
      audioEngine.setVolume(merged.defaultVolume);
    }

    if (partial.audioOutputDevice !== undefined) {
      await audioEngine.setAudioOutput(merged.audioOutputDevice);
    }

    if (partial.defaultRepeat !== undefined) {
      set({ playbackMode: merged.defaultRepeat });
    }

    get().persistData();
  },

  // Enumerate Audio Output Devices
  fetchAudioOutputs: async () => {
    const devices = await audioEngine.getAudioOutputs();
    set({ audioOutputDevices: devices });
  },

  // Reset Preferences to Factory Defaults
  resetSettingsCategory: (category) => {
    if (category === 'appearance' || category === 'all') {
      const def = { ...DEFAULT_APPEARANCE };
      set({ appearance: def });
      applyAppearanceToDOM(def);
    }
    if (category === 'player' || category === 'all') {
      const def = { ...DEFAULT_PLAYER_SETTINGS };
      set({
        playerSettings: def,
        alwaysOnTop: def.alwaysOnTop,
        defaultMode: def.defaultMode,
        rememberPosition: def.rememberPosition,
        minimizeToTray: def.minimizeToTray,
      });
      if (window.electronAPI?.setAlwaysOnTop) {
        window.electronAPI.setAlwaysOnTop(def.alwaysOnTop);
      }
    }
    if (category === 'visualizer' || category === 'all') {
      const def = { ...DEFAULT_VISUALIZER_SETTINGS };
      set({
        visualizerEnabled: def.visualizerEnabled,
        visualizerMode: def.visualizerMode,
        visualizerSensitivity: def.visualizerSensitivity,
        visualizerBarCount: def.visualizerBarCount,
        visualizerSpeed: def.visualizerSpeed,
        visualizerSize: def.visualizerSize,
      });
      audioEngine.setSmoothing(def.visualizerSpeed);
    }
    if (category === 'audio' || category === 'all') {
      const def = { ...DEFAULT_AUDIO_SETTINGS };
      set({
        audioSettings: def,
        volume: def.defaultVolume,
        playbackMode: def.defaultRepeat,
      });
      audioEngine.setVolume(def.defaultVolume);
      audioEngine.setAudioOutput(def.audioOutputDevice);
    }
    get().persistData();
  },

  setLaunchAtStartup: async (enabled) => {
    const val = Boolean(enabled);
    set({ launchAtStartup: val });
    if (window.electronAPI?.setLoginItemSettings) {
      const res = await window.electronAPI.setLoginItemSettings(val);
      if (res?.openAtLogin !== undefined) {
        set({ launchAtStartup: res.openAtLogin });
      }
    }
    get().persistData();
  },

  setAlwaysOnTop: (enabled) => {
    const val = Boolean(enabled);
    set({ alwaysOnTop: val });
    if (window.electronAPI?.setAlwaysOnTop) {
      window.electronAPI.setAlwaysOnTop(val);
    }
    get().updatePlayerSettings({ alwaysOnTop: val });
  },

  setMinimizeToTray: (enabled) => {
    set({ minimizeToTray: Boolean(enabled) });
    get().updatePlayerSettings({ minimizeToTray: Boolean(enabled) });
  },

  setRememberPosition: (enabled) => {
    set({ rememberPosition: Boolean(enabled) });
    get().updatePlayerSettings({ rememberPosition: Boolean(enabled) });
  },

  setDefaultMode: (mode) => {
    if (mode === 'compact' || mode === 'expanded') {
      set({ defaultMode: mode });
      get().updatePlayerSettings({ defaultMode: mode });
    }
  },

  updateShortcuts: async (newShortcuts) => {
    const merged = { ...get().shortcuts, ...newShortcuts };
    set({ shortcuts: merged });
    if (window.electronAPI?.registerShortcuts) {
      const res = await window.electronAPI.registerShortcuts(merged);
      if (res?.status) {
        set({ shortcutStatus: res.status });
      }
    }
    get().persistData();
  },

  resetPosition: async () => {
    if (window.electronAPI?.resetPosition) {
      await window.electronAPI.resetPosition();
    }
  },

  quitApp: () => {
    if (window.electronAPI?.quit) {
      window.electronAPI.quit();
    } else if (window.electronAPI?.close) {
      window.electronAPI.close();
    }
  },

  // Initialize unified database, Spotify service, and Native Windows Listeners
  initData: async () => {
    // Initialize Spotify tokens
    await spotifyService.init();
    set({
      spotifyConnected: spotifyService.isAuthorized,
      spotifyClientId: spotifyService.tokens?.clientId || '',
    });

    // Populate available audio output devices
    get().fetchAudioOutputs();

    // Register Native System Tray & Shortcut listeners once
    if (!nativeListenersInitialized) {
      nativeListenersInitialized = true;

      if (window.electronAPI?.onTrayAction) {
        window.electronAPI.onTrayAction((action) => {
          if (action === 'play_pause') {
            get().unifiedTogglePlay();
          } else if (action === 'next') {
            get().unifiedNext();
          } else if (action === 'prev') {
            get().unifiedPrevious();
          } else if (action === 'open_settings') {
            set({ isSettingsOpen: true, isPinned: true });
          }
        });
      }

      if (window.electronAPI?.onShortcutAction) {
        window.electronAPI.onShortcutAction((action) => {
          if (action === 'play_pause') {
            get().unifiedTogglePlay();
          } else if (action === 'next') {
            get().unifiedNext();
          } else if (action === 'prev') {
            get().unifiedPrevious();
          }
        });
      }

      if (window.electronAPI?.onOpenTrack) {
        window.electronAPI.onOpenTrack((track) => {
          get().openAndPlayLocalTrack(track);
        });
      }

      if (window.electronAPI?.systemGetVolume) {
        window.electronAPI.systemGetVolume().then((res) => {
          if (res && typeof res.volume === 'number') {
            set({ volume: res.volume, isMuted: Boolean(res.isMuted) });
          }
        }).catch(() => {});
      }
    }

    if (window.electronAPI?.loadData) {
      try {
        const data = await window.electronAPI.loadData();
        if (data && typeof data === 'object') {
          const updates = {};
          if (Array.isArray(data.library) && data.library.length > 0) {
            updates.library = data.library;
          }
          if (Array.isArray(data.playlists)) {
            updates.playlists = data.playlists;
          }
          if (Array.isArray(data.favorites)) {
            updates.favorites = data.favorites;
          }
          if (Array.isArray(data.recentlyPlayed)) {
            updates.recentlyPlayed = data.recentlyPlayed;
          }
          if (Array.isArray(data.queue) && data.queue.length > 0) {
            updates.queue = data.queue;
          }
          if (data.currentTrack) {
            updates.currentTrack = data.currentTrack;
            updates.duration = data.currentTrack.duration || 180;
          }

          // First-launch Onboarding Restore
          if (typeof data.hasCompletedOnboarding === 'boolean') {
            updates.hasCompletedOnboarding = data.hasCompletedOnboarding;
          } else if (Array.isArray(data.library) && data.library.length > 0) {
            updates.hasCompletedOnboarding = true;
          }

          // Appearance Personalization Restore
          if (data.appearance) {
            const validated = validateAppearance(data.appearance);
            updates.appearance = validated;
            applyAppearanceToDOM(validated);
          } else {
            applyAppearanceToDOM(DEFAULT_APPEARANCE);
          }

          // Player Settings Restore
          if (data.playerSettings) {
            const validatedPS = validatePlayerSettings(data.playerSettings);
            updates.playerSettings = validatedPS;
            updates.alwaysOnTop = validatedPS.alwaysOnTop;
            updates.defaultMode = validatedPS.defaultMode;
            updates.minimizeToTray = validatedPS.minimizeToTray;
            updates.rememberPosition = validatedPS.rememberPosition;
            if (validatedPS.defaultMode === 'expanded') {
              updates.isPinned = true;
            }
          }

          // Visualizer Settings Restore
          if (data.visualizerPreferences) {
            const vp = validateVisualizerSettings(data.visualizerPreferences);
            updates.visualizerEnabled = vp.visualizerEnabled;
            updates.visualizerMode = vp.visualizerMode;
            updates.visualizerSensitivity = vp.visualizerSensitivity;
            updates.visualizerBarCount = vp.visualizerBarCount;
            updates.visualizerSpeed = vp.visualizerSpeed;
            updates.visualizerSize = vp.visualizerSize;
            audioEngine.setSmoothing(vp.visualizerSpeed);
          }

          // Audio Settings Restore & Resume Playback
          if (data.audioSettings) {
            const as = validateAudioSettings(data.audioSettings);
            updates.audioSettings = as;
            updates.volume = as.defaultVolume;
            updates.playbackMode = as.defaultRepeat;
            audioEngine.setVolume(as.defaultVolume);

            if (as.audioOutputDevice && as.audioOutputDevice !== 'default') {
              audioEngine.setAudioOutput(as.audioOutputDevice);
            }

            if (as.resumePlayback && typeof data.savedProgress === 'number') {
              updates.progress = data.savedProgress;
            }
          }

          // Legacy appSettings fallback
          if (data.appSettings) {
            const legacy = data.appSettings;
            if (typeof legacy.launchAtStartup === 'boolean') updates.launchAtStartup = legacy.launchAtStartup;
            if (legacy.shortcuts && typeof legacy.shortcuts === 'object') {
              updates.shortcuts = { ...DEFAULT_SHORTCUTS, ...legacy.shortcuts };
            }
          }

          // Check live Windows login item settings
          if (window.electronAPI?.getLoginItemSettings) {
            try {
              const loginSettings = await window.electronAPI.getLoginItemSettings();
              if (loginSettings && typeof loginSettings.openAtLogin === 'boolean') {
                updates.launchAtStartup = loginSettings.openAtLogin;
              }
            } catch (e) {}
          }

          // Check live shortcut registration status
          if (window.electronAPI?.getShortcutsStatus) {
            try {
              const scStatus = await window.electronAPI.getShortcutsStatus();
              if (scStatus) updates.shortcutStatus = scStatus;
            } catch (e) {}
          }

          set(updates);
        }
      } catch (err) {
        console.warn('[Store] Could not load persisted data:', err);
      }
    }

    if (window.electronAPI?.consumePendingTrack) {
      try {
        const pendingTrack = await window.electronAPI.consumePendingTrack();
        if (pendingTrack) {
          get().openAndPlayLocalTrack(pendingTrack);
        }
      } catch (err) {
        console.warn('[Store] Could not consume pending track:', err);
      }
    }
  },

  // Save full state to Electron persistent database
  persistData: () => {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      if (window.electronAPI?.saveData) {
        const {
          library,
          playlists,
          favorites,
          recentlyPlayed,
          queue,
          currentTrack,
          progress,
          visualizerEnabled,
          visualizerMode,
          visualizerSensitivity,
          visualizerBarCount,
          visualizerSpeed,
          visualizerSize,
          appearance,
          playerSettings,
          audioSettings,
          launchAtStartup,
          shortcuts,
        } = get();

        window.electronAPI.saveData({
          version: 3,
          library,
          playlists,
          favorites,
          recentlyPlayed,
          queue,
          currentTrack,
          savedProgress: progress,
          appearance,
          playerSettings,
          audioSettings,
          hasCompletedOnboarding: get().hasCompletedOnboarding,
          visualizerPreferences: {
            visualizerEnabled,
            visualizerMode,
            visualizerSensitivity,
            visualizerBarCount,
            visualizerSpeed,
            visualizerSize,
          },
          appSettings: {
            launchAtStartup,
            alwaysOnTop: playerSettings.alwaysOnTop,
            minimizeToTray: playerSettings.minimizeToTray,
            rememberPosition: playerSettings.rememberPosition,
            defaultMode: playerSettings.defaultMode,
            shortcuts,
          },
        }).catch((err) => console.warn('[Store] Save failed:', err));
      }
    }, 300);
  },

  // Switch Active Media Source: 'local' | 'spotify' | 'windows'
  setMediaSource: (source) => {
    if (externalPollInterval) {
      clearInterval(externalPollInterval);
      externalPollInterval = null;
    }

    // Do not mix external playback with local audio engine: pause local audio when switching
    if (source !== 'local') {
      audioEngine.pause();
      set({ isPlaying: false });
    }

    set({ mediaSource: source, spotifyError: null });

    if (source === 'spotify') {
      get().pollSpotifyPlayback();
      externalPollInterval = setInterval(() => {
        get().pollSpotifyPlayback();
      }, 1800);
    } else if (source === 'windows') {
      get().refreshWindowsSessions();
      externalPollInterval = setInterval(() => {
        get().refreshWindowsSessions();
      }, 3000);
    }
  },

  // Spotify Operations
  connectSpotify: async (clientId) => {
    set({ spotifyError: null });
    try {
      const res = await spotifyService.startAuth(clientId);
      if (res.success) {
        set({
          spotifyConnected: true,
          spotifyClientId: clientId,
          importNotification: 'Connected to Spotify successfully!',
        });
        get().pollSpotifyPlayback();
      } else {
        set({ spotifyError: res.error || 'Failed to authenticate with Spotify' });
      }
    } catch (err) {
      set({ spotifyError: err.message });
    }
    setTimeout(() => set({ importNotification: null }), 3500);
  },

  disconnectSpotify: async () => {
    await spotifyService.disconnect();
    set({
      spotifyConnected: false,
      spotifyPlayback: null,
      importNotification: 'Disconnected from Spotify',
    });
    setTimeout(() => set({ importNotification: null }), 3000);
  },

  pollSpotifyPlayback: async () => {
    // 1. If authorized via Spotify Web API, check Web API first (for Premium users)
    let webPlayback = null;
    if (spotifyService.isAuthorized) {
      try {
        webPlayback = await spotifyService.getCurrentPlayback();
      } catch (err) {
        // Web API failed, fallback to native
      }
    }

    // 2. Query Windows GSMTC native helper (works for Spotify Free & Desktop)
    let nativeRes = null;
    if (window.electronAPI?.windowsGetActiveMediaSession) {
      try {
        nativeRes = await window.electronAPI.windowsGetActiveMediaSession('spotify');
      } catch (e) {
        console.warn('[Store] Native GSMTC query error:', e);
      }
    }

    // Determine connection state
    let state = 'Media session unavailable';
    if (nativeRes) {
      if (nativeRes.available) {
        if (nativeRes.isPlaying) {
          state = 'Spotify playing';
        } else if (nativeRes.status === 'Paused') {
          state = 'Spotify paused';
        } else {
          state = 'Spotify detected';
        }
      } else if (nativeRes.isSpotifyRunning) {
        state = 'No active media session';
      } else {
        state = 'Media session unavailable';
      }
    }

    set({ spotifyConnectionState: state, spotifyNativeSession: nativeRes });

    const wasSpotifyPlaying = Boolean(get().spotifyPlayback?.isPlaying);

    // Prefer Web API playback if active, otherwise use native session data
    if (webPlayback && webPlayback.item) {
      const updates = { spotifyPlayback: webPlayback, spotifyError: null };
      if (typeof webPlayback.shuffleState === 'boolean') {
        updates.isShuffle = webPlayback.shuffleState;
      }
      if (webPlayback.repeatState) {
        updates.playbackMode = webPlayback.repeatState === 'track' ? 'one' : webPlayback.repeatState === 'context' ? 'all' : 'none';
      }
      set(updates);
    } else if (nativeRes && nativeRes.available && nativeRes.title) {
      const currentPlayback = get().spotifyPlayback;
      let cover = nativeRes.artwork;
      if (!cover && currentPlayback?.item?.title === nativeRes.title && currentPlayback?.item?.cover) {
        cover = currentPlayback.item.cover;
      }

      const updates = {
        spotifyPlayback: {
          isPlaying: nativeRes.isPlaying,
          progress: nativeRes.timeline?.position || 0,
          duration: nativeRes.timeline?.duration || 180,
          item: {
            id: 'spotify-native',
            title: nativeRes.title,
            artist: nativeRes.artist || 'Spotify Artist',
            album: nativeRes.album || 'Spotify Desktop',
            cover: cover || null,
          },
          device: {
            name: 'Spotify Desktop (Free / Native SMTC)',
            type: 'Computer',
          },
          isNative: true,
        },
        spotifyError: null,
      };

      if (typeof nativeRes.isShuffle === 'boolean') {
        updates.isShuffle = nativeRes.isShuffle;
      }
      if (typeof nativeRes.repeatMode === 'number') {
        updates.playbackMode = nativeRes.repeatMode === 1 ? 'one' : nativeRes.repeatMode === 2 ? 'all' : 'none';
      }

      set(updates);

      // If album artwork is missing, resolve it via artworkService (iTunes 600x600 high-res)
      if (!cover && nativeRes.title) {
        artworkService.fetchArtwork(nativeRes.title, nativeRes.artist).then((resolvedCover) => {
          if (resolvedCover) {
            const latest = get().spotifyPlayback;
            if (latest?.item?.title === nativeRes.title && !latest.item.cover) {
              set({
                spotifyPlayback: {
                  ...latest,
                  item: { ...latest.item, cover: resolvedCover },
                },
              });
            }
          }
        });
      }
    } else if (!nativeRes || !nativeRes.available) {
      if (!webPlayback?.item) {
        set({ spotifyPlayback: null });
      }
    }

    const isNowSpotifyPlaying = Boolean(get().spotifyPlayback?.isPlaying);
    if (!wasSpotifyPlaying && isNowSpotifyPlaying && window.electronAPI?.showWindow) {
      window.electronAPI.showWindow();
    }

    // Track active song into Spotify session history
    const detectedTitle = webPlayback?.item?.title || nativeRes?.title;
    const detectedArtist = webPlayback?.item?.artist || nativeRes?.artist;
    const detectedAlbum = webPlayback?.item?.album || nativeRes?.album;
    const detectedCover = webPlayback?.item?.cover || nativeRes?.artwork || get().spotifyPlayback?.item?.cover;

    if (detectedTitle && detectedTitle !== 'Spotify' && detectedTitle !== 'No Title') {
      const history = get().spotifySessionHistory;
      if (history.length === 0 || history[0].title !== detectedTitle) {
        const entry = {
          id: `spotify-session-${Date.now()}`,
          title: detectedTitle,
          artist: detectedArtist || 'Spotify Artist',
          album: detectedAlbum || 'Spotify',
          cover: detectedCover || null,
          playedAt: Date.now(),
        };

        if (!entry.cover) {
          artworkService.fetchArtwork(detectedTitle, detectedArtist).then((art) => {
            if (art) {
              set((s) => ({
                spotifySessionHistory: s.spotifySessionHistory.map((h) =>
                  h.title === detectedTitle ? { ...h, cover: art } : h
                ),
              }));
            }
          });
        }
        set({ spotifySessionHistory: [entry, ...history].slice(0, 20) });
      }
    }

    // Try fetching queue if authorized with Web API
    if (spotifyService.isAuthorized) {
      get().fetchSpotifyQueue?.();
    }
  },

  fetchSpotifyQueue: async () => {
    if (!spotifyService.isAuthorized) return;
    try {
      const res = await spotifyService.getUserQueue();
      if (res) {
        if (res.isRestricted) {
          set({ spotifyQueueRestricted: true, spotifyQueue: [] });
        } else if (Array.isArray(res.queue)) {
          set({ spotifyQueue: res.queue, spotifyQueueRestricted: false });
        }
      }
    } catch (e) {
      console.warn('[Store] Spotify queue fetch error:', e);
    }
  },

  // Windows Media Operations
  refreshWindowsSessions: async () => {
    if (window.electronAPI?.windowsGetMediaSessions) {
      try {
        const { sessions } = await window.electronAPI.windowsGetMediaSessions();
        if (Array.isArray(sessions)) {
          set({
            windowsSessions: sessions,
            activeWindowsSession: sessions.length > 0 ? sessions[0] : null,
          });
        }
      } catch (err) {
        console.warn('[Store] Could not fetch Windows media sessions:', err);
      }
    }
  },

  // Unified Playback Controls
  unifiedTogglePlay: async () => {
    const { mediaSource, isPlaying, spotifyPlayback } = get();

    if (mediaSource === 'local') {
      get().togglePlay();
    } else if (mediaSource === 'spotify') {
      const { spotifyPlayback } = get();
      const currentlyPlaying = spotifyPlayback?.isPlaying;

      // If user has Spotify Web API authorized, attempt it first (for Premium users)
      let webSuccess = false;
      if (spotifyService.isAuthorized && !spotifyPlayback?.isNative) {
        try {
          if (currentlyPlaying) {
            await spotifyService.pause();
          } else {
            await spotifyService.play();
          }
          webSuccess = true;
          set((state) => ({
            spotifyPlayback: state.spotifyPlayback
              ? { ...state.spotifyPlayback, isPlaying: !currentlyPlaying }
              : null,
          }));
        } catch (err) {
          console.warn('[Spotify Web API] Web control failed (likely Spotify Free):', err.message);
          // Fall through to native GSMTC control
        }
      }

      // Native Windows GSMTC control fallback (works for Spotify Free!)
      if (!webSuccess) {
        if (window.electronAPI?.windowsSendSessionControl) {
          const action = currentlyPlaying ? 'pause' : 'play';
          await window.electronAPI.windowsSendSessionControl(action, 'spotify');
          set((state) => ({
            spotifyPlayback: state.spotifyPlayback
              ? { ...state.spotifyPlayback, isPlaying: !currentlyPlaying }
              : null,
            spotifyConnectionState: !currentlyPlaying ? 'Spotify playing' : 'Spotify paused',
          }));
          setTimeout(() => get().pollSpotifyPlayback(), 300);
        }
      }
    } else if (mediaSource === 'windows') {
      if (window.electronAPI?.windowsSendMediaCommand) {
        await window.electronAPI.windowsSendMediaCommand('play_pause');
        set((state) => ({ windowsPlaying: !state.windowsPlaying }));
      }
    }
  },

  unifiedNext: async () => {
    const { mediaSource } = get();
    if (mediaSource === 'local') {
      get().nextTrack();
    } else if (mediaSource === 'spotify') {
      const { spotifyPlayback } = get();
      let webSuccess = false;
      if (spotifyService.isAuthorized && !spotifyPlayback?.isNative) {
        try {
          await spotifyService.next();
          webSuccess = true;
          setTimeout(() => get().pollSpotifyPlayback(), 400);
        } catch (err) {
          console.warn('[Spotify Web API] Next failed (likely Spotify Free):', err.message);
        }
      }
      if (!webSuccess && window.electronAPI?.windowsSendSessionControl) {
        await window.electronAPI.windowsSendSessionControl('next', 'spotify');
        setTimeout(() => get().pollSpotifyPlayback(), 400);
      }
    } else if (mediaSource === 'windows') {
      if (window.electronAPI?.windowsSendMediaCommand) {
        await window.electronAPI.windowsSendMediaCommand('next');
      }
    }
  },

  unifiedPrevious: async () => {
    const { mediaSource } = get();
    if (mediaSource === 'local') {
      get().prevTrack();
    } else if (mediaSource === 'spotify') {
      const { spotifyPlayback } = get();
      let webSuccess = false;
      if (spotifyService.isAuthorized && !spotifyPlayback?.isNative) {
        try {
          await spotifyService.previous();
          webSuccess = true;
          setTimeout(() => get().pollSpotifyPlayback(), 400);
        } catch (err) {
          console.warn('[Spotify Web API] Previous failed (likely Spotify Free):', err.message);
        }
      }
      if (!webSuccess && window.electronAPI?.windowsSendSessionControl) {
        await window.electronAPI.windowsSendSessionControl('prev', 'spotify');
        setTimeout(() => get().pollSpotifyPlayback(), 400);
      }
    } else if (mediaSource === 'windows') {
      if (window.electronAPI?.windowsSendMediaCommand) {
        await window.electronAPI.windowsSendMediaCommand('prev');
      }
    }
  },

  unifiedSeek: async (seconds) => {
    const { mediaSource, spotifyPlayback } = get();
    if (mediaSource === 'local') {
      get().seek(seconds);
    } else if (mediaSource === 'spotify') {
      // Optimistically update progress immediately in store so progress bar doesn't jump backwards
      set((state) => ({
        spotifyPlayback: state.spotifyPlayback
          ? { ...state.spotifyPlayback, progress: seconds }
          : null,
      }));

      let webSuccess = false;
      if (spotifyService.isAuthorized && !spotifyPlayback?.isNative) {
        try {
          await spotifyService.seek(seconds);
          webSuccess = true;
        } catch (err) {
          console.warn('[Spotify Web API] Seek failed (likely Spotify Free):', err.message);
        }
      }
      if (!webSuccess && window.electronAPI?.windowsSendSessionControl) {
        await window.electronAPI.windowsSendSessionControl('seek', 'spotify', seconds);
        setTimeout(() => get().pollSpotifyPlayback(), 250);
      }
    }
  },

  unifiedSetVolume: async (val) => {
    const clamped = Math.max(0, Math.min(1, val));
    // Immediately set volume in store for zero-latency 60 FPS slider response
    set({ volume: clamped, isMuted: clamped === 0 });

    const { mediaSource } = get();
    if (mediaSource === 'local') {
      get().setVolume(clamped);
    }

    // Physically alter master audio volume so Spotify Free, Desktop apps & speakers respond
    if (window.electronAPI?.systemSetVolume) {
      window.electronAPI.systemSetVolume(clamped);
    }

    if (mediaSource === 'spotify' && spotifyService.isAuthorized) {
      try {
        await spotifyService.setVolume(clamped);
      } catch (err) {
        // Handled gracefully (e.g. Spotify Free returns 403)
      }
    }
  },

  unifiedToggleShuffle: async () => {
    const { mediaSource, isShuffle } = get();
    const nextShuffle = !isShuffle;
    set({ isShuffle: nextShuffle });

    if (mediaSource === 'local') {
      if (nextShuffle) {
        get().shuffleQueue();
      }
    } else if (mediaSource === 'spotify') {
      let webSuccess = false;
      if (spotifyService.isAuthorized) {
        try {
          await spotifyService.setShuffle(nextShuffle);
          webSuccess = true;
        } catch (err) {
          console.warn('[Spotify Web API] Shuffle error:', err.message);
        }
      }
      if (window.electronAPI?.windowsSendSessionControl) {
        await window.electronAPI.windowsSendSessionControl('shuffle', 'spotify', nextShuffle ? 1 : 0);
        setTimeout(() => get().pollSpotifyPlayback(), 250);
      }
    }
  },

  unifiedToggleRepeat: async () => {
    const { mediaSource, playbackMode } = get();
    const modes = ['none', 'all', 'one'];
    const currentIndex = modes.indexOf(playbackMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    set({ playbackMode: nextMode });

    if (mediaSource === 'local') {
      // Local audio looping handled in onEnded
    } else if (mediaSource === 'spotify') {
      let webSuccess = false;
      if (spotifyService.isAuthorized) {
        try {
          const spotifyRepeat = nextMode === 'none' ? 'off' : nextMode === 'one' ? 'track' : 'context';
          await spotifyService.setRepeat(spotifyRepeat);
          webSuccess = true;
        } catch (err) {
          console.warn('[Spotify Web API] Repeat error:', err.message);
        }
      }
      if (window.electronAPI?.windowsSendSessionControl) {
        // GSMTC: 0 = None, 1 = Track (one), 2 = List (all)
        const gsmtcMode = nextMode === 'one' ? 1 : nextMode === 'all' ? 2 : 0;
        await window.electronAPI.windowsSendSessionControl('repeat', 'spotify', gsmtcMode);
        setTimeout(() => get().pollSpotifyPlayback(), 250);
      }
    }
  },

  // Visualizer Actions
  setVisualizerEnabled: (enabled) => {
    set({ visualizerEnabled: Boolean(enabled) });
    get().persistData();
  },

  setVisualizerMode: (mode) => {
    if (['bars', 'wave', 'circle'].includes(mode)) {
      set({ visualizerMode: mode });
      get().persistData();
    }
  },

  setVisualizerColor: (color) => {
    if (['neon', 'cyber', 'emerald', 'sunset', 'aurora', 'monochrome'].includes(color)) {
      set({ visualizerColor: color });
      get().persistData();
    }
  },

  setVisualizerSensitivity: (val) => {
    const clamped = Math.max(0.5, Math.min(2.0, val));
    set({ visualizerSensitivity: clamped });
    get().persistData();
  },

  setVisualizerSize: (size) => {
    if (['compact', 'standard'].includes(size)) {
      set({ visualizerSize: size });
      get().persistData();
    }
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setLibraryView: (view) => set({ libraryView: view, selectedAlbum: null, selectedArtist: null, selectedPlaylistId: null }),
  setSelectedAlbum: (album) => set({ selectedAlbum: album }),
  setSelectedArtist: (artist) => set({ selectedArtist: artist }),
  setSelectedPlaylistId: (id) => set({ selectedPlaylistId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSortBy: (sortBy) => {
    set((state) => ({
      sortBy,
      sortOrder: state.sortBy === sortBy && state.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  },

  setPlaybackError: (msg) => {
    set({ playbackError: msg });
    setTimeout(() => {
      if (get().playbackError === msg) {
        set({ playbackError: null });
      }
    }, 4500);
  },

  setProgress: (seconds) => {
    set({ progress: Math.max(0, seconds) });
  },

  setDuration: (seconds) => {
    if (seconds && Number.isFinite(seconds)) {
      set({ duration: Math.max(1, Math.round(seconds)) });
    }
  },

  // Local Playback actions
  openAndPlayLocalTrack: (track) => {
    if (!track) return;
    const { library } = get();
    const exists = library.some(
      (t) => t.id === track.id || (track.filePath && t.filePath === track.filePath)
    );
    if (!exists) {
      set({
        library: [track, ...library],
        hasCompletedOnboarding: true,
      });
    } else {
      set({ hasCompletedOnboarding: true });
    }
    get().playTrack(track);
    if (window.electronAPI?.showWindow) {
      window.electronAPI.showWindow();
    }
  },

  playTrack: (track) => {
    if (!track) return;
    const { currentTrack, history, queue, recentlyPlayed } = get();

    // Ensure source is local when playing local track
    if (get().mediaSource !== 'local') {
      get().setMediaSource('local');
    }

    const updatedQueue = queue.filter((t) => t.id !== track.id);

    const now = Date.now();
    const existingRecent = recentlyPlayed.find((r) => r.trackId === track.id);
    const updatedPlayCount = (existingRecent?.playCount || track.playCount || 0) + 1;

    const newRecentEntry = {
      trackId: track.id,
      track: { ...track, playCount: updatedPlayCount, lastPlayedAt: now },
      lastPlayedAt: now,
      playCount: updatedPlayCount,
    };
    const updatedRecents = [
      newRecentEntry,
      ...recentlyPlayed.filter((r) => r.trackId !== track.id),
    ].slice(0, 50);

    set({
      currentTrack: { ...track, playCount: updatedPlayCount, lastPlayedAt: now },
      queue: updatedQueue,
      progress: 0,
      duration: track.duration || 180,
      isPlaying: true,
      playbackError: null,
      recentlyPlayed: updatedRecents,
      history: currentTrack && currentTrack.id !== track.id 
        ? [currentTrack, ...history.slice(0, 25)] 
        : history,
    });

    get().persistData();
    audioEngine.setVolume(get().volume);
    audioEngine.setMute(get().isMuted);
    audioEngine.playTrack(track);
  },

  togglePlay: () => {
    const { isPlaying } = get();
    const nextState = !isPlaying;
    set({ isPlaying: nextState });

    if (nextState) {
      audioEngine.resume();
    } else {
      audioEngine.pause();
    }
  },

  pause: () => {
    set({ isPlaying: false });
    audioEngine.pause();
  },

  resume: () => {
    set({ isPlaying: true });
    audioEngine.resume();
  },

  seek: (seconds) => {
    const { currentTrack, duration } = get();
    const maxDur = duration || currentTrack?.duration || 100;
    const clamped = Math.max(0, Math.min(seconds, maxDur));
    set({ progress: clamped });
    audioEngine.seek(clamped);
  },

  tickProgress: (delta = 1) => {
    const { isPlaying, progress, duration, currentTrack, onTrackEnded, mediaSource } = get();
    if (!isPlaying || mediaSource !== 'local') return;

    if (!audioEngine.hasActiveAudio) {
      const maxDur = duration || currentTrack?.duration || 100;
      if (progress + delta >= maxDur) {
        onTrackEnded();
      } else {
        set({ progress: progress + delta });
      }
    }
  },

  onTrackEnded: () => {
    const { playbackMode, currentTrack, queue, history, playTrack } = get();

    if (playbackMode === 'one' && currentTrack) {
      audioEngine.seek(0);
      audioEngine.resume();
      set({ progress: 0, isPlaying: true });
      return;
    }

    if (queue.length > 0) {
      get().nextTrack();
      return;
    }

    if (playbackMode === 'all') {
      const allTracks = [...[...history].reverse(), currentTrack].filter(Boolean);
      if (allTracks.length > 0) {
        const first = allTracks[0];
        const rest = allTracks.slice(1);
        set({ queue: rest, history: [] });
        playTrack(first);
        return;
      }
    }

    set({ isPlaying: false, progress: 0 });
    audioEngine.pause();
  },

  nextTrack: () => {
    const { queue } = get();
    if (queue.length === 0) {
      get().onTrackEnded();
      return;
    }

    const next = queue[0];
    get().playTrack(next);
  },

  prevTrack: () => {
    const { progress, currentTrack, history, queue, playTrack } = get();
    if (progress > 3) {
      audioEngine.seek(0);
      set({ progress: 0 });
      return;
    }

    if (history.length > 0) {
      const prev = history[0];
      const newHistory = history.slice(1);
      set({
        history: newHistory,
        queue: currentTrack ? [currentTrack, ...queue] : queue,
      });
      playTrack(prev);
    } else {
      audioEngine.seek(0);
      set({ progress: 0 });
    }
  },

  setVolume: (val) => {
    const clamped = Math.max(0, Math.min(1, val));
    set({ volume: clamped, isMuted: false });
    audioEngine.setVolume(clamped);
    audioEngine.setMute(false);
  },

  toggleMute: () => {
    const nextMuted = !get().isMuted;
    set({ isMuted: nextMuted });
    audioEngine.setMute(nextMuted);
    if (window.electronAPI?.systemSetMute) {
      window.electronAPI.systemSetMute(nextMuted);
    }
  },

  togglePlaybackMode: () => {
    get().unifiedToggleRepeat();
  },

  // Window interaction state
  togglePin: () => {
    set((state) => {
      const nextPinned = !state.isPinned;
      if (window.electronAPI?.setAlwaysOnTop) {
        window.electronAPI.setAlwaysOnTop(true);
      }
      return { isPinned: nextPinned };
    });
  },

  setHovered: (hovered) => set({ isHovered: hovered }),
  setExpanded: (expanded) => set({ isExpanded: Boolean(expanded) }),
  toggleExpanded: () => set((state) => ({ isExpanded: !state.isExpanded })),
  setIsInteractingWithQueue: (flag) => set({ isInteractingWithQueue: Boolean(flag) }),

  // Smart Queue Actions
  addToQueue: (trackData) => {
    const { queue } = get();
    const isDuplicate = queue.some((t) => t.id === trackData.id);
    if (isDuplicate) {
      get().setPlaybackError(`"${trackData.title}" is already in the queue.`);
      return false;
    }

    const newTrack = {
      ...trackData,
      id: trackData.id || `track-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    set((state) => ({
      queue: [...state.queue, newTrack],
    }));
    get().persistData();
    return true;
  },

  playNext: (track) => {
    set((state) => {
      const withoutTrack = state.queue.filter((t) => t.id !== track.id);
      return { queue: [track, ...withoutTrack] };
    });
    get().persistData();
  },

  clearQueue: () => {
    set({ queue: [] });
    get().persistData();
  },

  shuffleQueue: () => {
    const { queue } = get();
    if (queue.length <= 1) return;
    const shuffled = [...queue];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    set({ queue: shuffled });
    get().persistData();
  },

  addNextMockTrack: () => {
    const { mockLibraryIndex, addToQueue } = get();
    const template = MOCK_LIBRARY[mockLibraryIndex % MOCK_LIBRARY.length];
    addToQueue(template);
    set({ mockLibraryIndex: mockLibraryIndex + 1 });
  },

  removeFromQueue: (trackId) => {
    set((state) => ({
      queue: state.queue.filter((t) => t.id !== trackId),
    }));
    get().persistData();
  },

  reorderQueue: (fromIndex, toIndex) => {
    set((state) => {
      if (
        fromIndex < 0 ||
        fromIndex >= state.queue.length ||
        toIndex < 0 ||
        toIndex >= state.queue.length ||
        fromIndex === toIndex
      ) {
        return {};
      }
      const updated = [...state.queue];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return { queue: updated };
    });
    get().persistData();
  },

  // Favourites System
  toggleFavorite: (trackId) => {
    set((state) => {
      const isFav = state.favorites.includes(trackId);
      const newFavorites = isFav
        ? state.favorites.filter((id) => id !== trackId)
        : [...state.favorites, trackId];
      return { favorites: newFavorites };
    });
    get().persistData();
  },

  isFavorite: (trackId) => {
    return get().favorites.includes(trackId);
  },

  // Playlist Management System
  createPlaylist: (name, description = '') => {
    if (!name.trim()) return null;
    const newPlaylist = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      description: description.trim(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      trackIds: [],
    };
    set((state) => ({
      playlists: [...state.playlists, newPlaylist],
    }));
    get().persistData();
    return newPlaylist;
  },

  renamePlaylist: (playlistId, newName) => {
    if (!newName.trim()) return;
    set((state) => ({
      playlists: state.playlists.map((pl) =>
        pl.id === playlistId ? { ...pl, name: newName.trim(), updatedAt: Date.now() } : pl
      ),
    }));
    get().persistData();
  },

  deletePlaylist: (playlistId) => {
    set((state) => ({
      playlists: state.playlists.filter((pl) => pl.id !== playlistId),
      selectedPlaylistId: state.selectedPlaylistId === playlistId ? null : state.selectedPlaylistId,
    }));
    get().persistData();
  },

  addTrackToPlaylist: (playlistId, trackId) => {
    const { playlists } = get();
    const playlist = playlists.find((p) => p.id === playlistId);
    if (!playlist) return false;

    if (playlist.trackIds.includes(trackId)) {
      get().setPlaybackError(`Song is already in playlist "${playlist.name}".`);
      return false;
    }

    set((state) => ({
      playlists: state.playlists.map((pl) =>
        pl.id === playlistId
          ? { ...pl, trackIds: [...pl.trackIds, trackId], updatedAt: Date.now() }
          : pl
      ),
    }));
    get().persistData();
    return true;
  },

  removeTrackFromPlaylist: (playlistId, trackId) => {
    set((state) => ({
      playlists: state.playlists.map((pl) =>
        pl.id === playlistId
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
          : pl
      ),
    }));
    get().persistData();
  },

  reorderPlaylistTracks: (playlistId, fromIndex, toIndex) => {
    set((state) => ({
      playlists: state.playlists.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const newTrackIds = [...pl.trackIds];
        const [moved] = newTrackIds.splice(fromIndex, 1);
        newTrackIds.splice(toIndex, 0, moved);
        return { ...pl, trackIds: newTrackIds, updatedAt: Date.now() };
      }),
    }));
    get().persistData();
  },

  playPlaylist: (playlistId) => {
    const { playlists, library } = get();
    const playlist = playlists.find((p) => p.id === playlistId);
    if (!playlist || playlist.trackIds.length === 0) {
      get().setPlaybackError('Playlist is empty.');
      return;
    }

    const trackMap = new Map(library.map((t) => [t.id, t]));
    INITIAL_TRACKS.forEach((t) => trackMap.set(t.id, t));

    const playlistTracks = playlist.trackIds
      .map((id) => trackMap.get(id))
      .filter(Boolean);

    if (playlistTracks.length === 0) return;

    const first = playlistTracks[0];
    const rest = playlistTracks.slice(1);

    set({ queue: rest });
    get().playTrack(first);
  },

  // Library Import Operations
  importFiles: async () => {
    if (!window.electronAPI?.importFiles) return;
    set({ isImporting: true });
    try {
      const { tracks, error } = await window.electronAPI.importFiles();
      if (error) {
        get().setPlaybackError(error);
      } else if (tracks && tracks.length > 0) {
        const { library } = get();
        const existingPaths = new Set(library.map((t) => t.filePath));
        const newTracks = tracks.filter((t) => !existingPaths.has(t.filePath));

        if (newTracks.length > 0) {
          const updatedLibrary = [...library, ...newTracks];
          const { currentTrack, isPlaying } = get();
          const shouldAutoPlay = !isPlaying || !currentTrack || !currentTrack.audioSrc;

          set({
            library: updatedLibrary,
            mediaSource: 'local',
            importNotification: `Imported ${newTracks.length} song${newTracks.length > 1 ? 's' : ''}`,
          });
          get().persistData();

          if (shouldAutoPlay) {
            get().playTrack(newTracks[0]);
          }
        } else {
          set({ importNotification: 'Selected files are already in library' });
        }
      }
    } catch (err) {
      console.error('[Store] Import files error:', err);
      get().setPlaybackError('Failed to import files.');
    } finally {
      set({ isImporting: false });
      setTimeout(() => set({ importNotification: null }), 3500);
    }
  },

  importFolder: async () => {
    if (!window.electronAPI?.importFolder) return;
    set({ isImporting: true });
    try {
      const { tracks, error } = await window.electronAPI.importFolder();
      if (error) {
        get().setPlaybackError(error);
      } else if (tracks && tracks.length > 0) {
        const { library } = get();
        const existingPaths = new Set(library.map((t) => t.filePath));
        const newTracks = tracks.filter((t) => !existingPaths.has(t.filePath));

        if (newTracks.length > 0) {
          const updatedLibrary = [...library, ...newTracks];
          const { currentTrack, isPlaying } = get();
          const shouldAutoPlay = !isPlaying || !currentTrack || !currentTrack.audioSrc;

          set({
            library: updatedLibrary,
            mediaSource: 'local',
            importNotification: `Imported ${newTracks.length} song${newTracks.length > 1 ? 's' : ''} from folder`,
          });
          get().persistData();

          if (shouldAutoPlay) {
            get().playTrack(newTracks[0]);
          }
        } else {
          set({ importNotification: 'All songs in folder already in library' });
        }
      }
    } catch (err) {
      console.error('[Store] Import folder error:', err);
      get().setPlaybackError('Failed to import folder.');
    } finally {
      set({ isImporting: false });
      setTimeout(() => set({ importNotification: null }), 3500);
    }
  },

  removeFromLibrary: (trackId) => {
    const { library, playlists, favorites } = get();
    const updated = library.filter((t) => t.id !== trackId);
    const updatedFavs = favorites.filter((id) => id !== trackId);
    const updatedPlaylists = playlists.map((pl) => ({
      ...pl,
      trackIds: pl.trackIds.filter((id) => id !== trackId),
    }));

    set({ library: updated, favorites: updatedFavs, playlists: updatedPlaylists });
    get().persistData();
  },
}));

// Bind the singleton audioEngine to the Zustand store
audioEngine.setStore(usePlayerStore);

// Synchronize state with Windows System Tray
if (typeof window !== 'undefined' && window.electronAPI?.syncTrayState) {
  let lastTitle = '';
  let lastPlaying = null;

  usePlayerStore.subscribe((state) => {
    let activeTitle = 'VIBE';
    let activeIsPlaying = state.isPlaying;

    if (state.mediaSource === 'spotify') {
      activeTitle = state.spotifyPlayback?.item?.title
        ? `${state.spotifyPlayback.item.title} - ${state.spotifyPlayback.item.artist || 'Spotify'}`
        : 'Spotify';
      activeIsPlaying = Boolean(state.spotifyPlayback?.isPlaying);
    } else if (state.mediaSource === 'windows') {
      activeTitle = state.windowsSessions[0]?.title || 'Windows Media';
      activeIsPlaying = state.windowsPlaying;
    } else if (state.currentTrack) {
      activeTitle = `${state.currentTrack.title}${
        state.currentTrack.artist ? ` - ${state.currentTrack.artist}` : ''
      }`;
    }

    if (activeTitle !== lastTitle || activeIsPlaying !== lastPlaying) {
      lastTitle = activeTitle;
      lastPlaying = activeIsPlaying;
      window.electronAPI.syncTrayState({
        isPlaying: activeIsPlaying,
        trackTitle: activeTitle,
      });
    }
  });
}
