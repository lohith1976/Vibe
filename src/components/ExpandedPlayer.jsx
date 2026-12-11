import React, { useRef, useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  ListMusic,
  Library,
  AlertCircle,
  CheckCircle2,
  Music2,
  Heart,
  Radio,
  Monitor,
  Disc3,
  Sliders,
  Pin,
  Minus,
  X,
  Settings,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  ChevronDown,
  BarChart2,
  Activity,
  CircleDot,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/formatTime';
import { RealtimeCanvasVisualizer, COLOR_THEMES } from './RealtimeCanvasVisualizer';
import { UpcomingAlbumCarousel } from './UpcomingAlbumCarousel';
import { QueuePanel } from './QueuePanel';
import { LibraryPanel } from './LibraryPanel';
import { SourceSelector } from './SourceSelector';
import { ExternalMediaView } from './ExternalMediaView';
import { SpotifyQueuePanel } from './SpotifyQueuePanel';
import { artworkService } from '../services/artworkService';
import { extractPaletteFromImage } from '../utils/colorExtractor';

export function ExpandedPlayer() {
  const {
    mediaSource,
    currentTrack,
    isPlaying,
    progress,
    duration,
    volume,
    isMuted,
    playbackMode,
    activeTab,
    setActiveTab,
    queue,
    library,
    playbackError,
    importNotification,
    visualizerEnabled,
    visualizerColor,
    setVisualizerColor,
    visualizerMode,
    setVisualizerMode,
    spotifyPlayback,
    spotifyQueue,
    spotifySessionHistory,
    windowsPlaying,
    windowsSessions,
    isPinned,
    togglePin,
    toggleExpanded,
    isSettingsOpen,
    toggleSettings,
    unifiedTogglePlay,
    unifiedNext,
    unifiedPrevious,
    unifiedSeek,
    unifiedSetVolume,
    isShuffle,
    unifiedToggleShuffle,
    unifiedToggleRepeat,
    togglePlaybackMode,
    toggleFavorite,
    isFavorite,
    toggleMute,
    shuffleQueue,
    clearQueue,
    addNextMockTrack,
  } = usePlayerStore();

  const progressRef = useRef(null);
  const [rightPanelTab, setRightPanelTab] = useState('queue'); // 'queue' | 'library' | 'external'
  const [queueViewMode, setQueueViewMode] = useState('carousel'); // 'carousel' | 'list'
  const [resolvedCover, setResolvedCover] = useState(null);

  // Unified active track, playing state, progress, and duration
  const isExternal = mediaSource !== 'local';
  const isSpotify = mediaSource === 'spotify';
  const isWindows = mediaSource === 'windows';

  const activeTitle = isSpotify
    ? spotifyPlayback?.item?.title || 'Spotify'
    : isWindows
    ? windowsSessions[0]?.title || 'Windows Media Session'
    : currentTrack?.title || 'No Title';

  const activeArtist = isSpotify
    ? spotifyPlayback?.item?.artist || (spotifyPlayback?.device?.name ? `Connected to ${spotifyPlayback.device.name}` : 'Not playing')
    : isWindows
    ? windowsSessions[0]?.source || 'System Media Transport Controls'
    : currentTrack?.artist || 'Unknown Artist';

  const activeAlbum = isSpotify
    ? spotifyPlayback?.item?.album || 'Spotify Music'
    : isWindows
    ? 'Browser / Desktop Player'
    : currentTrack?.album || 'Local Music';

  const activeCover = isSpotify
    ? spotifyPlayback?.item?.cover
    : isWindows
    ? null
    : currentTrack?.cover;

  // Auto-resolve cover artwork when external streams or local files lack embedded art
  useEffect(() => {
    let isCancelled = false;
    if (activeCover) {
      setResolvedCover(activeCover);
      return;
    }

    if (activeTitle && !['Spotify', 'Windows Media Session', 'No Title'].includes(activeTitle)) {
      artworkService.fetchArtwork(activeTitle, activeArtist).then((url) => {
        if (!isCancelled && url) {
          setResolvedCover(url);
        }
      });
    } else {
      setResolvedCover(null);
    }

    return () => {
      isCancelled = true;
    };
  }, [activeCover, activeTitle, activeArtist]);

  const displayCover = activeCover || resolvedCover;
  const [extractedPalette, setExtractedPalette] = useState(null);

  // Extract dynamic color palette from active album cover
  useEffect(() => {
    let cancelled = false;
    if (displayCover) {
      extractPaletteFromImage(displayCover).then((palette) => {
        if (!cancelled && palette) {
          setExtractedPalette(palette);
        }
      });
    } else {
      setExtractedPalette(null);
    }
    return () => {
      cancelled = true;
    };
  }, [displayCover]);

  const currentTheme = (visualizerColor && COLOR_THEMES[visualizerColor]) || COLOR_THEMES.neon || {
    primary: '#00f5d4',
    secondary: '#7b2cbf',
    accent: '#f72585',
  };
  const auraColors = extractedPalette || {
    primary: currentTheme?.primary || '#00f5d4',
    secondary: currentTheme?.secondary || '#7b2cbf',
    accent: currentTheme?.accent || currentTheme?.secondary || '#f72585',
  };

  const activeIsPlaying = isSpotify
    ? Boolean(spotifyPlayback?.isPlaying)
    : isWindows
    ? windowsPlaying
    : isPlaying;

  const activeDuration = isSpotify
    ? spotifyPlayback?.duration || 180
    : duration || currentTrack?.duration || 180;

  const activeProgress = isSpotify
    ? spotifyPlayback?.progress || 0
    : progress || 0;

  const [isDraggingSeek, setIsDraggingSeek] = useState(false);
  const [dragSeekRatio, setDragSeekRatio] = useState(0);

  const calculateRatioFromEvent = (e) => {
    if (!progressRef.current) return 0;
    const rect = progressRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  };

  const handleSeekPointerDown = (e) => {
    if (activeDuration <= 0) return;
    setIsDraggingSeek(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    const ratio = calculateRatioFromEvent(e);
    setDragSeekRatio(ratio);
  };

  const handleSeekPointerMove = (e) => {
    if (!isDraggingSeek) return;
    const ratio = calculateRatioFromEvent(e);
    setDragSeekRatio(ratio);
  };

  const handleSeekPointerUp = (e) => {
    if (!isDraggingSeek) return;
    setIsDraggingSeek(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (_) {}
    const ratio = calculateRatioFromEvent(e);
    const targetSeconds = ratio * activeDuration;
    unifiedSeek(targetSeconds);
  };

  const displayProgress = isDraggingSeek ? (dragSeekRatio * activeDuration) : activeProgress;
  const displayPercent = activeDuration > 0
    ? Math.min(100, Math.max(0, (displayProgress / activeDuration) * 100))
    : 0;

  const isCurrentFav = currentTrack ? isFavorite(currentTrack.id) : false;

  return (
    <div className="relative w-full h-[480px] flex flex-col justify-between overflow-hidden select-none bg-[#090b10]/80 backdrop-blur-3xl text-white rounded-[24px] border border-white/[0.12] shadow-[0_25px_65px_rgba(0,0,0,0.85)]">
      {/* Dynamic Animated Glassmorphism Color Aura (Album & Visualizer reactive) */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none rounded-[24px]">
        {/* Deep frosted base */}
        <div className="absolute inset-0 bg-[#090b10]/75 backdrop-blur-3xl" />

        {/* Floating Aurora Orb 1: Primary Album/Visualizer Color */}
        <motion.div
          animate={{
            x: ['-10%', '15%', '-5%'],
            y: ['-15%', '10%', '-15%'],
            scale: activeIsPlaying ? [1, 1.25, 0.95, 1] : 1,
            opacity: activeIsPlaying ? [0.45, 0.65, 0.45] : 0.25,
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute -top-[15%] -left-[10%] w-[420px] h-[420px] rounded-full blur-[80px]"
          style={{ background: auraColors.primary }}
        />

        {/* Floating Aurora Orb 2: Secondary Accent Color */}
        <motion.div
          animate={{
            x: ['10%', '-15%', '10%'],
            y: ['15%', '-10%', '15%'],
            scale: activeIsPlaying ? [1.1, 0.9, 1.2, 1.1] : 1,
            opacity: activeIsPlaying ? [0.4, 0.6, 0.4] : 0.2,
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 1,
          }}
          className="absolute -bottom-[20%] -right-[10%] w-[450px] h-[450px] rounded-full blur-[90px]"
          style={{ background: auraColors.secondary }}
        />

        {/* Center Visualizer Ambient Mesh */}
        <motion.div
          animate={{
            scale: activeIsPlaying ? [0.95, 1.15, 0.95] : 1,
            opacity: activeIsPlaying ? [0.35, 0.55, 0.35] : 0.2,
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[320px] rounded-full blur-[100px]"
          style={{
            background: `radial-gradient(circle, ${auraColors.accent || auraColors.primary} 0%, transparent 70%)`,
          }}
        />

        {/* Specular frosted glass reflection overlay */}
        <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.04] via-transparent to-white/[0.08] mix-blend-overlay" />
        <div className="absolute inset-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]" />
      </div>

      {/* Top Header Row (Branding, Source Selector, Controls) */}
      <div className="flex items-center justify-between px-6 pt-3 pb-2 border-b border-white/[0.06] app-drag cursor-grab active:cursor-grabbing">
        {/* Left: Branding */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-white/10 text-white shadow-sm border border-white/10">
            <Disc3 size={13} className="animate-spin-slow" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-bold tracking-[0.2em] text-white uppercase font-sans">
              VIBE
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          </div>
        </div>

        {/* Center: Source Selector */}
        <div className="app-no-drag">
          <SourceSelector />
        </div>

        {/* Right: Window Controls */}
        <div className="flex items-center gap-1.5 app-no-drag">
          {/* Settings Modal Button */}
          <button
            type="button"
            onClick={toggleSettings}
            title="VIBE Settings"
            className={`p-1.5 rounded-lg transition-all ${
              isSettingsOpen
                ? 'text-white bg-white/20 shadow-sm border border-white/20'
                : 'text-white/40 hover:text-white hover:bg-white/10'
            }`}
          >
            <Settings size={13} className={isSettingsOpen ? 'rotate-45' : ''} />
          </button>

          {/* Pin Button */}
          <button
            type="button"
            onClick={togglePin}
            title={isPinned ? 'Unpin Player (Collapsible)' : 'Pin Player (Keep Expanded)'}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
              isPinned
                ? 'bg-white text-black font-semibold shadow-md'
                : 'text-white/50 hover:text-white hover:bg-white/10'
            }`}
          >
            <Pin size={12} className={isPinned ? 'rotate-45 fill-black stroke-black' : ''} />
            <span>{isPinned ? 'Pinned' : 'Pin'}</span>
          </button>

          {/* Collapse to Compact Arrow Button */}
          <button
            type="button"
            onClick={toggleExpanded}
            title="Collapse to Compact Player"
            className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center"
          >
            <ChevronDown size={14} className="hover:translate-y-0.5 transition-transform" />
          </button>

          {/* Minimize */}
          <button
            type="button"
            onClick={() => window.electronAPI?.minimize?.()}
            title="Minimize"
            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Minus size={13} />
          </button>

          {/* Close */}
          <button
            type="button"
            onClick={() => window.electronAPI?.close?.()}
            title="Close / Minimize to Tray"
            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-red-500/20 hover:text-red-300 transition-colors"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Notifications / Playback Error Banner */}
      {(playbackError || importNotification) && (
        <div className="px-6 py-1 z-20">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.08] border border-white/15 text-white text-[11px] shadow-lg animate-fade-in">
            {playbackError ? (
              <AlertCircle size={13} className="text-amber-400 flex-shrink-0" />
            ) : (
              <CheckCircle2 size={13} className="text-emerald-400 flex-shrink-0" />
            )}
            <span className="truncate">{playbackError || importNotification}</span>
          </div>
        </div>
      )}

      {/* Panoramic 3-Column Layout */}
      <div className="grid grid-cols-12 gap-5 px-6 py-3 flex-1 min-h-0 overflow-hidden">
        {/* ==================================================== */}
        {/* COLUMN 1: NOW PLAYING & ARTWORK CENTREPIECE (Cols 1-4) */}
        {/* ==================================================== */}
        <div className="col-span-4 flex flex-col justify-between p-3.5 rounded-2xl bg-[#0f1118]/60 border border-white/[0.09] backdrop-blur-2xl h-full overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:border-white/[0.15] transition-colors">
          {/* Large Square Artwork */}
          <div className="relative w-full aspect-square max-h-[175px] rounded-2xl overflow-hidden border border-white/10 bg-black/60 shadow-[0_12px_35px_rgba(0,0,0,0.6)] group mx-auto">
            {displayCover ? (
              <img
                src={displayCover}
                alt={activeTitle}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 select-none shadow-inner"
              />
            ) : isSpotify ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-white/[0.08] via-white/[0.02] to-black/90 overflow-hidden">
                <div className="absolute inset-2 rounded-full border border-white/[0.06] pointer-events-none" />
                <div className="absolute inset-5 rounded-full border border-white/[0.05] pointer-events-none" />
                <div className="absolute inset-8 rounded-full border border-white/[0.04] pointer-events-none" />
                <div className="relative z-10 flex flex-col items-center gap-1.5 p-3 text-center">
                  <div className="w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shadow-lg backdrop-blur-md">
                    <Radio size={22} className="text-white" />
                  </div>
                  <span className="text-[10px] font-mono tracking-wider text-white/50 uppercase mt-1">
                    Spotify Live
                  </span>
                </div>
              </div>
            ) : isWindows ? (
              <div className="w-full h-full flex items-center justify-center bg-white/[0.04]">
                <Monitor size={36} className="text-white/40" />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-white/[0.04]">
                <Music2 size={36} className="text-white/30" />
              </div>
            )}

            {/* Specular Glare */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.03] via-transparent to-white/[0.14] pointer-events-none" />

            {/* Floating Visualizer Badge */}
            {activeIsPlaying && (
              <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 flex items-center shadow-md">
                <RealtimeCanvasVisualizer compact showControls={false} className="h-3 w-8" />
              </div>
            )}
          </div>

          {/* Song Info & Favorite */}
          <div className="flex flex-col min-w-0 pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-bold text-white tracking-tight leading-snug truncate">
                {activeTitle}
              </span>
              {!isExternal && currentTrack && (
                <button
                  type="button"
                  onClick={() => toggleFavorite(currentTrack.id)}
                  title={isCurrentFav ? 'Remove from Favourites' : 'Add to Favourites'}
                  className="p-1 rounded text-white/40 hover:text-white transition-colors"
                >
                  <Heart
                    size={13}
                    className={isCurrentFav ? 'fill-white stroke-white' : ''}
                  />
                </button>
              )}
            </div>
            <span className="text-[11px] text-white/60 truncate mt-0.5">
              {activeArtist}
            </span>
            <span className="text-[9.5px] text-white/35 truncate font-mono mt-0.5">
              {activeAlbum}
            </span>
          </div>

          {/* Progress Bar & Timestamps */}
          <div className="flex flex-col gap-1 pt-1.5 app-no-drag">
            <div
              ref={progressRef}
              onPointerDown={handleSeekPointerDown}
              onPointerMove={handleSeekPointerMove}
              onPointerUp={handleSeekPointerUp}
              className="relative w-full h-2 bg-white/10 rounded-full cursor-pointer group/bar overflow-hidden touch-none"
            >
              <div
                className={`h-full bg-gradient-to-r from-[#00f5d4] via-[#7b2cbf] to-[#f72585] rounded-full relative shadow-[0_0_10px_rgba(0,245,212,0.4)] ${
                  isDraggingSeek ? '' : 'transition-[width] duration-150'
                }`}
                style={{ width: `${displayPercent}%` }}
              >
                <div
                  className={`absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_#00f5d4] transition-opacity ${
                    isDraggingSeek ? 'opacity-100 scale-110' : 'opacity-0 group-hover/bar:opacity-100'
                  }`}
                />
              </div>
            </div>
            <div className="flex justify-between text-[9px] font-mono text-white/40 select-none">
              <span>{formatTime(displayProgress)}</span>
              <span>-{formatTime(Math.max(0, activeDuration - displayProgress))}</span>
            </div>
          </div>

          {/* Transport Controls Row */}
          <div className="flex items-center justify-between pt-1 app-no-drag">
            {/* Shuffle */}
            <button
              type="button"
              onClick={unifiedToggleShuffle}
              title={isShuffle ? 'Shuffle: On' : 'Shuffle: Off'}
              className={`p-1.5 rounded-lg transition-all ${
                isShuffle
                  ? 'text-[#00f5d4] bg-[#00f5d4]/15 border border-[#00f5d4]/30 shadow-[0_0_10px_rgba(0,245,212,0.3)]'
                  : 'text-white/40 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Shuffle size={13} className={isShuffle ? 'stroke-[2.5]' : ''} />
            </button>

            {/* Previous */}
            <button
              type="button"
              onClick={unifiedPrevious}
              title="Previous Track"
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <SkipBack size={15} />
            </button>

            {/* Large Play/Pause */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={unifiedTogglePlay}
              title={activeIsPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-[0_4px_15px_rgba(255,255,255,0.25)] hover:scale-105 transition-transform"
            >
              {activeIsPlaying ? (
                <Pause size={15} className="fill-black stroke-black" />
              ) : (
                <Play size={15} className="fill-black stroke-black translate-x-[1px]" />
              )}
            </motion.button>

            {/* Next */}
            <button
              type="button"
              onClick={unifiedNext}
              title="Next Track"
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <SkipForward size={15} />
            </button>

            {/* Repeat */}
            <button
              type="button"
              onClick={unifiedToggleRepeat}
              title={`Repeat: ${playbackMode === 'one' ? 'Repeat One' : playbackMode === 'all' ? 'Repeat All' : 'Off'}`}
              className={`p-1.5 rounded-lg transition-all ${
                playbackMode !== 'none'
                  ? 'text-[#00f5d4] bg-[#00f5d4]/15 border border-[#00f5d4]/30 shadow-[0_0_10px_rgba(0,245,212,0.3)]'
                  : 'text-white/40 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              {playbackMode === 'one' ? (
                <Repeat1 size={13} className="stroke-[2.5]" />
              ) : (
                <Repeat size={13} className={playbackMode === 'all' ? 'stroke-[2.5]' : ''} />
              )}
            </button>
          </div>

          {/* Volume Row */}
          <div className="flex items-center gap-2 pt-1.5 border-t border-white/[0.05] app-no-drag">
            <button
              type="button"
              onClick={toggleMute}
              className="p-1 text-white/40 hover:text-white transition-colors"
            >
              {isMuted || volume === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />}
            </button>
            <div className="relative flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden flex items-center group/vol">
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={(e) => unifiedSetVolume(parseFloat(e.target.value))}
                onInput={(e) => unifiedSetVolume(parseFloat(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div
                className="h-full bg-gradient-to-r from-white/70 via-[#00f5d4]/80 to-[#00f5d4] rounded-full shadow-[0_0_6px_rgba(0,245,212,0.3)] pointer-events-none"
                style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
              />
            </div>
            <span className="text-[9px] font-mono text-white/40 w-7 text-right select-none">
              {Math.round((isMuted ? 0 : volume) * 100)}%
            </span>
          </div>
        </div>

        {/* ==================================================== */}
        {/* COLUMN 2: REAL-TIME AUDIO VISUALIZER (Cols 5-8)       */}
        {/* ==================================================== */}
        <div className="col-span-4 flex flex-col justify-between p-3.5 rounded-2xl bg-[#0f1118]/60 border border-white/[0.09] backdrop-blur-2xl h-full overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:border-white/[0.15] transition-colors">
          {/* Visualizer Header: 2-Tier Layout to guarantee zero overlap on any DPI */}
          <div className="flex flex-col gap-1.5 pb-2 border-b border-white/[0.05]">
            {/* Tier 1: Title & Mode Switcher */}
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-bold text-white/70 tracking-widest uppercase font-mono">
                Visualizer
              </span>
              {/* Mode Selector (Active Icon + Label, Inactive Icon Only) */}
              <div className="flex items-center gap-0.5 bg-white/[0.05] p-0.5 rounded-lg border border-white/[0.08]">
                {[
                  { id: 'bars', label: 'Bars', icon: BarChart2 },
                  { id: 'wave', label: 'Wave', icon: Activity },
                  { id: 'circle', label: 'Circle', icon: CircleDot },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setVisualizerMode(id)}
                    title={`${label} Mode`}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-medium capitalize transition-all ${
                      visualizerMode === id
                        ? 'bg-white/20 text-white shadow-sm font-semibold'
                        : 'text-white/40 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon size={11} />
                    {visualizerMode === id && <span>{label}</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Tier 2: Color Theme Palette Dots */}
            <div className="flex items-center justify-between text-[9px] text-white/40 pt-0.5">
              <span className="font-mono uppercase tracking-wider text-white/30 text-[8.5px]">
                Theme
              </span>
              <div className="flex items-center gap-1.5">
                {Object.values(COLOR_THEMES).map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setVisualizerColor(theme.id)}
                    title={`Theme: ${theme.name}`}
                    className={`w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer ${
                      visualizerColor === theme.id
                        ? 'ring-2 ring-white/90 scale-125 shadow-[0_0_8px_rgba(255,255,255,0.7)]'
                        : 'opacity-40 hover:opacity-100 hover:scale-110'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${theme.primary}, ${theme.accent || theme.secondary})`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* High-DPI Canvas Rendering Container */}
          <div className="flex-1 w-full my-2 flex items-center justify-center overflow-hidden rounded-xl bg-black/40 border border-white/[0.04]">
            <RealtimeCanvasVisualizer showControls={false} className="w-full h-full min-h-[220px]" />
          </div>

          {/* Visualizer Status & Sensitivity Bar */}
          <div className="flex items-center justify-between pt-1 border-t border-white/[0.05] text-[10px] text-white/40">
            <span className="font-mono">
              {isExternal ? `${mediaSource} Mode` : 'Web Audio API (44.1kHz)'}
            </span>
            <span className="font-mono">
              {activeIsPlaying ? 'Active FFT' : 'Paused'}
            </span>
          </div>
        </div>

        {/* ==================================================== */}
        {/* COLUMN 3: UP NEXT CAROUSEL & QUEUE (Cols 9-12)        */}
        {/* ==================================================== */}
        <div className="col-span-4 flex flex-col justify-between p-3.5 rounded-2xl bg-[#0f1118]/60 border border-white/[0.09] backdrop-blur-2xl h-full overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:border-white/[0.15] transition-colors">
          {/* Header Switcher: Queue vs Library vs External Integration */}
          <div className="flex items-center justify-between pb-1.5 border-b border-white/[0.05]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRightPanelTab('queue')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  rightPanelTab === 'queue'
                    ? 'bg-white/15 text-white shadow-sm border border-white/10'
                    : 'text-white/40 hover:text-white'
                }`}
              >
                {isSpotify
                  ? `Queue (${spotifyQueue.length || (spotifySessionHistory.length > 0 ? spotifySessionHistory.length : 1)})`
                  : `Queue (${queue.length})`}
              </button>
              <button
                type="button"
                onClick={() => setRightPanelTab('library')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  rightPanelTab === 'library'
                    ? 'bg-white/15 text-white shadow-sm border border-white/10'
                    : 'text-white/40 hover:text-white'
                }`}
              >
                Library ({library.length})
              </button>
              {isExternal && (
                <button
                  type="button"
                  onClick={() => setRightPanelTab('external')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                    rightPanelTab === 'external'
                      ? 'bg-white/15 text-white shadow-sm border border-white/10'
                      : 'text-white/40 hover:text-white'
                  }`}
                >
                  {isSpotify ? 'Spotify' : 'Windows'}
                </button>
              )}
            </div>

            {/* Sub-actions when Queue is active */}
            {rightPanelTab === 'queue' && (
              isSpotify ? (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#1ed760]/10 border border-[#1ed760]/25 text-[#1ed760] text-[9.5px] font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1ed760] shadow-[0_0_6px_rgba(30,215,96,0.8)]" />
                  <span>SPOTIFY</span>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  {/* View switcher: Cards vs List */}
                  <div className="flex items-center rounded-lg bg-white/[0.05] p-0.5 border border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setQueueViewMode('carousel')}
                      title="Cards View"
                      className={`p-1 rounded-md transition-colors ${
                        queueViewMode === 'carousel'
                          ? 'bg-white/20 text-white shadow-sm'
                          : 'text-white/40 hover:text-white'
                      }`}
                    >
                      <LayoutGrid size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setQueueViewMode('list')}
                      title="List View"
                      className={`p-1 rounded-md transition-colors ${
                        queueViewMode === 'list'
                          ? 'bg-white/20 text-white shadow-sm'
                          : 'text-white/40 hover:text-white'
                      }`}
                    >
                      <List size={11} />
                    </button>
                  </div>

                  {queue.length > 1 && (
                    <button
                      type="button"
                      onClick={shuffleQueue}
                      title="Shuffle Queue"
                      className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <Shuffle size={11} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={addNextMockTrack}
                    title="Add Sample Track"
                    className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Plus size={11} />
                  </button>

                  {queue.length > 0 && (
                    <button
                      type="button"
                      onClick={clearQueue}
                      title="Clear Queue"
                      className="p-1 rounded-lg text-white/40 hover:text-red-300 hover:bg-red-500/20 transition-colors"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              )
            )}
          </div>

          {/* Dynamic Content Panel */}
          <div className="flex-1 w-full overflow-y-auto custom-scrollbar pt-2 pr-0.5">
            {rightPanelTab === 'queue' ? (
              isSpotify ? (
                <SpotifyQueuePanel />
              ) : queueViewMode === 'carousel' ? (
                <div className="h-full flex flex-col justify-center">
                  <UpcomingAlbumCarousel showHeader={false} />
                </div>
              ) : (
                <QueuePanel showHeader={false} maxListHeight="max-h-[350px]" />
              )
            ) : rightPanelTab === 'library' ? (
              <LibraryPanel />
            ) : (
              <ExternalMediaView />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
