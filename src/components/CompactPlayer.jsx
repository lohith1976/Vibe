import React, { useState, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Pin, Radio, Monitor, ChevronUp, Music2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { usePlayerStore } from '../store/usePlayerStore';
import { artworkService } from '../services/artworkService';
import { Visualizer } from './Visualizer';
import { extractPaletteFromImage } from '../utils/colorExtractor';
import { COLOR_THEMES } from './RealtimeCanvasVisualizer';

export function CompactPlayer() {
  const {
    mediaSource,
    currentTrack,
    isPlaying,
    unifiedTogglePlay,
    unifiedNext,
    unifiedPrevious,
    isPinned,
    togglePin,
    toggleExpanded,
    progress,
    spotifyPlayback,
    windowsPlaying,
    windowsSessions,
    visualizerColor = 'neon',
  } = usePlayerStore();

  const [resolvedCover, setResolvedCover] = useState(null);
  const [extractedColors, setExtractedColors] = useState(null);

  const isSpotify = mediaSource === 'spotify';
  const isWindows = mediaSource === 'windows';

  const activeTitle = isSpotify
    ? spotifyPlayback?.item?.title || 'Spotify'
    : isWindows
    ? windowsSessions[0]?.title || 'Windows Media'
    : currentTrack?.title || 'No track selected';

  const activeArtist = isSpotify
    ? spotifyPlayback?.item?.artist || 'Spotify Player'
    : isWindows
    ? windowsSessions[0]?.source || 'System Media'
    : currentTrack?.artist || 'Unknown Artist';

  const activeCover = isSpotify
    ? spotifyPlayback?.item?.cover
    : isWindows
    ? windowsSessions[0]?.cover || null
    : currentTrack?.cover;

  // Auto-resolve high-resolution cover picture if missing
  useEffect(() => {
    let isCancelled = false;
    if (activeCover) {
      setResolvedCover(activeCover);
      return;
    }

    if (activeTitle && !['Spotify', 'Windows Media', 'No track selected'].includes(activeTitle)) {
      artworkService.fetchArtwork(activeTitle, activeArtist).then((resolvedUrl) => {
        if (!isCancelled && resolvedUrl) {
          setResolvedCover(resolvedUrl);
          if (isSpotify && spotifyPlayback) {
            usePlayerStore.setState({
              spotifyPlayback: {
                ...spotifyPlayback,
                item: { ...spotifyPlayback.item, cover: resolvedUrl },
              },
            });
          } else if (!isSpotify && !isWindows && currentTrack) {
            usePlayerStore.setState({
              currentTrack: { ...currentTrack, cover: resolvedUrl },
            });
          } else if (isWindows && windowsSessions.length > 0) {
            usePlayerStore.setState({
              windowsSessions: windowsSessions.map((ws, i) =>
                i === 0 ? { ...ws, cover: resolvedUrl } : ws
              ),
            });
          }
        }
      });
    } else {
      setResolvedCover(null);
    }

    return () => {
      isCancelled = true;
    };
  }, [activeCover, activeTitle, activeArtist, isSpotify, isWindows, spotifyPlayback, currentTrack, windowsSessions]);

  const displayCover = activeCover || resolvedCover;

  // Extract dynamic colors from album artwork
  useEffect(() => {
    let active = true;
    if (displayCover) {
      extractPaletteFromImage(displayCover).then((palette) => {
        if (active && palette) {
          setExtractedColors(palette);
        }
      });
    } else {
      setExtractedColors(null);
    }
    return () => {
      active = false;
    };
  }, [displayCover]);

  const activeThemeObj = (visualizerColor && COLOR_THEMES[visualizerColor]) || COLOR_THEMES.neon || {
    primary: '#00f5d4',
    secondary: '#7b2cbf',
    accent: '#f72585',
  };
  const auraColors = extractedColors || {
    primary: activeThemeObj?.primary || '#00f5d4',
    secondary: activeThemeObj?.secondary || '#7b2cbf',
    accent: activeThemeObj?.accent || '#f72585',
  };

  const activeIsPlaying = isSpotify
    ? Boolean(spotifyPlayback?.isPlaying)
    : isWindows
    ? windowsPlaying
    : isPlaying;

  const activeDuration = isSpotify
    ? spotifyPlayback?.duration || 180
    : currentTrack?.duration || 180;

  const activeProgress = isSpotify
    ? spotifyPlayback?.progress || 0
    : progress || 0;

  const progressPercent = activeDuration
    ? Math.min(100, Math.max(0, (activeProgress / activeDuration) * 100))
    : 0;

  return (
    <div
      className="relative w-full h-full rounded-[28px] bg-[#0c0d12]/80 backdrop-blur-3xl border border-white/[0.14] shadow-[0_16px_45px_rgba(0,0,0,0.75)] px-3.5 py-2.5 flex items-center justify-between select-none app-drag overflow-hidden"
    >
      {/* Dynamic Animated Glassmorphism Color Aura (Album & Visualizer reactive) */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none rounded-[28px]">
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
            duration: 9,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute -top-10 -left-10 w-44 h-44 rounded-full blur-2xl filter pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${auraColors.primary} 0%, transparent 70%)`,
          }}
        />

        {/* Floating Aurora Orb 2: Secondary / Accent Color */}
        <motion.div
          animate={{
            x: ['10%', '-10%', '10%'],
            y: ['15%', '-15%', '15%'],
            scale: activeIsPlaying ? [1.1, 0.9, 1.2, 1.1] : 1,
            opacity: activeIsPlaying ? [0.35, 0.55, 0.35] : 0.2,
          }}
          transition={{
            duration: 11,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute -bottom-10 -right-10 w-48 h-48 rounded-full blur-2xl filter pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${auraColors.secondary} 0%, transparent 70%)`,
          }}
        />
      </div>

      {/* Background ambient colorful glow from album cover art fallback */}
      {displayCover && (
        <div
          className="absolute -inset-1 rounded-[28px] overflow-hidden pointer-events-none opacity-20 filter blur-xl transition-all duration-700"
          style={{
            backgroundImage: `url(${displayCover})`,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
          }}
        />
      )}

      {/* Luminous bottom progress highlight bar */}
      <div className="absolute bottom-1 left-5 right-5 h-[2px] bg-white/[0.08] rounded-full overflow-hidden pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[#00f5d4] via-[#7b2cbf] to-[#f72585] transition-all duration-300 ease-linear rounded-full shadow-[0_0_6px_rgba(0,245,212,0.8)]"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Left: Square Album Artwork & Metadata */}
      <div className="flex items-center gap-3 min-w-0 pr-1 z-10">
        {/* Album Artwork thumbnail */}
        <div className="relative w-13 h-13 rounded-2xl overflow-hidden flex-shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.6)] border border-white/15 bg-black/70 group-hover:scale-[1.03] transition-transform duration-200">
          {displayCover ? (
            <img
              src={displayCover}
              alt={activeTitle}
              className="w-full h-full object-cover select-none"
            />
          ) : isSpotify ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1ed760]/20 to-black/80">
              <Radio size={20} className="text-[#1ed760] animate-pulse" />
            </div>
          ) : isWindows ? (
            <div className="w-full h-full flex items-center justify-center bg-white/[0.04]">
              <Monitor size={18} className="text-white/50" />
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-white/[0.04]">
              <Music2 size={18} className="text-white/40" />
            </div>
          )}

          {/* Specular gradient reflection */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.02] via-transparent to-white/[0.14] pointer-events-none" />

          {/* Mini active waveform badge */}
          {activeIsPlaying && (
            <div className="absolute bottom-1 right-1 px-1 py-0.5 rounded-md bg-black/80 backdrop-blur-md border border-white/15 flex items-center justify-center pointer-events-none shadow-md">
              <Visualizer isPlaying={activeIsPlaying} barCount={3} className="h-2 w-3" />
            </div>
          )}
        </div>

        {/* Text info */}
        <div className="flex flex-col min-w-0 justify-center">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-semibold text-white/95 truncate leading-tight tracking-tight max-w-[130px]">
              {activeTitle}
            </span>
            {mediaSource !== 'local' && (
              <span
                className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                  mediaSource === 'spotify'
                    ? 'bg-[#1ed760]/20 text-[#1ed760] border border-[#1ed760]/40 shadow-[0_0_8px_rgba(30,215,96,0.35)]'
                    : 'bg-[#38bdf8]/20 text-[#38bdf8] border border-[#38bdf8]/40 shadow-[0_0_8px_rgba(56,189,248,0.35)]'
                }`}
              >
                {mediaSource === 'spotify' ? 'SPOTIFY' : 'SYSTEM'}
              </span>
            )}
            {isPinned && (
              <span
                title="Pinned"
                className="w-1.5 h-1.5 rounded-full bg-white/90 shadow-[0_0_6px_rgba(255,255,255,1)] flex-shrink-0"
              />
            )}
          </div>
          <span className="text-[11px] text-white/60 truncate leading-normal mt-0.5 max-w-[130px]">
            {activeArtist}
          </span>
        </div>
      </div>

      {/* Right: Minimal Transport Controls & Expand Indicator */}
      <div className="flex items-center gap-1 app-no-drag flex-shrink-0 z-10">
        {/* Previous */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            unifiedPrevious();
          }}
          title="Previous Track"
          className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <SkipBack size={13} />
        </button>

        {/* Play / Pause with tactile spring */}
        <motion.button
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            unifiedTogglePlay();
          }}
          title={activeIsPlaying ? 'Pause' : 'Play'}
          className="w-8 h-8 rounded-full flex items-center justify-center bg-white text-black hover:bg-white/95 shadow-[0_0_15px_rgba(255,255,255,0.4)] hover:shadow-[0_0_20px_rgba(0,245,212,0.5)] transition-all"
        >
          {activeIsPlaying ? (
            <Pause size={13} className="fill-black stroke-black" />
          ) : (
            <Play size={13} className="fill-black stroke-black translate-x-[1px]" />
          )}
        </motion.button>

        {/* Next */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            unifiedNext();
          }}
          title="Next Track"
          className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <SkipForward size={13} />
        </button>

        {/* Expand Arrow Button: click to expand */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleExpanded();
          }}
          title="Expand Player"
          className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/15 bg-white/[0.04] border border-white/[0.08] hover:border-white/20 transition-all duration-200 group/expand ml-0.5 shadow-sm flex items-center justify-center cursor-pointer app-no-drag"
        >
          <ChevronUp
            size={13}
            className="group-hover/expand:-translate-y-0.5 transition-transform duration-200 text-white/70 group-hover/expand:text-white"
          />
        </button>
      </div>
    </div>
  );
}
