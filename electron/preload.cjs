const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  close: () => ipcRenderer.send('window:close'),
  showWindow: () => ipcRenderer.send('window:show'),
  quit: () => ipcRenderer.send('app:quit'),
  setAlwaysOnTop: (flag) => ipcRenderer.send('window:set-always-on-top', Boolean(flag)),
  resetPosition: () => ipcRenderer.invoke('window:reset-position'),
  expandToTopCenter: (dimensions) => ipcRenderer.invoke('window:expand-to-top-center', dimensions),
  collapseToResting: (dimensions) => ipcRenderer.invoke('window:collapse-to-resting', dimensions),
  setWindowSize: (width, height) => {
    if (
      typeof width === 'number' &&
      typeof height === 'number' &&
      Number.isFinite(width) &&
      Number.isFinite(height)
    ) {
      ipcRenderer.send('window:set-size', { width, height });
    }
  },

  // System Tray Integration
  syncTrayState: (payload) => {
    if (payload && typeof payload === 'object') {
      ipcRenderer.send('tray:sync-state', payload);
    }
  },
  onTrayAction: (callback) => {
    const listener = (_event, action) => {
      if (typeof callback === 'function') callback(action);
    };
    ipcRenderer.on('tray:action', listener);
    return () => ipcRenderer.removeListener('tray:action', listener);
  },

  // Startup at Windows Login
  getLoginItemSettings: () => ipcRenderer.invoke('app:get-login-item-settings'),
  setLoginItemSettings: (enabled) => ipcRenderer.invoke('app:set-login-item-settings', Boolean(enabled)),

  // Global Shortcuts
  getShortcutsStatus: () => ipcRenderer.invoke('shortcuts:get-status'),
  registerShortcuts: (shortcuts) => ipcRenderer.invoke('shortcuts:register', shortcuts),
  onShortcutAction: (callback) => {
    const listener = (_event, action) => {
      if (typeof callback === 'function') callback(action);
    };
    ipcRenderer.on('shortcut:action', listener);
    return () => ipcRenderer.removeListener('shortcut:action', listener);
  },

  // Music import & file open
  importFiles: () => ipcRenderer.invoke('dialog:import-files'),
  importFolder: () => ipcRenderer.invoke('dialog:import-folder'),
  consumePendingTrack: () => ipcRenderer.invoke('file:consume-pending-track'),
  onOpenTrack: (callback) => {
    const listener = (_event, track) => {
      if (typeof callback === 'function' && track) callback(track);
    };
    ipcRenderer.on('file:open-track', listener);
    return () => ipcRenderer.removeListener('file:open-track', listener);
  },

  // Unified Database Operations
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),

  // Spotify Integration IPC
  spotifyStartAuth: (clientId) => ipcRenderer.invoke('spotify:start-auth', clientId),
  spotifyLoadTokens: () => ipcRenderer.invoke('spotify:load-tokens'),
  spotifySaveTokens: (tokens) => ipcRenderer.invoke('spotify:save-tokens', tokens),
  spotifyClearTokens: () => ipcRenderer.invoke('spotify:clear-tokens'),

  // Windows Media Integration IPC
  windowsSendMediaCommand: (command) => ipcRenderer.invoke('windows:send-media-command', command),
  windowsGetMediaSessions: () => ipcRenderer.invoke('windows:get-media-sessions'),
  windowsGetActiveMediaSession: (target) => ipcRenderer.invoke('windows:get-active-media-session', target),
  windowsSendSessionControl: (action, target, position) => ipcRenderer.invoke('windows:send-session-control', action, target, position),

  // System Audio Volume IPC
  systemSetVolume: (level) => ipcRenderer.invoke('system:set-volume', level),
  systemGetVolume: () => ipcRenderer.invoke('system:get-volume'),
  systemSetMute: (muted) => ipcRenderer.invoke('system:set-mute', muted),

  // System shell
  openExternal: (url) => ipcRenderer.invoke('system:open-external', url),

  isElectron: true,
});
