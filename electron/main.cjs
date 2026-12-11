const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  dialog,
  protocol,
  net,
  shell,
  Tray,
  Menu,
  nativeImage,
  globalShortcut,
} = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

// Register custom protocol for local audio streaming before app ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'vibe-audio',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

// Register as first-class Windows desktop application for taskbar pinning & notifications
if (process.platform === 'win32') {
  app.setAppUserModelId('com.vibe.desktop');
}

// Single Instance Lock: Ensure only one instance of VIBE runs at a time
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  console.log('[VIBE] Another instance is already running. Quitting duplicate...');
  app.quit();
} else {
  app.on('second-instance', async (_event, commandLine) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (!mainWindow.isVisible()) {
        mainWindow.show();
      }
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
      mainWindow.focus();

      const filePath = extractAudioFileFromArgv(commandLine);
      if (filePath) {
        const track = await extractTrackMetadata(filePath);
        mainWindow.webContents.send('file:open-track', track);
      }
    }
  });
}

let mainWindow = null;
let tray = null;
let isQuitting = false;
let isAudioPlaying = true;
let currentTrackTitle = 'VIBE';
let pendingOpenFilePath = null;

const COMPACT_WIDTH = 340;
const COMPACT_HEIGHT = 88;
const EXPANDED_WIDTH = 960;
const EXPANDED_HEIGHT = 480;

let restingWindowBounds = null;
let isExpandedToTopCenter = false;
let windowAnimationInterval = null;

const DEFAULT_SHORTCUTS = {
  playPause: 'CommandOrControl+Alt+Space',
  next: 'CommandOrControl+Alt+Right',
  prev: 'CommandOrControl+Alt+Left',
  toggleWindow: 'CommandOrControl+Alt+V',
};

const DEFAULT_APP_SETTINGS = {
  launchAtStartup: false,
  alwaysOnTop: true,
  minimizeToTray: true,
  rememberPosition: true,
  defaultMode: 'compact', // 'compact' | 'expanded'
  shortcuts: { ...DEFAULT_SHORTCUTS },
};

let appDataCache = null;
let positionSaveTimer = null;

const SUPPORTED_EXTS = new Set(['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg', '.opus', '.webm']);

function extractAudioFileFromArgv(argv) {
  if (!Array.isArray(argv)) return null;
  for (const arg of argv) {
    if (typeof arg !== 'string' || arg.startsWith('-')) continue;
    const ext = path.extname(arg).toLowerCase();
    if (SUPPORTED_EXTS.has(ext)) {
      try {
        if (fs.existsSync(arg) && fs.statSync(arg).isFile()) {
          return path.normalize(arg);
        }
      } catch {}
    }
  }
  return null;
}

pendingOpenFilePath = extractAudioFileFromArgv(process.argv);

// Dynamic music-metadata importer
let mmModule = null;
async function getMusicMetadata() {
  if (!mmModule) {
    mmModule = await import('music-metadata');
  }
  return mmModule;
}

// Extract rich metadata and artwork from audio file
async function extractTrackMetadata(filePath) {
  try {
    const mm = await getMusicMetadata();
    const metadata = await mm.parseFile(filePath, { duration: true, skipCovers: false });

    let cover = null;
    const picture = mm.selectCover(metadata.common?.picture);
    if (picture && picture.data && picture.data.length > 0) {
      cover = `data:${picture.format || 'image/jpeg'};base64,${Buffer.from(picture.data).toString('base64')}`;
    }

    const title = metadata.common?.title || path.basename(filePath, path.extname(filePath));
    const artist = metadata.common?.artist || 'Unknown Artist';
    const album = metadata.common?.album || 'Unknown Album';
    const duration = Math.round(metadata.format?.duration || 0);
    const trackNo = metadata.common?.track?.no || null;

    const normalizedPath = path.normalize(filePath);
    const cleanPath = normalizedPath.replace(/\\/g, '/');
    const safeAudioPath = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
    const id = `local-${Buffer.from(normalizedPath).toString('base64').replace(/[+/=]/g, '_')}`;

    return {
      id,
      filePath: normalizedPath,
      title,
      artist,
      album,
      duration,
      trackNo,
      cover,
      isLocal: true,
      dateAdded: Date.now(),
      playCount: 0,
      lastPlayedAt: null,
      audioSrc: `vibe-audio://local/${safeAudioPath}`,
    };
  } catch (err) {
    console.warn('[VIBE Metadata] Fallback for file:', filePath, err.message);
    const title = path.basename(filePath, path.extname(filePath));
    const normalizedPath = path.normalize(filePath);
    const cleanPath = normalizedPath.replace(/\\/g, '/');
    const safeAudioPath = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
    const id = `local-${Buffer.from(normalizedPath).toString('base64').replace(/[+/=]/g, '_')}`;
    return {
      id,
      filePath: normalizedPath,
      title,
      artist: 'Unknown Artist',
      album: 'Local Music',
      duration: 0,
      trackNo: null,
      cover: null,
      isLocal: true,
      dateAdded: Date.now(),
      playCount: 0,
      lastPlayedAt: null,
      audioSrc: `vibe-audio://local/${safeAudioPath}`,
    };
  }
}

// Recursively scan directory for supported audio formats
async function scanFolderRecursively(dirPath, filesFound = []) {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        await scanFolderRecursively(fullPath, filesFound);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (SUPPORTED_EXTS.has(ext)) {
          filesFound.push(fullPath);
        }
      }
    }
  } catch (err) {
    console.error('[VIBE Scanner] Error scanning directory:', dirPath, err.message);
  }
  return filesFound;
}

// Database paths and schema
const getDataFilePath = () => path.join(app.getPath('userData'), 'vibe-data.json');
const getLegacyLibPath = () => path.join(app.getPath('userData'), 'vibe-library.json');
const getSpotifyTokenPath = () => path.join(app.getPath('userData'), 'vibe-spotify.json');

async function loadAppData() {
  const dataPath = getDataFilePath();
  const legacyPath = getLegacyLibPath();

  let data = {
    version: 3,
    library: [],
    playlists: [],
    favorites: [],
    recentlyPlayed: [],
    queue: [],
    currentTrack: null,
    visualizerPreferences: {
      enabled: true,
      mode: 'bars',
      sensitivity: 1.0,
      size: 'standard',
    },
    appSettings: { ...DEFAULT_APP_SETTINGS },
    windowPosition: null,
  };

  if (fs.existsSync(dataPath)) {
    try {
      const content = await fs.promises.readFile(dataPath, 'utf8');
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === 'object') {
        data = {
          ...data,
          ...parsed,
          appSettings: {
            ...DEFAULT_APP_SETTINGS,
            ...(parsed.appSettings || {}),
            shortcuts: {
              ...DEFAULT_SHORTCUTS,
              ...(parsed.appSettings?.shortcuts || {}),
            },
          },
        };
      }
    } catch (err) {
      console.error('[VIBE DB Recovery] Corrupted database detected! Creating backup and recovering defaults:', err.message);
      try {
        const backupPath = `${dataPath}.corrupted.${Date.now()}`;
        await fs.promises.copyFile(dataPath, backupPath);
        console.log('[VIBE DB Recovery] Backup saved to:', backupPath);
      } catch (copyErr) {
        console.error('[VIBE DB Recovery] Could not create backup copy:', copyErr.message);
      }
    }
  } else if (fs.existsSync(legacyPath)) {
    try {
      const legacyContent = await fs.promises.readFile(legacyPath, 'utf8');
      const legacyTracks = JSON.parse(legacyContent);
      if (Array.isArray(legacyTracks)) {
        data.library = legacyTracks;
      }
    } catch (err) {
      console.error('[VIBE DB] Error migrating legacy library:', err);
    }
  }

  if (Array.isArray(data.library)) {
    data.library = data.library.map((track) => ({
      ...track,
      isMissing: track.filePath ? !fs.existsSync(track.filePath) : false,
      audioSrc: track.filePath
        ? `vibe-audio://local/${path.normalize(track.filePath).replace(/\\/g, '/').replace(/^\//, '')}`
        : track.audioSrc,
    }));
  }

  appDataCache = data;
  return data;
}

async function saveAppData(data) {
  try {
    const dataPath = getDataFilePath();
    const tempPath = `${dataPath}.tmp.${Date.now()}`;
    appDataCache = data;
    await fs.promises.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.promises.rename(tempPath, dataPath);
    return true;
  } catch (err) {
    console.error('[VIBE DB] Error saving vibe-data.json:', err);
    return false;
  }
}

// PKCE Helpers for Spotify OAuth
function base64url(buffer) {
  return buffer.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function generateCodeVerifier() {
  return base64url(crypto.randomBytes(32));
}

function generateCodeChallenge(verifier) {
  return base64url(crypto.createHash('sha256').update(verifier).digest());
}

let activeOAuthServer = null;

// Multi-monitor position validation and clamping
function validateAndClampPosition(savedX, savedY, width, height) {
  const displays = screen.getAllDisplays();
  if (!displays || displays.length === 0) {
    return null;
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const defaultX = Math.round(primaryDisplay.workArea.x + primaryDisplay.workArea.width - width - 28);
  const defaultY = Math.round(primaryDisplay.workArea.y + 28);

  if (typeof savedX !== 'number' || typeof savedY !== 'number') {
    return { x: defaultX, y: defaultY };
  }

  // Find if saved coordinates are visible on any current display
  // We check whether the center point of the widget falls inside a display's workArea
  const centerX = savedX + width / 2;
  const centerY = savedY + height / 2;

  let targetDisplay = displays.find((d) => {
    const { x, y, width: w, height: h } = d.bounds;
    return centerX >= x && centerX <= x + w && centerY >= y && centerY <= y + h;
  });

  if (!targetDisplay) {
    // If center point is not within any display (e.g. unplugged secondary screen), fallback to primary
    targetDisplay = primaryDisplay;
    return { x: defaultX, y: defaultY };
  }

  const { workArea } = targetDisplay;
  let clampedX = savedX;
  let clampedY = savedY;

  // Clamp within matching display workArea
  if (clampedX + width > workArea.x + workArea.width) {
    clampedX = workArea.x + workArea.width - width;
  }
  if (clampedY + height > workArea.y + workArea.height) {
    clampedY = workArea.y + workArea.height - height;
  }
  if (clampedX < workArea.x) clampedX = workArea.x;
  if (clampedY < workArea.y) clampedY = workArea.y;

  return { x: Math.round(clampedX), y: Math.round(clampedY) };
}

// Window visibility toggle
function toggleWindowVisibility() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
  updateTrayMenu();
}

// System Tray implementation
function updateTrayMenu() {
  if (!tray || tray.isDestroyed()) return;

  const isVisible = mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible();
  const playLabel = isAudioPlaying ? 'Pause' : 'Play';

  const contextMenu = Menu.buildFromTemplate([
    {
      label: isVisible ? 'Hide VIBE' : 'Show VIBE',
      click: () => toggleWindowVisibility(),
    },
    { type: 'separator' },
    {
      label: currentTrackTitle ? `Now: ${currentTrackTitle.slice(0, 24)}${currentTrackTitle.length > 24 ? '...' : ''}` : 'VIBE Music',
      enabled: false,
    },
    {
      label: playLabel,
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('tray:action', 'play_pause');
        }
      },
    },
    {
      label: 'Next Track',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('tray:action', 'next');
        }
      },
    },
    {
      label: 'Previous Track',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('tray:action', 'prev');
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Settings...',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('tray:action', 'open_settings');
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Exit VIBE',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.setToolTip(`VIBE — ${currentTrackTitle || 'Desktop Music Player'}`);
}

function createTray() {
  if (tray) return;

  const trayIconPath = path.join(__dirname, 'tray-icon.png');
  let iconImage;
  if (fs.existsSync(trayIconPath)) {
    iconImage = nativeImage.createFromPath(trayIconPath);
  } else {
    iconImage = nativeImage.createEmpty();
  }

  tray = new Tray(iconImage);
  tray.setToolTip('VIBE — Desktop Music Player');

  tray.on('click', () => {
    toggleWindowVisibility();
  });

  tray.on('double-click', () => {
    toggleWindowVisibility();
  });

  updateTrayMenu();
}

// Global Shortcuts Manager
const shortcutStatus = {};

function registerGlobalShortcuts(customShortcuts) {
  globalShortcut.unregisterAll();

  const shortcuts = {
    ...DEFAULT_SHORTCUTS,
    ...(customShortcuts || {}),
  };

  const actions = [
    {
      key: 'playPause',
      acc: shortcuts.playPause,
      handler: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('shortcut:action', 'play_pause');
        }
      },
    },
    {
      key: 'next',
      acc: shortcuts.next,
      handler: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('shortcut:action', 'next');
        }
      },
    },
    {
      key: 'prev',
      acc: shortcuts.prev,
      handler: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('shortcut:action', 'prev');
        }
      },
    },
    {
      key: 'toggleWindow',
      acc: shortcuts.toggleWindow,
      handler: () => {
        toggleWindowVisibility();
      },
    },
  ];

  for (const item of actions) {
    if (!item.acc) {
      shortcutStatus[item.key] = { accelerator: '', registered: false, error: 'Disabled' };
      continue;
    }
    try {
      const ok = globalShortcut.register(item.acc, item.handler);
      shortcutStatus[item.key] = {
        accelerator: item.acc,
        registered: ok,
        error: ok ? null : 'Conflict with existing system shortcut',
      };
      if (!ok) {
        console.warn(`[VIBE Shortcuts] Failed to register global shortcut ${item.key}: ${item.acc}`);
      }
    } catch (err) {
      shortcutStatus[item.key] = {
        accelerator: item.acc,
        registered: false,
        error: err.message,
      };
      console.warn(`[VIBE Shortcuts] Exception registering ${item.key}:`, err.message);
    }
  }

  return shortcutStatus;
}

async function createWindow() {
  const appData = await loadAppData();
  const settings = appData.appSettings || DEFAULT_APP_SETTINGS;
  const playerSettings = appData.playerSettings || {};
  const appearance = appData.appearance || {};

  const defaultMode = playerSettings.defaultMode || settings.defaultMode || 'compact';
  const initialMode = defaultMode === 'expanded' ? 'expanded' : 'compact';
  const customCompactW = appearance.compactWidth || COMPACT_WIDTH;
  const customExpandedW = appearance.expandedWidth || EXPANDED_WIDTH;
  const customExpandedH = appearance.expandedHeight || EXPANDED_HEIGHT;

  const initialWidth = initialMode === 'expanded' ? customExpandedW : customCompactW;
  const initialHeight = initialMode === 'expanded' ? customExpandedH : COMPACT_HEIGHT;

  let initialPos = null;
  if (settings.rememberPosition && appData.windowPosition) {
    initialPos = validateAndClampPosition(
      appData.windowPosition.x,
      appData.windowPosition.y,
      initialWidth,
      initialHeight
    );
  }

  if (!initialPos) {
    initialPos = validateAndClampPosition(null, null, initialWidth, initialHeight);
  }

  const iconPath = path.join(__dirname, 'icon.png');

  mainWindow = new BrowserWindow({
    width: initialWidth,
    height: initialHeight,
    x: initialPos.x,
    y: initialPos.y,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    show: false,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: !app.isPackaged,
      sandbox: true,
    },
  });

  // Pin window on top of desktop above other applications
  mainWindow.setAlwaysOnTop(true, 'screen-saver');

  const indexPath = path.join(__dirname, '../dist/index.html');
  const isDev = process.env.ELECTRON_DEV === '1' || !fs.existsSync(indexPath);

  if (isDev) {
    console.log('[VIBE] Loading dev URL: http://localhost:5173');
    mainWindow.loadURL('http://localhost:5173');
  } else {
    console.log('[VIBE] Loading production build:', indexPath);
    mainWindow.loadFile(indexPath);
  }

  // Security Hardening: Restrict new windows and untrusted navigation
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://accounts.spotify.com/')) {
      shell.openExternal(url);
    } else {
      console.warn('[VIBE Security] Blocked external window creation for:', url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    try {
      const parsedUrl = new URL(navigationUrl);
      const isAllowedDev = isDev && parsedUrl.origin === 'http://localhost:5173';
      const isAllowedProd = !isDev && parsedUrl.protocol === 'file:';
      if (!isAllowedDev && !isAllowedProd) {
        console.warn('[VIBE Security] Blocked untrusted navigation to:', navigationUrl);
        event.preventDefault();
      }
    } catch (e) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    const levels = ['VERBOSE', 'INFO', 'WARN', 'ERROR'];
    console.log(`[Renderer ${levels[level] || 'LOG'}] ${message} (${sourceId}:${line})`);
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error(`[VIBE] Failed to load: ${errorDescription} (${errorCode})`);
  });

  mainWindow.once('ready-to-show', () => {
    console.log('[VIBE] Window ready to show, displaying widget...');
    mainWindow.show();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.focus();
    updateTrayMenu();
  });

  // Fallback timer: ensure window is never left hidden if ready-to-show is delayed
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      console.log('[VIBE] Fallback timer displaying window...');
      mainWindow.show();
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
      mainWindow.focus();
      updateTrayMenu();
    }
  }, 800);

  mainWindow.on('show', () => {
    updateTrayMenu();
  });

  mainWindow.on('hide', () => {
    updateTrayMenu();
  });

  // Intercept close to minimize to tray if enabled
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      const minimizeToTray = appDataCache?.appSettings?.minimizeToTray ?? true;
      if (minimizeToTray) {
        event.preventDefault();
        mainWindow.hide();
        updateTrayMenu();
        return false;
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Debounce saving window position when moved (only in resting compact mode)
  mainWindow.on('moved', () => {
    if (isExpandedToTopCenter) return; // Never overwrite resting spot while temporarily expanded
    if (positionSaveTimer) clearTimeout(positionSaveTimer);
    positionSaveTimer = setTimeout(async () => {
      if (!mainWindow || mainWindow.isDestroyed() || isExpandedToTopCenter) return;
      const bounds = mainWindow.getBounds();
      restingWindowBounds = { ...bounds };
      if (appDataCache && appDataCache.appSettings?.rememberPosition) {
        appDataCache.windowPosition = { x: bounds.x, y: bounds.y };
        await saveAppData(appDataCache);
      }
    }, 600);
  });
}

// Window control IPC handlers
ipcMain.on('window:minimize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.minimize();
  }
});

ipcMain.on('window:close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.close();
  }
});

ipcMain.on('window:show', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    const needsShow = !mainWindow.isVisible() || mainWindow.isMinimized();
    if (!needsShow) return;
    if (!mainWindow.isVisible()) {
      mainWindow.show();
    }
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.focus();
    updateTrayMenu();
  }
});

ipcMain.handle('file:consume-pending-track', async () => {
  if (!pendingOpenFilePath) return null;
  const target = pendingOpenFilePath;
  pendingOpenFilePath = null;
  try {
    return await extractTrackMetadata(target);
  } catch (err) {
    console.error('[VIBE] Error consuming pending audio file:', err);
    return null;
  }
});

ipcMain.on('app:quit', () => {
  isQuitting = true;
  app.quit();
});

ipcMain.on('window:set-always-on-top', async (_event, flag) => {
  const boolVal = Boolean(flag);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setAlwaysOnTop(boolVal, 'screen-saver');
  }
  if (appDataCache) {
    if (!appDataCache.appSettings) appDataCache.appSettings = { ...DEFAULT_APP_SETTINGS };
    appDataCache.appSettings.alwaysOnTop = boolVal;
    await saveAppData(appDataCache);
  }
});

ipcMain.handle('window:reset-position', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  const bounds = mainWindow.getBounds();
  const primaryDisplay = screen.getPrimaryDisplay();
  const defaultX = Math.round(primaryDisplay.workArea.x + primaryDisplay.workArea.width - bounds.width - 28);
  const defaultY = Math.round(primaryDisplay.workArea.y + 28);

  mainWindow.setPosition(defaultX, defaultY, true);

  if (appDataCache) {
    appDataCache.windowPosition = { x: defaultX, y: defaultY };
    saveAppData(appDataCache);
  }
  return true;
});

ipcMain.on('window:set-size', (_event, payload) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!payload || typeof payload !== 'object') return;
  const { width, height } = payload;
  if (
    typeof width !== 'number' ||
    typeof height !== 'number' ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 200 ||
    width > 1920 ||
    height < 50 ||
    height > 1440
  ) {
    return;
  }

  const currentBounds = mainWindow.getBounds();
  const currentDisplay = screen.getDisplayMatching(currentBounds);
  const { workArea } = currentDisplay;

  let targetWidth = Math.round(width);
  let targetHeight = Math.round(height);

  if (targetWidth > workArea.width) targetWidth = workArea.width;
  if (targetHeight > workArea.height) targetHeight = workArea.height;

  let targetX = currentBounds.x;
  let targetY = currentBounds.y;

  if (targetX + targetWidth > workArea.x + workArea.width) {
    targetX = workArea.x + workArea.width - targetWidth;
  }
  if (targetY + targetHeight > workArea.y + workArea.height) {
    targetY = workArea.y + workArea.height - targetHeight;
  }

  if (targetX < workArea.x) targetX = workArea.x;
  if (targetY < workArea.y) targetY = workArea.y;

  if (
    currentBounds.width === targetWidth &&
    currentBounds.height === targetHeight &&
    currentBounds.x === targetX &&
    currentBounds.y === targetY
  ) {
    return;
  }

  mainWindow.setBounds(
    {
      x: targetX,
      y: targetY,
      width: targetWidth,
      height: targetHeight,
    },
    false
  );
});

// Smooth Bounds Interpolation without stealing keyboard focus
function animateBounds(startBounds, targetBounds, durationMs = 280, callback) {
  if (windowAnimationInterval) {
    clearInterval(windowAnimationInterval);
    windowAnimationInterval = null;
  }

  const startTime = Date.now();
  const fps = 60;
  const frameInterval = 1000 / fps;

  // Cubic ease-out curve
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  windowAnimationInterval = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      clearInterval(windowAnimationInterval);
      windowAnimationInterval = null;
      return;
    }

    const elapsed = Date.now() - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const ease = easeOutCubic(progress);

    const currentX = Math.round(startBounds.x + (targetBounds.x - startBounds.x) * ease);
    const currentY = Math.round(startBounds.y + (targetBounds.y - startBounds.y) * ease);
    const currentW = Math.round(startBounds.width + (targetBounds.width - startBounds.width) * ease);
    const currentH = Math.round(startBounds.height + (targetBounds.height - startBounds.height) * ease);

    mainWindow.setBounds(
      {
        x: currentX,
        y: currentY,
        width: currentW,
        height: currentH,
      },
      false // non-activating on Windows
    );

    if (progress >= 1) {
      clearInterval(windowAnimationInterval);
      windowAnimationInterval = null;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setAlwaysOnTop(true, 'screen-saver');
      }
      if (typeof callback === 'function') callback();
    }
  }, frameInterval);
}

// Hover: Dynamic Top-Centre Expansion
ipcMain.handle('window:expand-to-top-center', async (_event, customDims) => {
  if (!mainWindow || mainWindow.isDestroyed()) return { success: false };

  const currentBounds = mainWindow.getBounds();
  const currentDisplay = screen.getDisplayMatching(currentBounds);
  const { workArea } = currentDisplay;

  if (!isExpandedToTopCenter) {
    restingWindowBounds = { ...currentBounds };
  }

  const targetWidth = Math.min((customDims && customDims.width) || EXPANDED_WIDTH, workArea.width - 24);
  const targetHeight = Math.min((customDims && customDims.height) || EXPANDED_HEIGHT, workArea.height - 24);
  const targetX = Math.round(workArea.x + (workArea.width - targetWidth) / 2);
  const targetY = Math.round(workArea.y + 12);

  isExpandedToTopCenter = true;

  return new Promise((resolve) => {
    animateBounds(
      currentBounds,
      { x: targetX, y: targetY, width: targetWidth, height: targetHeight },
      260,
      () => {
        resolve({
          success: true,
          bounds: { x: targetX, y: targetY, width: targetWidth, height: targetHeight },
        });
      }
    );
  });
});

// Leave: Smooth Collapse and Return to Saved Resting Position
ipcMain.handle('window:collapse-to-resting', async (_event, customCompactDims) => {
  if (!mainWindow || mainWindow.isDestroyed()) return { success: false };
  if (!isExpandedToTopCenter && !restingWindowBounds) return { success: true };

  const currentBounds = mainWindow.getBounds();
  const currentDisplay = screen.getDisplayMatching(currentBounds);
  const { workArea } = currentDisplay;

  const compactWidth = (customCompactDims && customCompactDims.width) || COMPACT_WIDTH;
  const compactHeight = (customCompactDims && customCompactDims.height) || COMPACT_HEIGHT;

  let targetX = restingWindowBounds?.x ?? Math.round(workArea.x + workArea.width - compactWidth - 28);
  let targetY = restingWindowBounds?.y ?? Math.round(workArea.y + 28);

  // Keep within current monitor workArea
  if (targetX + compactWidth > workArea.x + workArea.width) {
    targetX = workArea.x + workArea.width - compactWidth;
  }
  if (targetY + compactHeight > workArea.y + workArea.height) {
    targetY = workArea.y + workArea.height - compactHeight;
  }
  if (targetX < workArea.x) targetX = workArea.x;
  if (targetY < workArea.y) targetY = workArea.y;

  return new Promise((resolve) => {
    animateBounds(
      currentBounds,
      { x: targetX, y: targetY, width: compactWidth, height: compactHeight },
      240,
      () => {
        isExpandedToTopCenter = false;
        resolve({ success: true });
      }
    );
  });
});

// Safe open external link or protocol (https, http, spotify)
ipcMain.handle('system:open-external', async (_event, url) => {
  if (
    typeof url === 'string' &&
    (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('spotify:'))
  ) {
    try {
      await shell.openExternal(url);
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }
  return { success: false, error: 'Invalid URL protocol' };
});

// Tray update from renderer
ipcMain.on('tray:sync-state', (_event, { isPlaying, trackTitle }) => {
  if (typeof isPlaying === 'boolean') isAudioPlaying = isPlaying;
  if (typeof trackTitle === 'string') currentTrackTitle = trackTitle;
  updateTrayMenu();
});

// Startup at Windows Login Item Settings
ipcMain.handle('app:get-login-item-settings', () => {
  try {
    const settings = app.getLoginItemSettings();
    return {
      openAtLogin: settings.openAtLogin,
      openAsHidden: settings.openAsHidden,
      executablePath: settings.executablePath,
      wasOpenedAtLogin: settings.wasOpenedAtLogin,
    };
  } catch (err) {
    console.error('[VIBE Startup] Error reading login item settings:', err);
    return { openAtLogin: false, openAsHidden: false };
  }
});

ipcMain.handle('app:set-login-item-settings', async (_event, enabled) => {
  try {
    const openAtLogin = Boolean(enabled);
    app.setLoginItemSettings({
      openAtLogin,
      openAsHidden: true,
      path: process.execPath,
      args: app.isPackaged ? [] : [path.resolve(__dirname, '..')],
    });

    if (appDataCache) {
      if (!appDataCache.appSettings) appDataCache.appSettings = { ...DEFAULT_APP_SETTINGS };
      appDataCache.appSettings.launchAtStartup = openAtLogin;
      await saveAppData(appDataCache);
    }

    const verification = app.getLoginItemSettings();
    return { success: true, openAtLogin: verification.openAtLogin };
  } catch (err) {
    console.error('[VIBE Startup] Error setting login item settings:', err);
    return { success: false, error: err.message };
  }
});

// Global Shortcuts IPC Handlers
ipcMain.handle('shortcuts:get-status', () => {
  return shortcutStatus;
});

ipcMain.handle('shortcuts:register', async (_event, newShortcuts) => {
  if (!newShortcuts || typeof newShortcuts !== 'object') {
    return { success: false, status: shortcutStatus };
  }

  const registered = registerGlobalShortcuts(newShortcuts);

  if (appDataCache) {
    if (!appDataCache.appSettings) appDataCache.appSettings = { ...DEFAULT_APP_SETTINGS };
    appDataCache.appSettings.shortcuts = {
      ...appDataCache.appSettings.shortcuts,
      ...newShortcuts,
    };
    await saveAppData(appDataCache);
  }

  return { success: true, status: registered };
});

// Music Import IPC Handlers
ipcMain.handle('dialog:import-files', async () => {
  if (!mainWindow) return { tracks: [], error: 'Window not available' };
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Audio Files',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Audio Files',
          extensions: ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus', 'webm'],
        },
      ],
    });

    if (result.canceled || !result.filePaths.length) {
      return { tracks: [], error: null };
    }

    const tracks = [];
    for (const filePath of result.filePaths) {
      const track = await extractTrackMetadata(filePath);
      tracks.push(track);
    }
    return { tracks, error: null };
  } catch (err) {
    console.error('[VIBE Import] Error importing files:', err);
    return { tracks: [], error: err.message };
  }
});

ipcMain.handle('dialog:import-folder', async () => {
  if (!mainWindow) return { tracks: [], error: 'Window not available' };
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Music Folder',
      properties: ['openDirectory'],
    });

    if (result.canceled || !result.filePaths.length) {
      return { tracks: [], error: null };
    }

    const folderPath = result.filePaths[0];
    const audioFiles = await scanFolderRecursively(folderPath);

    if (audioFiles.length === 0) {
      return { tracks: [], error: 'No supported audio files found in folder.' };
    }

    const tracks = [];
    for (const filePath of audioFiles) {
      const track = await extractTrackMetadata(filePath);
      tracks.push(track);
    }
    return { tracks, error: null, totalFound: audioFiles.length };
  } catch (err) {
    console.error('[VIBE Import] Error importing folder:', err);
    return { tracks: [], error: err.message };
  }
});

// Unified Database IPC Handlers
ipcMain.handle('data:load', async () => {
  return await loadAppData();
});

ipcMain.handle('data:save', async (_event, data) => {
  if (!data || typeof data !== 'object') return false;
  return await saveAppData(data);
});

// Spotify PKCE OAuth Authentication IPC
ipcMain.handle('spotify:start-auth', async (_event, clientId) => {
  if (!clientId || typeof clientId !== 'string') {
    return { success: false, error: 'A valid Spotify Client ID is required.' };
  }

  const cleanClientId = clientId.trim();
  const verifier = generateCodeVerifier();
  const challenge = generateCodeChallenge(verifier);
  const redirectUri = 'http://127.0.0.1:8888/callback';

  const authUrl = `https://accounts.spotify.com/authorize?client_id=${encodeURIComponent(
    cleanClientId
  )}&response_type=code&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&code_challenge_method=S256&code_challenge=${encodeURIComponent(
    challenge
  )}&scope=${encodeURIComponent(
    'user-read-playback-state user-modify-playback-state user-read-currently-playing'
  )}`;

  return new Promise((resolve) => {
    if (activeOAuthServer) {
      try {
        activeOAuthServer.close();
      } catch (e) {}
    }

    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, 'http://127.0.0.1:8888');
        if (reqUrl.pathname === '/callback') {
          const code = reqUrl.searchParams.get('code');
          const error = reqUrl.searchParams.get('error');

          if (error) {
            res.writeHead(400, { 'Content-Type': 'text/html' });
            res.end(`<html><body style="background:#0e0f12;color:#eee;font-family:sans-serif;padding:40px;text-align:center;"><h2>Spotify Authorization Failed</h2><p>${error}</p><p>You can close this tab and return to VIBE.</p></body></html>`);
            resolve({ success: false, error: `Spotify returned error: ${error}` });
            server.close();
            activeOAuthServer = null;
            return;
          }

          if (code) {
            // Exchange code with PKCE verifier
            const bodyParams = new URLSearchParams({
              client_id: cleanClientId,
              grant_type: 'authorization_code',
              code,
              redirect_uri: redirectUri,
              code_verifier: verifier,
            });

            const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: bodyParams.toString(),
            });

            const tokenData = await tokenRes.json();

            if (tokenData.access_token) {
              const fullTokens = {
                clientId: cleanClientId,
                accessToken: tokenData.access_token,
                refreshToken: tokenData.refresh_token,
                expiresAt: Date.now() + (tokenData.expires_in - 60) * 1000,
              };

              await fs.promises.writeFile(
                getSpotifyTokenPath(),
                JSON.stringify(fullTokens, null, 2),
                'utf8'
              );

              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end(`<html><body style="background:#0e0f12;color:#eee;font-family:sans-serif;padding:40px;text-align:center;"><h2 style="color:#ffffff;">Connected to Spotify!</h2><p style="color:#888;">Authorization successful. You may close this tab and return to VIBE.</p></body></html>`);

              resolve({ success: true, tokenData: fullTokens });
            } else {
              res.writeHead(400, { 'Content-Type': 'text/html' });
              res.end(`<html><body style="background:#0e0f12;color:#eee;font-family:sans-serif;padding:40px;text-align:center;"><h2>Token Exchange Failed</h2><p>${tokenData.error_description || 'Unknown error'}</p></body></html>`);
              resolve({ success: false, error: tokenData.error_description || 'Token exchange failed' });
            }
          }
          server.close();
          activeOAuthServer = null;
        }
      } catch (err) {
        console.error('[Spotify OAuth] Server error:', err);
        resolve({ success: false, error: err.message });
        server.close();
        activeOAuthServer = null;
      }
    });

    server.listen(8888, '127.0.0.1', () => {
      activeOAuthServer = server;
      shell.openExternal(authUrl);
    });

    // 2-minute safety timeout
    setTimeout(() => {
      if (activeOAuthServer === server) {
        server.close();
        activeOAuthServer = null;
        resolve({ success: false, error: 'Spotify authorization timed out.' });
      }
    }, 120000);
  });
});

ipcMain.handle('spotify:load-tokens', async () => {
  try {
    const tokenPath = getSpotifyTokenPath();
    if (!fs.existsSync(tokenPath)) return null;
    const content = await fs.promises.readFile(tokenPath, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error('[Spotify Tokens] Error reading tokens:', err);
    return null;
  }
});

ipcMain.handle('spotify:save-tokens', async (_event, tokens) => {
  try {
    const tokenPath = getSpotifyTokenPath();
    await fs.promises.writeFile(tokenPath, JSON.stringify(tokens, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[Spotify Tokens] Error saving tokens:', err);
    return false;
  }
});

ipcMain.handle('spotify:clear-tokens', async () => {
  try {
    const tokenPath = getSpotifyTokenPath();
    if (fs.existsSync(tokenPath)) {
      await fs.promises.unlink(tokenPath);
    }
    return true;
  } catch (err) {
    console.error('[Spotify Tokens] Error clearing tokens:', err);
    return false;
  }
});

// System & Hardware Volume Control IPC
let pendingSystemVolume = null;
let systemVolumeTimer = null;

ipcMain.handle('system:set-volume', async (_event, level) => {
  pendingSystemVolume = Math.max(0, Math.min(1, Number(level) || 0));
  if (systemVolumeTimer) clearTimeout(systemVolumeTimer);

  return new Promise((resolve) => {
    systemVolumeTimer = setTimeout(() => {
      const targetVol = pendingSystemVolume;
      const scriptPath = path.join(__dirname, '../scripts/system-volume.ps1');
      const child = spawn(
        'powershell',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-Action', 'set', '-Level', String(targetVol)],
        { windowsHide: true }
      );
      child.on('exit', () => resolve({ success: true, volume: targetVol }));
      child.on('error', () => resolve({ success: false }));
    }, 40);
  });
});

ipcMain.handle('system:get-volume', async () => {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, '../scripts/system-volume.ps1');
    const child = spawn(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-Action', 'get'],
      { windowsHide: true }
    );
    let out = '';
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.on('exit', () => {
      try {
        resolve(JSON.parse(out.trim()));
      } catch {
        resolve({ volume: 1.0, isMuted: false });
      }
    });
    child.on('error', () => resolve({ volume: 1.0, isMuted: false }));
  });
});

ipcMain.handle('system:set-mute', async (_event, muted) => {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, '../scripts/system-volume.ps1');
    const child = spawn(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-Action', 'mute', '-Mute', muted ? '$true' : '$false'],
      { windowsHide: true }
    );
    child.on('exit', () => resolve({ success: true }));
    child.on('error', () => resolve({ success: false }));
  });
});

// Windows Global Media Controls IPC
ipcMain.handle('windows:send-media-command', async (_event, command) => {
  return new Promise((resolve) => {
    const validCommands = ['play_pause', 'next', 'prev', 'stop'];
    if (!validCommands.includes(command)) {
      return resolve({ success: false, error: 'Invalid command' });
    }

    const scriptPath = path.join(__dirname, '../scripts/media-control.ps1');
    const child = spawn(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-command', command],
      { windowsHide: true }
    );

    child.on('exit', (code) => {
      resolve({ success: code === 0 });
    });

    child.on('error', (err) => {
      resolve({ success: false, error: err.message });
    });
  });
});

ipcMain.handle('windows:get-media-sessions', async () => {
  return new Promise((resolve) => {
    const psCommand = `Get-Process | Where-Object { $_.ProcessName -in 'chrome', 'msedge', 'firefox', 'brave', 'spotify', 'vlc', 'itunes', 'wmplayer' } | Select-Object -Property ProcessName, MainWindowTitle | ConvertTo-Json`;
    const child = spawn('powershell', ['-NoProfile', '-Command', psCommand], { windowsHide: true });

    let stdout = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });

    child.on('exit', () => {
      try {
        if (!stdout.trim()) {
          return resolve({ sessions: [] });
        }
        const parsed = JSON.parse(stdout);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        const sessions = list.map((item) => ({
          name: item.ProcessName,
          title: item.MainWindowTitle || '',
          source:
            item.ProcessName === 'chrome'
              ? 'Google Chrome'
              : item.ProcessName === 'msedge'
              ? 'Microsoft Edge'
              : item.ProcessName === 'firefox'
              ? 'Mozilla Firefox'
              : item.ProcessName === 'spotify'
              ? 'Spotify Desktop'
              : item.ProcessName === 'vlc'
              ? 'VLC Media Player'
              : item.ProcessName,
        }));
        resolve({ sessions });
      } catch (e) {
        resolve({ sessions: [] });
      }
    });

    child.on('error', () => {
      resolve({ sessions: [] });
    });
  });
});

// Windows GSMTC Active Media Session & Controls IPC Bridge
ipcMain.handle('windows:get-active-media-session', async (_event, target = 'spotify') => {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, '../scripts/gsmtc-helper.ps1');
    const child = spawn(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-Action', 'get', '-Target', target],
      { windowsHide: true }
    );

    let stdout = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });

    child.on('exit', () => {
      try {
        const trimmed = stdout.trim();
        if (!trimmed) {
          return resolve({ available: false, state: 'No active media session' });
        }
        const data = JSON.parse(trimmed);
        resolve(data);
      } catch (e) {
        resolve({ available: false, state: 'Media session unavailable', error: e.message });
      }
    });

    child.on('error', (err) => {
      resolve({ available: false, state: 'Media session unavailable', error: err.message });
    });
  });
});

ipcMain.handle('windows:send-session-control', async (_event, action = 'toggle', target = 'spotify', position = 0) => {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, '../scripts/gsmtc-helper.ps1');
    const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-Action', action, '-Target', target];
    if (action === 'seek' && typeof position === 'number') {
      args.push('-Position', String(position));
    }
    const child = spawn('powershell', args, { windowsHide: true });

    let stdout = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });

    child.on('exit', () => {
      try {
        const trimmed = stdout.trim();
        const data = trimmed ? JSON.parse(trimmed) : { success: true };
        resolve(data);
      } catch (e) {
        resolve({ success: false, error: e.message });
      }
    });

    child.on('error', (err) => {
      resolve({ success: false, error: err.message });
    });
  });
});

app.whenReady().then(async () => {
  protocol.handle('vibe-audio', async (request) => {
    try {
      const urlObj = new URL(request.url);
      let filePath = '';
      if (urlObj.searchParams.has('path')) {
        filePath = decodeURIComponent(urlObj.searchParams.get('path'));
      } else {
        filePath = decodeURIComponent(urlObj.pathname);
        if (process.platform === 'win32' && filePath.startsWith('/')) {
          filePath = filePath.slice(1);
        }
      }

      filePath = path.normalize(filePath);

      // Security Audit: Check file extension against whitelist of supported audio formats
      const ext = path.extname(filePath).toLowerCase();
      if (!SUPPORTED_EXTS.has(ext)) {
        console.warn('[vibe-audio] Blocked unauthorized non-audio file access:', filePath);
        return new Response('Forbidden', { status: 403 });
      }

      // Verify file exists and is a regular file
      try {
        const stat = fs.statSync(filePath);
        if (!stat.isFile()) {
          return new Response('Not a file', { status: 400 });
        }
      } catch (err) {
        return new Response('File not found', { status: 404 });
      }

      // Fetch file with request headers (supporting range requests)
      const res = await net.fetch(pathToFileURL(filePath).toString(), {
        headers: request.headers,
      });

      // Wrap response with CORS headers so Web Audio API MediaElementSource does not mute/output zeroes
      const headers = new Headers(res.headers);
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      headers.set('Access-Control-Allow-Headers', '*');

      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers,
      });
    } catch (err) {
      console.error('[vibe-audio] Error serving audio file:', err);
      return new Response('Error loading audio', { status: 500 });
    }
  });

  console.log('[VIBE] Electron App ready');
  createTray();
  await createWindow();

  // Load app settings and initialize global shortcuts
  if (appDataCache?.appSettings?.shortcuts) {
    registerGlobalShortcuts(appDataCache.appSettings.shortcuts);
  } else {
    registerGlobalShortcuts(DEFAULT_SHORTCUTS);
  }

  // Handle display disconnection/removal
  screen.on('display-removed', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const bounds = mainWindow.getBounds();
    const clamped = validateAndClampPosition(bounds.x, bounds.y, bounds.width, bounds.height);
    if (clamped && (clamped.x !== bounds.x || clamped.y !== bounds.y)) {
      mainWindow.setPosition(clamped.x, clamped.y, true);
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
