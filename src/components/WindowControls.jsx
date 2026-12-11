import React from 'react';
import { Pin, Minus, X, Disc3, Settings } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

export function WindowControls({ isCompact = false }) {
  const { isPinned, togglePin, isSettingsOpen, toggleSettings } = usePlayerStore();

  const handleMinimize = (e) => {
    e.stopPropagation();
    if (window.electronAPI?.minimize) {
      window.electronAPI.minimize();
    }
  };

  const handleClose = (e) => {
    e.stopPropagation();
    if (window.electronAPI?.close) {
      window.electronAPI.close();
    }
  };

  const handleTogglePin = (e) => {
    e.stopPropagation();
    togglePin();
  };

  const handleToggleSettings = (e) => {
    e.stopPropagation();
    toggleSettings();
  };

  return (
    <div className="flex items-center justify-between w-full select-none">
      {/* Left branding & drag indicator */}
      <div className="flex items-center gap-2 app-drag cursor-grab active:cursor-grabbing">
        <div className="flex items-center justify-center w-5 h-5 rounded-full bg-white/10 text-white/90">
          <Disc3 size={12} className="animate-spin-slow" />
        </div>
        <span className="text-[11px] font-semibold tracking-[0.18em] text-white/80 uppercase">
          Vibe
        </span>
      </div>

      {/* Right control buttons */}
      <div className="flex items-center gap-1 app-no-drag">
        {/* Settings modal toggle */}
        <button
          type="button"
          onClick={handleToggleSettings}
          title="VIBE Settings"
          className={`p-1.5 rounded-md transition-colors ${
            isSettingsOpen
              ? 'text-white bg-white/20 shadow-[0_0_12px_rgba(255,255,255,0.25)]'
              : 'text-white/40 hover:text-white/80 hover:bg-white/5'
          }`}
        >
          <Settings size={13} className={isSettingsOpen ? 'rotate-45' : ''} />
        </button>

        {/* Pin toggle */}
        <button
          type="button"
          onClick={handleTogglePin}
          title={isPinned ? 'Unpin Widget (Collapsible)' : 'Pin Widget (Always Open)'}
          className={`p-1.5 rounded-md transition-colors ${
            isPinned
              ? 'text-white bg-white/20 shadow-[0_0_12px_rgba(255,255,255,0.25)]'
              : 'text-white/40 hover:text-white/80 hover:bg-white/5'
          }`}
        >
          <Pin size={13} className={isPinned ? 'rotate-45' : ''} />
        </button>

        {/* Minimize */}
        <button
          type="button"
          onClick={handleMinimize}
          title="Minimize"
          className="p-1.5 rounded-md text-white/40 hover:text-white/80 hover:bg-white/5 transition-colors"
        >
          <Minus size={13} />
        </button>

        {/* Close */}
        <button
          type="button"
          onClick={handleClose}
          title="Close (Minimizes to Tray)"
          className="p-1.5 rounded-md text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
