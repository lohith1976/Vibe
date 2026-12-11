import React from 'react';
import { HardDrive, Radio, Monitor } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

export function SourceSelector() {
  const { mediaSource, setMediaSource, spotifyConnected, windowsSessions } =
    usePlayerStore();

  const sources = [
    {
      id: 'local',
      label: 'Local',
      icon: HardDrive,
    },
    {
      id: 'spotify',
      label: 'Spotify',
      icon: Radio,
      badge: spotifyConnected ? 'Active' : null,
    },
    {
      id: 'windows',
      label: 'Windows',
      icon: Monitor,
      badge: windowsSessions.length > 0 ? `${windowsSessions.length}` : null,
    },
  ];

  return (
    <div className="flex items-center gap-1 p-0.5 rounded-xl bg-black/40 backdrop-blur-md border border-white/[0.08] select-none app-no-drag">
      {sources.map(({ id, label, icon: Icon, badge }) => {
        const isActive = mediaSource === id;
        const activeStyles =
          id === 'spotify'
            ? 'bg-[#1ed760]/20 text-[#1ed760] border border-[#1ed760]/40 shadow-[0_0_12px_rgba(30,215,96,0.35)]'
            : id === 'local'
            ? 'bg-[#00f5d4]/20 text-[#00f5d4] border border-[#00f5d4]/40 shadow-[0_0_12px_rgba(0,245,212,0.35)]'
            : 'bg-[#38bdf8]/20 text-[#38bdf8] border border-[#38bdf8]/40 shadow-[0_0_12px_rgba(56,189,248,0.35)]';

        return (
          <button
            key={id}
            type="button"
            onClick={() => setMediaSource(id)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all ${
              isActive
                ? activeStyles
                : 'text-white/40 hover:text-white/80 hover:bg-white/5 border border-transparent'
            }`}
          >
            <Icon size={12} className={isActive ? 'animate-pulse' : ''} />
            <span>{label}</span>
            {badge && (
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  id === 'spotify'
                    ? 'bg-[#1ed760] shadow-[0_0_8px_#1ed760]'
                    : id === 'local'
                    ? 'bg-[#00f5d4] shadow-[0_0_8px_#00f5d4]'
                    : 'bg-[#38bdf8] shadow-[0_0_8px_#38bdf8]'
                }`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
