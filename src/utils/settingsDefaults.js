/**
 * Default personalization and customization schemas, validation, and DOM style applicator.
 */

export const DEFAULT_APPEARANCE = {
  glassOpacity: 0.78,       // 0.35 to 0.98
  glassBlur: 28,            // 8 to 50 px
  compactWidth: 340,        // 280 to 420 px
  compactHeight: 88,        // 70 to 110 px
  expandedWidth: 960,       // 720 to 1200 px
  expandedHeight: 480,      // 400 to 600 px
  cornerRadius: 24,         // 12 to 36 px
  borderOpacity: 0.08,      // 0.02 to 0.35
  shadowIntensity: 0.75,    // 0.1 to 1.0
  animationSpeed: 'normal', // 'fast' | 'normal' | 'relaxed'
};

export const DEFAULT_PLAYER_SETTINGS = {
  defaultMode: 'compact',     // 'compact' | 'expanded'
  hoverExpansion: true,       // boolean
  hoverDelay: 600,            // 150 to 1000 ms
  alwaysOnTop: true,          // boolean
  rememberPosition: true,     // boolean
  autoCollapse: true,         // boolean
  minimizeToTray: true,       // boolean
};

export const DEFAULT_VISUALIZER_SETTINGS = {
  visualizerEnabled: true,
  visualizerMode: 'bars',     // 'bars' | 'wave' | 'circle'
  visualizerSensitivity: 1.0, // 0.5 to 2.5
  visualizerBarCount: 32,     // 16, 24, 32, 48, 64
  visualizerSpeed: 0.82,      // smoothingTimeConstant 0.6 to 0.95
  visualizerSize: 'standard', // 'compact' | 'standard'
};

export const DEFAULT_AUDIO_SETTINGS = {
  defaultVolume: 0.75,        // 0.0 to 1.0
  resumePlayback: true,       // boolean
  defaultShuffle: false,      // boolean
  defaultRepeat: 'none',      // 'none' | 'all' | 'one'
  audioOutputDevice: 'default',
};

// Validation helpers
export function validateAppearance(app = {}) {
  const clamp = (val, min, max, fallback) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
  };

  const anim = ['fast', 'normal', 'relaxed'].includes(app.animationSpeed)
    ? app.animationSpeed
    : DEFAULT_APPEARANCE.animationSpeed;

  return {
    glassOpacity: clamp(app.glassOpacity, 0.35, 0.98, DEFAULT_APPEARANCE.glassOpacity),
    glassBlur: clamp(app.glassBlur, 8, 50, DEFAULT_APPEARANCE.glassBlur),
    compactWidth: clamp(app.compactWidth, 280, 420, DEFAULT_APPEARANCE.compactWidth),
    compactHeight: clamp(app.compactHeight, 70, 110, DEFAULT_APPEARANCE.compactHeight),
    expandedWidth: clamp(app.expandedWidth, 720, 1200, DEFAULT_APPEARANCE.expandedWidth),
    expandedHeight: clamp(app.expandedHeight, 400, 600, DEFAULT_APPEARANCE.expandedHeight),
    cornerRadius: clamp(app.cornerRadius, 12, 36, DEFAULT_APPEARANCE.cornerRadius),
    borderOpacity: clamp(app.borderOpacity, 0.02, 0.35, DEFAULT_APPEARANCE.borderOpacity),
    shadowIntensity: clamp(app.shadowIntensity, 0.1, 1.0, DEFAULT_APPEARANCE.shadowIntensity),
    animationSpeed: anim,
  };
}

export function validatePlayerSettings(ps = {}) {
  const clamp = (val, min, max, fallback) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
  };

  return {
    defaultMode: ['compact', 'expanded'].includes(ps.defaultMode)
      ? ps.defaultMode
      : DEFAULT_PLAYER_SETTINGS.defaultMode,
    hoverExpansion: typeof ps.hoverExpansion === 'boolean' ? ps.hoverExpansion : true,
    hoverDelay: clamp(ps.hoverDelay, 150, 1000, DEFAULT_PLAYER_SETTINGS.hoverDelay),
    alwaysOnTop: typeof ps.alwaysOnTop === 'boolean' ? ps.alwaysOnTop : true,
    rememberPosition: typeof ps.rememberPosition === 'boolean' ? ps.rememberPosition : true,
    autoCollapse: typeof ps.autoCollapse === 'boolean' ? ps.autoCollapse : true,
    minimizeToTray: typeof ps.minimizeToTray === 'boolean' ? ps.minimizeToTray : true,
  };
}

export function validateVisualizerSettings(vs = {}) {
  const clamp = (val, min, max, fallback) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
  };

  return {
    visualizerEnabled: typeof vs.visualizerEnabled === 'boolean' ? vs.visualizerEnabled : true,
    visualizerMode: ['bars', 'wave', 'circle'].includes(vs.visualizerMode)
      ? vs.visualizerMode
      : DEFAULT_VISUALIZER_SETTINGS.visualizerMode,
    visualizerSensitivity: clamp(vs.visualizerSensitivity, 0.5, 2.5, DEFAULT_VISUALIZER_SETTINGS.visualizerSensitivity),
    visualizerBarCount: clamp(vs.visualizerBarCount, 16, 64, DEFAULT_VISUALIZER_SETTINGS.visualizerBarCount),
    visualizerSpeed: clamp(vs.visualizerSpeed, 0.6, 0.95, DEFAULT_VISUALIZER_SETTINGS.visualizerSpeed),
    visualizerSize: ['compact', 'standard'].includes(vs.visualizerSize)
      ? vs.visualizerSize
      : DEFAULT_VISUALIZER_SETTINGS.visualizerSize,
  };
}

export function validateAudioSettings(as = {}) {
  const clamp = (val, min, max, fallback) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
  };

  return {
    defaultVolume: clamp(as.defaultVolume, 0.0, 1.0, DEFAULT_AUDIO_SETTINGS.defaultVolume),
    resumePlayback: typeof as.resumePlayback === 'boolean' ? as.resumePlayback : true,
    defaultShuffle: typeof as.defaultShuffle === 'boolean' ? as.defaultShuffle : false,
    defaultRepeat: ['none', 'all', 'one'].includes(as.defaultRepeat)
      ? as.defaultRepeat
      : DEFAULT_AUDIO_SETTINGS.defaultRepeat,
    audioOutputDevice: typeof as.audioOutputDevice === 'string' ? as.audioOutputDevice : 'default',
  };
}

/**
 * Dynamically applies appearance parameters to CSS custom properties on document root
 * for instantaneous real-time live preview.
 */
export function applyAppearanceToDOM(appearance) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const validated = validateAppearance(appearance);

  const speedMultiplier =
    validated.animationSpeed === 'fast' ? 0.65 : validated.animationSpeed === 'relaxed' ? 1.4 : 1.0;

  root.style.setProperty('--glass-opacity', String(validated.glassOpacity));
  root.style.setProperty('--glass-blur', `${validated.glassBlur}px`);
  root.style.setProperty('--glass-border-opacity', String(validated.borderOpacity));
  root.style.setProperty('--glass-shadow-opacity', String(validated.shadowIntensity));
  root.style.setProperty('--glass-radius', `${validated.cornerRadius}px`);
  root.style.setProperty('--glass-pill-radius', `${Math.max(12, validated.cornerRadius - 6)}px`);
  root.style.setProperty('--anim-multiplier', String(speedMultiplier));
  root.style.setProperty('--compact-width', `${validated.compactWidth}px`);
  root.style.setProperty('--expanded-width', `${validated.expandedWidth}px`);
  root.style.setProperty('--expanded-height', `${validated.expandedHeight}px`);
}
