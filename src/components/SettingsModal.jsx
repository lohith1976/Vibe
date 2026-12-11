import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sliders,
  Monitor,
  RotateCcw,
  Keyboard,
  Check,
  AlertTriangle,
  LogOut,
  AppWindow,
  Palette,
  Volume2,
  Activity,
  Layers,
  Sparkles,
  MousePointer,
  Radio,
  Headphones,
  RefreshCw,
  CheckCircle2,
  Info,
  HelpCircle,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

export function SettingsModal() {
  const {
    isSettingsOpen,
    setSettingsOpen,
    appearance,
    updateAppearance,
    playerSettings,
    updatePlayerSettings,
    visualizerEnabled,
    visualizerMode,
    visualizerSensitivity,
    visualizerBarCount,
    visualizerSpeed,
    updateVisualizerSettings,
    audioSettings,
    updateAudioSettings,
    audioOutputDevices,
    fetchAudioOutputs,
    resetSettingsCategory,
    launchAtStartup,
    setLaunchAtStartup,
    shortcuts,
    shortcutStatus,
    resetPosition,
    quitApp,
    appVersion,
    isCheckingForUpdates,
    updateStatus,
    checkForUpdates,
    resetOnboarding,
  } = usePlayerStore();

  const [activeTab, setActiveTab] = useState('appearance');
  const [resetFeedback, setResetFeedback] = useState(null);

  useEffect(() => {
    if (isSettingsOpen) {
      fetchAudioOutputs();
    }
  }, [isSettingsOpen, fetchAudioOutputs]);

  if (!isSettingsOpen) return null;

  const handleResetCategory = (cat) => {
    resetSettingsCategory(cat);
    setResetFeedback(cat);
    setTimeout(() => setResetFeedback(null), 2000);
  };

  const handleResetPosition = async () => {
    await resetPosition();
    setResetFeedback('position');
    setTimeout(() => setResetFeedback(null), 2000);
  };

  const tabs = [
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'player', label: 'Player', icon: MousePointer },
    { id: 'visualizer', label: 'Visualizer', icon: Activity },
    { id: 'audio', label: 'Audio', icon: Volume2 },
    { id: 'windows', label: 'Windows', icon: Monitor },
    { id: 'about', label: 'About', icon: Sparkles },
  ];

  const shortcutLabels = [
    { key: 'playPause', label: 'Play / Pause', defaultAcc: 'Ctrl + Alt + Space' },
    { key: 'next', label: 'Next Track', defaultAcc: 'Ctrl + Alt + Right' },
    { key: 'prev', label: 'Previous Track', defaultAcc: 'Ctrl + Alt + Left' },
    { key: 'toggleWindow', label: 'Show / Hide VIBE', defaultAcc: 'Ctrl + Alt + V' },
  ];

  return (
    <AnimatePresence>
      <div className="absolute inset-0 z-50 flex items-center justify-center p-2.5">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSettingsOpen(false)}
          className="absolute inset-0 bg-black/65 backdrop-blur-md rounded-2xl"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full h-full max-h-[610px] flex flex-col bg-[#111216]/92 border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-2xl overflow-hidden text-white"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 select-none bg-white/[0.02]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center text-white/90">
                <Sliders size={14} />
              </div>
              <div>
                <h2 className="text-sm font-semibold tracking-wide text-white">VIBE Settings</h2>
                <p className="text-[10px] text-white/40">Personalization & Desktop Preferences</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center px-4 pt-2 border-b border-white/5 gap-1 select-none overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                    isActive
                      ? 'bg-white/15 text-white shadow-sm border border-white/10'
                      : 'text-white/40 hover:text-white/80 hover:bg-white/5'
                  }`}
                >
                  <Icon size={12} className={isActive ? 'text-white' : 'text-white/40'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Panels */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 custom-scrollbar text-xs">
            {/* TAB 1: APPEARANCE */}
            {activeTab === 'appearance' && (
              <div className="space-y-4">
                {/* Live Preview Box */}
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-white/50">
                    <span className="flex items-center gap-1 font-medium text-white/80">
                      <Sparkles size={11} />
                      Live Glass Preview
                    </span>
                    <span className="text-[10px] font-mono">Real-Time CSS Render</span>
                  </div>
                  <div className="h-16 rounded-xl flex items-center justify-between px-4 glass-panel border border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center text-white/70">
                        <Layers size={14} />
                      </div>
                      <div>
                        <div className="text-[11px] font-semibold text-white">Frosted Glass Surface</div>
                        <div className="text-[9px] text-white/40">
                          Opacity: {Math.round(appearance.glassOpacity * 100)}% · Blur: {appearance.glassBlur}px
                        </div>
                      </div>
                    </div>
                    <div className="px-2 py-1 rounded-md text-[10px] bg-white/10 border border-white/10 text-white/80 font-mono">
                      VIBE
                    </div>
                  </div>
                </div>

                {/* Appearance Sliders */}
                <div className="space-y-3">
                  {/* Glass Opacity Slider */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white/90 font-medium">Glass Opacity</span>
                      <span className="text-white/50 font-mono text-[11px]">
                        {Math.round(appearance.glassOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.35"
                      max="0.98"
                      step="0.01"
                      value={appearance.glassOpacity}
                      onChange={(e) => updateAppearance({ glassOpacity: parseFloat(e.target.value) })}
                      className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Background Blur Slider */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white/90 font-medium">Background Blur Intensity</span>
                      <span className="text-white/50 font-mono text-[11px]">{appearance.glassBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min="8"
                      max="50"
                      step="1"
                      value={appearance.glassBlur}
                      onChange={(e) => updateAppearance({ glassBlur: parseInt(e.target.value, 10) })}
                      className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Corner Radius Slider */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white/90 font-medium">Corner Radius</span>
                      <span className="text-white/50 font-mono text-[11px]">{appearance.cornerRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min="12"
                      max="36"
                      step="1"
                      value={appearance.cornerRadius}
                      onChange={(e) => updateAppearance({ cornerRadius: parseInt(e.target.value, 10) })}
                      className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Border Opacity Slider */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white/90 font-medium">Subtle Border Opacity</span>
                      <span className="text-white/50 font-mono text-[11px]">
                        {Math.round(appearance.borderOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.02"
                      max="0.35"
                      step="0.01"
                      value={appearance.borderOpacity}
                      onChange={(e) => updateAppearance({ borderOpacity: parseFloat(e.target.value) })}
                      className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Shadow Intensity Slider */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white/90 font-medium">Glass Shadow Depth</span>
                      <span className="text-white/50 font-mono text-[11px]">
                        {Math.round(appearance.shadowIntensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.10"
                      max="1.0"
                      step="0.05"
                      value={appearance.shadowIntensity}
                      onChange={(e) => updateAppearance({ shadowIntensity: parseFloat(e.target.value) })}
                      className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Widget Width & Height Dimensions */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-white/80">Compact Width</span>
                        <span className="font-mono text-white/50">{appearance.compactWidth}px</span>
                      </div>
                      <input
                        type="range"
                        min="280"
                        max="420"
                        step="10"
                        value={appearance.compactWidth}
                        onChange={(e) => updateAppearance({ compactWidth: parseInt(e.target.value, 10) })}
                        className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-white/80">Expanded Width</span>
                        <span className="font-mono text-white/50">{appearance.expandedWidth}px</span>
                      </div>
                      <input
                        type="range"
                        min="720"
                        max="1200"
                        step="20"
                        value={appearance.expandedWidth}
                        onChange={(e) => updateAppearance({ expandedWidth: parseInt(e.target.value, 10) })}
                        className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Expanded Height Slider */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white/90 font-medium">Expanded Card Height</span>
                      <span className="text-white/50 font-mono text-[11px]">{appearance.expandedHeight}px</span>
                    </div>
                    <input
                      type="range"
                      min="400"
                      max="600"
                      step="10"
                      value={appearance.expandedHeight}
                      onChange={(e) => updateAppearance({ expandedHeight: parseInt(e.target.value, 10) })}
                      className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Animation Speed Selector */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <div>
                      <p className="font-medium text-white/90">Animation Speed</p>
                      <p className="text-[10px] text-white/40 mt-0.5">Motion spring dynamics</p>
                    </div>
                    <div className="flex items-center p-0.5 rounded-lg bg-black/40 border border-white/10">
                      {['fast', 'normal', 'relaxed'].map((speed) => (
                        <button
                          key={speed}
                          type="button"
                          onClick={() => updateAppearance({ animationSpeed: speed })}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-medium capitalize transition-all ${
                            appearance.animationSpeed === speed
                              ? 'bg-white text-black shadow-sm'
                              : 'text-white/50 hover:text-white'
                          }`}
                        >
                          {speed}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Reset Appearance Button */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleResetCategory('appearance')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-[11px] font-medium transition-colors"
                  >
                    {resetFeedback === 'appearance' ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>Restored Defaults</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw size={12} />
                        <span>Reset Appearance</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: PLAYER SETTINGS */}
            {activeTab === 'player' && (
              <div className="space-y-3">
                {/* Default Mode Selector */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div>
                    <p className="font-medium text-white/90">Default Launch Mode</p>
                    <p className="text-[10px] text-white/40 mt-0.5">Widget size when app starts</p>
                  </div>
                  <div className="flex items-center p-0.5 rounded-lg bg-black/40 border border-white/10">
                    <button
                      type="button"
                      onClick={() => updatePlayerSettings({ defaultMode: 'compact' })}
                      className={`px-3 py-1 rounded-md text-[11px] font-medium transition-all ${
                        playerSettings.defaultMode === 'compact'
                          ? 'bg-white text-black shadow-sm'
                          : 'text-white/50 hover:text-white'
                      }`}
                    >
                      Compact
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePlayerSettings({ defaultMode: 'expanded' })}
                      className={`px-3 py-1 rounded-md text-[11px] font-medium transition-all ${
                        playerSettings.defaultMode === 'expanded'
                          ? 'bg-white text-black shadow-sm'
                          : 'text-white/50 hover:text-white'
                      }`}
                    >
                      Expanded
                    </button>
                  </div>
                </div>

                {/* Hover Expansion Enable/Disable */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="pr-4">
                    <p className="font-medium text-white/90">Hover Auto-Expansion</p>
                    <p className="text-[10px] text-white/40 mt-0.5">
                      Automatically expand widget when pointer enters. Click expands when disabled.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updatePlayerSettings({ hoverExpansion: !playerSettings.hoverExpansion })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      playerSettings.hoverExpansion ? 'bg-white' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                        playerSettings.hoverExpansion ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                      }`}
                    />
                  </button>
                </div>

                {/* Hover Delay Slider */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-white/90 font-medium">Collapse Delay</span>
                      <p className="text-[10px] text-white/40 mt-0.5">Grace period before auto-collapsing</p>
                    </div>
                    <span className="text-white/50 font-mono text-[11px]">{playerSettings.hoverDelay}ms</span>
                  </div>
                  <input
                    type="range"
                    min="150"
                    max="800"
                    step="50"
                    value={playerSettings.hoverDelay}
                    onChange={(e) => updatePlayerSettings({ hoverDelay: parseInt(e.target.value, 10) })}
                    className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Auto Collapse Preference */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="pr-4">
                    <p className="font-medium text-white/90">Auto-Collapse on Mouse Leave</p>
                    <p className="text-[10px] text-white/40 mt-0.5">
                      Collapse back to compact pill after mouse leaves.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updatePlayerSettings({ autoCollapse: !playerSettings.autoCollapse })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      playerSettings.autoCollapse ? 'bg-white' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                        playerSettings.autoCollapse ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                      }`}
                    />
                  </button>
                </div>

                {/* Always on Top */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="pr-4">
                    <p className="font-medium text-white/90">Always on Top</p>
                    <p className="text-[10px] text-white/40 mt-0.5">
                      Keep floating above all other application windows.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updatePlayerSettings({ alwaysOnTop: !playerSettings.alwaysOnTop })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      playerSettings.alwaysOnTop ? 'bg-white' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                        playerSettings.alwaysOnTop ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                      }`}
                    />
                  </button>
                </div>

                {/* Remember Window Position */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="pr-4">
                    <p className="font-medium text-white/90">Remember Window Position</p>
                    <p className="text-[10px] text-white/40 mt-0.5">
                      Preserve custom screen coordinates across launches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updatePlayerSettings({ rememberPosition: !playerSettings.rememberPosition })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      playerSettings.rememberPosition ? 'bg-white' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                        playerSettings.rememberPosition ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                      }`}
                    />
                  </button>
                </div>

                {/* Reset Buttons */}
                <div className="pt-2 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={handleResetPosition}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-[11px] font-medium transition-colors"
                  >
                    {resetFeedback === 'position' ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>Position Reset</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw size={12} />
                        <span>Reset Window Position</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleResetCategory('player')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-[11px] font-medium transition-colors"
                  >
                    {resetFeedback === 'player' ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>Restored</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw size={12} />
                        <span>Reset Player</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: VISUALIZER SETTINGS */}
            {activeTab === 'visualizer' && (
              <div className="space-y-3">
                {/* Visualizer Enable Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="pr-4">
                    <p className="font-medium text-white/90">Enable Visualizer</p>
                    <p className="text-[10px] text-white/40 mt-0.5">Real-time Web Audio API frequency analysis</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateVisualizerSettings({ visualizerEnabled: !visualizerEnabled })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      visualizerEnabled ? 'bg-white' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                        visualizerEnabled ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                      }`}
                    />
                  </button>
                </div>

                {/* Mode Selector */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div>
                    <p className="font-medium text-white/90">Visualizer Mode</p>
                    <p className="text-[10px] text-white/40 mt-0.5">Geometry and style</p>
                  </div>
                  <div className="flex items-center p-0.5 rounded-lg bg-black/40 border border-white/10">
                    {[
                      { id: 'bars', label: 'Spectrum' },
                      { id: 'wave', label: 'Waveform' },
                      { id: 'circle', label: 'Circular' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updateVisualizerSettings({ visualizerMode: mode.id })}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                          visualizerMode === mode.id
                            ? 'bg-white text-black shadow-sm'
                            : 'text-white/50 hover:text-white'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sensitivity Slider */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-white/90 font-medium">Frequency Sensitivity</span>
                      <p className="text-[10px] text-white/40 mt-0.5">Amplitude scaling multiplier</p>
                    </div>
                    <span className="text-white/50 font-mono text-[11px]">{visualizerSensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.1"
                    value={visualizerSensitivity}
                    onChange={(e) => updateVisualizerSettings({ visualizerSensitivity: parseFloat(e.target.value) })}
                    className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Spectrum Bar Count */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div>
                    <p className="font-medium text-white/90">Spectrum Bar Count</p>
                    <p className="text-[10px] text-white/40 mt-0.5">Discrete frequency resolution</p>
                  </div>
                  <div className="flex items-center p-0.5 rounded-lg bg-black/40 border border-white/10">
                    {[16, 24, 32, 48, 64].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => updateVisualizerSettings({ visualizerBarCount: count })}
                        className={`px-2 py-1 rounded-md text-[10px] font-mono transition-all ${
                          visualizerBarCount === count
                            ? 'bg-white text-black shadow-sm'
                            : 'text-white/50 hover:text-white'
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Animation Smoothing Speed */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-white/90 font-medium">Smoothing & Decay Speed</span>
                      <p className="text-[10px] text-white/40 mt-0.5">
                        {visualizerSpeed < 0.75 ? 'Responsive & Snappy' : visualizerSpeed > 0.88 ? 'Silky & Fluid' : 'Balanced'}
                      </p>
                    </div>
                    <span className="text-white/50 font-mono text-[11px]">
                      {Math.round(visualizerSpeed * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.60"
                    max="0.95"
                    step="0.02"
                    value={visualizerSpeed}
                    onChange={(e) => updateVisualizerSettings({ visualizerSpeed: parseFloat(e.target.value) })}
                    className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Reset Visualizer */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleResetCategory('visualizer')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-[11px] font-medium transition-colors"
                  >
                    {resetFeedback === 'visualizer' ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>Restored</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw size={12} />
                        <span>Reset Visualizer</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: AUDIO SETTINGS */}
            {activeTab === 'audio' && (
              <div className="space-y-3">
                {/* Default Volume */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-white/90 font-medium">Default Volume Level</span>
                      <p className="text-[10px] text-white/40 mt-0.5">Starting playback volume</p>
                    </div>
                    <span className="text-white/50 font-mono text-[11px]">
                      {Math.round(audioSettings.defaultVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="1.0"
                    step="0.05"
                    value={audioSettings.defaultVolume}
                    onChange={(e) => updateAudioSettings({ defaultVolume: parseFloat(e.target.value) })}
                    className="w-full accent-white h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Resume Playback Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="pr-4">
                    <p className="font-medium text-white/90">Resume Playback Position</p>
                    <p className="text-[10px] text-white/40 mt-0.5">
                      Remembers last played song and exact progress position on restart.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateAudioSettings({ resumePlayback: !audioSettings.resumePlayback })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      audioSettings.resumePlayback ? 'bg-white' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                        audioSettings.resumePlayback ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                      }`}
                    />
                  </button>
                </div>

                {/* Default Shuffle Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="pr-4">
                    <p className="font-medium text-white/90">Shuffle by Default</p>
                    <p className="text-[10px] text-white/40 mt-0.5">Enable randomized track order on playback start</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateAudioSettings({ defaultShuffle: !audioSettings.defaultShuffle })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      audioSettings.defaultShuffle ? 'bg-white' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                        audioSettings.defaultShuffle ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                      }`}
                    />
                  </button>
                </div>

                {/* Default Repeat Mode */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                  <div>
                    <p className="font-medium text-white/90">Default Repeat Mode</p>
                    <p className="text-[10px] text-white/40 mt-0.5">Queue looping behavior</p>
                  </div>
                  <div className="flex items-center p-0.5 rounded-lg bg-black/40 border border-white/10">
                    {[
                      { id: 'none', label: 'Off' },
                      { id: 'all', label: 'All' },
                      { id: 'one', label: 'One' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updateAudioSettings({ defaultRepeat: mode.id })}
                        className={`px-3 py-1 rounded-md text-[11px] font-medium transition-all ${
                          audioSettings.defaultRepeat === mode.id
                            ? 'bg-white text-black shadow-sm'
                            : 'text-white/50 hover:text-white'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Audio Output Selection */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-white/90 flex items-center gap-1.5">
                      <Headphones size={13} />
                      Audio Output Device
                    </span>
                    <button
                      type="button"
                      onClick={fetchAudioOutputs}
                      className="text-[10px] text-white/40 hover:text-white transition-colors"
                    >
                      Refresh
                    </button>
                  </div>
                  <select
                    value={audioSettings.audioOutputDevice || 'default'}
                    onChange={(e) => updateAudioSettings({ audioOutputDevice: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-white text-[11px] focus:outline-none focus:border-white/30"
                  >
                    <option value="default" className="bg-[#121318] text-white">Default System Output</option>
                    {audioOutputDevices.map((dev) => (
                      <option key={dev.deviceId} value={dev.deviceId} className="bg-[#121318] text-white">
                        {dev.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Reset Audio */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleResetCategory('audio')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-[11px] font-medium transition-colors"
                  >
                    {resetFeedback === 'audio' ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>Restored</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw size={12} />
                        <span>Reset Audio</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 5: WINDOWS & SYSTEM */}
            {activeTab === 'windows' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  {/* Launch at Windows Startup */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <div className="pr-4">
                      <p className="font-medium text-white/90">Launch on Windows Startup</p>
                      <p className="text-[10px] text-white/40 mt-0.5">
                        Automatically boots VIBE minimized to system tray.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLaunchAtStartup(!launchAtStartup)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                        launchAtStartup ? 'bg-white' : 'bg-white/15'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                          launchAtStartup ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Close Minimizes to Tray */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <div className="pr-4">
                      <p className="font-medium text-white/90">Close Minimizes to Tray</p>
                      <p className="text-[10px] text-white/40 mt-0.5">
                        [X] hides VIBE to taskbar tray without stopping music playback.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updatePlayerSettings({ minimizeToTray: !playerSettings.minimizeToTray })}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                        playerSettings.minimizeToTray ? 'bg-white' : 'bg-white/15'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full transition duration-200 ease-in-out ${
                          playerSettings.minimizeToTray ? 'translate-x-4 bg-black shadow-sm' : 'translate-x-0 bg-white/50'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Global Shortcuts */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                    <Keyboard size={12} />
                    Global Shortcuts
                  </div>
                  <div className="rounded-xl bg-white/[0.03] border border-white/5 divide-y divide-white/5 overflow-hidden">
                    {shortcutLabels.map((item) => {
                      const status = shortcutStatus[item.key];
                      const isRegistered = status?.registered !== false;
                      return (
                        <div key={item.key} className="flex items-center justify-between px-3.5 py-2 text-[11px]">
                          <span className="text-white/80 font-medium">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <kbd className="px-2 py-0.5 rounded bg-white/10 border border-white/10 text-[10px] text-white/90 font-mono">
                              {item.defaultAcc}
                            </kbd>
                            {isRegistered ? (
                              <span className="flex items-center gap-1 text-[10px] text-white/40">
                                <Check size={11} className="text-white/60" />
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-[10px] text-amber-400/80">
                                <AlertTriangle size={11} />
                                <span>Conflict</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Reset All Settings to Factory Defaults */}
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white/80">Reset Everything</p>
                    <p className="text-[10px] text-white/40">Restore all appearance, player and audio settings</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleResetCategory('all')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[11px] font-medium transition-colors"
                  >
                    {resetFeedback === 'all' ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>All Defaults Restored</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw size={12} />
                        <span>Reset All Settings</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Application Genuine Exit */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white/80">Quit VIBE</p>
                    <p className="text-[10px] text-white/40">Terminates background process & tray icon</p>
                  </div>
                  <button
                    type="button"
                    onClick={quitApp}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-200 hover:text-white text-[11px] font-medium transition-colors"
                  >
                    <LogOut size={13} />
                    <span>Exit VIBE</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 6: ABOUT & RELEASE INFORMATION */}
            {activeTab === 'about' && (
              <div className="space-y-4">
                {/* Product Branding Card */}
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white text-black font-black text-sm flex items-center justify-center tracking-tighter shadow-md">
                      VB
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-white text-sm tracking-wide">VIBE Desktop</h3>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-medium bg-white/10 border border-white/15 text-white/90">
                          v{appVersion || '1.0.0'}
                        </span>
                      </div>
                      <p className="text-[10px] text-white/45 mt-0.5">
                        Monochrome Glassmorphic Music Player for Windows
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={checkForUpdates}
                    disabled={isCheckingForUpdates}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[11px] font-medium transition-colors disabled:opacity-50"
                  >
                    <RefreshCw size={12} className={isCheckingForUpdates ? 'animate-spin' : ''} />
                    <span>{isCheckingForUpdates ? 'Checking...' : 'Check Updates'}</span>
                  </button>
                </div>

                {/* Update Status Feedback */}
                {updateStatus && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-2.5 rounded-xl bg-white/[0.02] border border-white/10 flex items-center justify-between text-[11px]"
                  >
                    <div className="flex items-center gap-2 text-white/80">
                      <CheckCircle2 size={13} className="text-white" />
                      <span>
                        {updateStatus === 'latest'
                          ? `VIBE is up to date (Version ${appVersion})`
                          : 'Checking for updates...'}
                      </span>
                    </div>
                    <span className="text-[10px] text-white/40">Latest Release</span>
                  </motion.div>
                )}

                {/* Release 1.0 Release Notes */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                    <Info size={12} />
                    Release 1.0 Highlights
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2.5 text-[11px] text-white/70">
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/60 mt-1 shrink-0" />
                      <p>
                        <strong className="text-white font-medium">Local Audio Engine:</strong> Offline lossless & compressed playback (MP3, WAV, FLAC, M4A, AAC, OGG) via secure protocol streaming.
                      </p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/60 mt-1 shrink-0" />
                      <p>
                        <strong className="text-white font-medium">Real-time Visualizer:</strong> Hardware-accelerated Web Audio API frequency analysis with Spectrum Bars, Waveform and Circular modes.
                      </p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/60 mt-1 shrink-0" />
                      <p>
                        <strong className="text-white font-medium">Windows Desktop Integration:</strong> System tray controls, global media hotkeys, multi-monitor bounds restoration and startup launch.
                      </p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/60 mt-1 shrink-0" />
                      <p>
                        <strong className="text-white font-medium">Smart Queue & Library:</strong> Drag-and-drop queue reordering, shuffle, repeat modes, recursive music folder scanner and ID3 tag extraction.
                      </p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/60 mt-1 shrink-0" />
                      <p>
                        <strong className="text-white font-medium">External Sessions:</strong> Spotify PKCE OAuth integration and Windows Media Session transport synchronization.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Keyboard Shortcut Cheat Sheet */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                    <HelpCircle size={12} />
                    Keyboard Accessibility
                  </div>
                  <div className="rounded-xl bg-white/[0.02] border border-white/5 divide-y divide-white/5 text-[11px]">
                    <div className="flex items-center justify-between px-3 py-1.5">
                      <span className="text-white/60">Play / Pause</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white/80">Space</kbd>
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5">
                      <span className="text-white/60">Next / Previous Track</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white/80">→ / ←</kbd>
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5">
                      <span className="text-white/60">Adjust Volume (5%)</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white/80">↑ / ↓</kbd>
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5">
                      <span className="text-white/60">Toggle Mute</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white/80">M</kbd>
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5">
                      <span className="text-white/60">Collapse Widget</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white/80">Esc</kbd>
                    </div>
                  </div>
                </div>

                {/* Onboarding Reset */}
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white/80">Welcome Tour</p>
                    <p className="text-[10px] text-white/40">Re-experience the first-launch onboarding walkthrough</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetOnboarding();
                      setSettingsOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[11px] font-medium transition-colors"
                  >
                    <RotateCcw size={12} />
                    <span>Replay Tour</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
