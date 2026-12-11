import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Disc3,
  FolderOpen,
  FilePlus,
  Sparkles,
  ArrowRight,
  Sliders,
  Keyboard,
  ShieldCheck,
  CheckCircle2,
  X,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

export function WelcomeModal() {
  const {
    hasCompletedOnboarding,
    completeOnboarding,
    importFolder,
    importFiles,
    isImporting,
    importNotification,
    library,
  } = usePlayerStore();

  const [hasImported, setHasImported] = useState(false);

  if (hasCompletedOnboarding) return null;

  const handleImportFolder = async () => {
    await importFolder();
    setHasImported(true);
  };

  const handleImportFiles = async () => {
    await importFiles();
    setHasImported(true);
  };

  return (
    <AnimatePresence>
      <div className="absolute inset-0 z-50 flex items-center justify-center p-3">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/75 backdrop-blur-md rounded-2xl"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 14 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full h-full max-h-[580px] flex flex-col bg-[#111216]/95 border border-white/10 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.9)] backdrop-blur-2xl overflow-hidden text-white"
        >
          {/* Top Brand Banner */}
          <div className="relative px-6 pt-6 pb-4 border-b border-white/10 bg-white/[0.02] flex items-center justify-between select-none">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shadow-inner">
                <Disc3 size={20} className="animate-spin-slow" />
              </div>
              <div>
                <h1 className="text-base font-semibold tracking-wide text-white">
                  Welcome to VIBE
                </h1>
                <p className="text-[11px] text-white/50">
                  Minimal monochrome desktop music player for Windows
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={completeOnboarding}
              title="Skip onboarding"
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Onboarding Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 custom-scrollbar text-xs">
            {/* Value Highlights */}
            <div className="grid grid-cols-1 gap-2.5">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0 text-white/80 mt-0.5">
                  <Sliders size={13} />
                </div>
                <div>
                  <h3 className="font-semibold text-white/90 text-[11px]">
                    Compact Widget & Smooth Expansion
                  </h3>
                  <p className="text-[10px] text-white/45 mt-0.5 leading-relaxed">
                    VIBE floats subtly on your desktop as a compact pill. Hover over it to smoothly expand into full artwork, queue, and visualizer controls.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0 text-white/80 mt-0.5">
                  <Keyboard size={13} />
                </div>
                <div>
                  <h3 className="font-semibold text-white/90 text-[11px]">
                    Windows Tray & Global Hotkeys
                  </h3>
                  <p className="text-[10px] text-white/45 mt-0.5 leading-relaxed">
                    Minimizes cleanly to the taskbar system tray. Use <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono text-[9px] text-white/80">Ctrl+Alt+Space</kbd> for play/pause and <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono text-[9px] text-white/80">Ctrl+Alt+V</kbd> to toggle the widget from anywhere.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Setup Action Section */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                    <Sparkles size={13} className="text-white/80" />
                    Load Your Local Music
                  </h2>
                  <p className="text-[10px] text-white/45 mt-0.5">
                    Select your existing music folder to automatically index your audio tracks.
                  </p>
                </div>

                {library.length > 0 && (
                  <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    <CheckCircle2 size={11} />
                    <span>{library.length} tracks indexed</span>
                  </span>
                )}
              </div>

              {/* Notification Banner */}
              {importNotification && (
                <div className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] text-white/90 flex items-center gap-2">
                  <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                  <span>{importNotification}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={isImporting}
                  onClick={handleImportFolder}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:bg-white/25 border border-white/15 text-white text-[11px] font-medium transition-all shadow-sm"
                >
                  <FolderOpen size={14} />
                  <span>{isImporting ? 'Scanning...' : 'Select Music Folder'}</span>
                </button>

                <button
                  type="button"
                  disabled={isImporting}
                  onClick={handleImportFiles}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:bg-white/[0.12] border border-white/10 text-white/80 hover:text-white text-[11px] font-medium transition-all"
                >
                  <FilePlus size={14} />
                  <span>Import Audio Files</span>
                </button>
              </div>
            </div>
          </div>

          {/* Footer Action */}
          <div className="px-6 py-3.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between select-none">
            <span className="text-[10px] text-white/40">
              You can import more music or change settings anytime.
            </span>

            <button
              type="button"
              onClick={completeOnboarding}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black font-semibold text-xs hover:bg-white/90 active:scale-[0.98] transition-all shadow-md"
            >
              <span>{library.length > 0 ? 'Start Listening' : 'Get Started'}</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
