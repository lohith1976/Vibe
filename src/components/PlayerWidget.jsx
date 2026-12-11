import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePlayerStore } from '../store/usePlayerStore';
import { CompactPlayer } from './CompactPlayer';
import { ExpandedPlayer } from './ExpandedPlayer';
import { SettingsModal } from './SettingsModal';
import { WelcomeModal } from './WelcomeModal';

const COMPACT_WIDTH = 340;
const COMPACT_HEIGHT = 88;
const EXPANDED_WIDTH = 960;
const EXPANDED_HEIGHT = 480;

export function PlayerWidget() {
  const {
    isExpanded,
    toggleExpanded,
    setExpanded,
    isPinned,
    isHovered,
    setHovered,
    isInteractingWithQueue,
    isSettingsOpen,
    setSettingsOpen,
    hasCompletedOnboarding,
    tickProgress,
    isPlaying,
    initData,
    appearance,
    playerSettings,
    unifiedTogglePlay,
    unifiedNext,
    unifiedPrevious,
    adjustVolume,
    toggleMute,
  } = usePlayerStore();

  // Initialize unified database on application launch
  useEffect(() => {
    initData();
  }, [initData]);

  // Global Keyboard Accessibility
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger shortcuts if user is typing in an input or textarea
      const target = e.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        unifiedTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        unifiedNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        unifiedPrevious();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        adjustVolume(0.05);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        adjustVolume(-0.05);
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        toggleMute();
      } else if (e.code === 'Escape') {
        if (isSettingsOpen) {
          setSettingsOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    unifiedTogglePlay,
    unifiedNext,
    unifiedPrevious,
    adjustVolume,
    toggleMute,
    isSettingsOpen,
    setSettingsOpen,
  ]);

  // Fallback timer simulation for mock tracks without real audio elements
  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      interval = setInterval(() => {
        tickProgress(1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, tickProgress]);

  // Player expands on explicit toggle (arrow button click), settings open, or onboarding
  const activeExpanded = isExpanded || isSettingsOpen || !hasCompletedOnboarding;

  // Window resizing IPC synchronization: dynamic top-centre expansion and smooth resting return
  useEffect(() => {
    const compactW = appearance?.compactWidth || COMPACT_WIDTH;
    const compactH = appearance?.compactHeight || COMPACT_HEIGHT;
    const expandedW = appearance?.expandedWidth || EXPANDED_WIDTH;
    const expandedH = appearance?.expandedHeight || EXPANDED_HEIGHT;

    if (activeExpanded) {
      if (window.electronAPI?.expandToTopCenter) {
        window.electronAPI.expandToTopCenter({ width: expandedW, height: expandedH });
      } else if (window.electronAPI?.setWindowSize) {
        window.electronAPI.setWindowSize(expandedW, expandedH);
      }
    } else {
      if (window.electronAPI?.collapseToResting) {
        window.electronAPI.collapseToResting({ width: compactW, height: compactH });
      } else if (window.electronAPI?.setWindowSize) {
        window.electronAPI.setWindowSize(compactW, compactH);
      }
    }
  }, [
    activeExpanded,
    appearance?.compactWidth,
    appearance?.compactHeight,
    appearance?.expandedWidth,
    appearance?.expandedHeight,
  ]);

  const speedMultiplier =
    appearance?.animationSpeed === 'fast'
      ? 0.65
      : appearance?.animationSpeed === 'relaxed'
      ? 1.4
      : 1.0;

  return (
    <div
      className="relative flex flex-col items-center justify-center select-none w-full h-full"
    >
      <motion.div
        layout
        transition={{
          type: 'spring',
          stiffness: 440 / speedMultiplier,
          damping: 36 * Math.sqrt(speedMultiplier),
          mass: 0.8 * speedMultiplier,
        }}
        className={`relative overflow-hidden transition-all duration-300 ease-out ${
          activeExpanded ? 'glass-panel shadow-[0_25px_60px_rgba(0,0,0,0.85)] border border-white/10' : 'w-full h-full'
        }`}
        style={{
          width: activeExpanded
            ? `${appearance?.expandedWidth || EXPANDED_WIDTH}px`
            : `${appearance?.compactWidth || COMPACT_WIDTH}px`,
          height: activeExpanded
            ? `${appearance?.expandedHeight || EXPANDED_HEIGHT}px`
            : `${appearance?.compactHeight || COMPACT_HEIGHT}px`,
          borderRadius: activeExpanded
            ? `${appearance?.cornerRadius || 24}px`
            : '28px',
        }}
      >
        <AnimatePresence mode="wait">
          {!activeExpanded ? (
            <motion.div
              key="compact"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="w-full h-full flex items-center justify-center"
            >
              <CompactPlayer />
            </motion.div>
          ) : (
            <motion.div
              key="expanded"
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex flex-col"
            >
              <ExpandedPlayer />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Settings & Welcome Modal Overlays */}
        <SettingsModal />
        <WelcomeModal />
      </motion.div>
    </div>
  );
}
