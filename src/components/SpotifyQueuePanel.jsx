import React, { useState, useEffect } from 'react';
import {
  Radio,
  ExternalLink,
  RefreshCw,
  Music2,
  Play,
  SkipForward,
  SkipBack,
  Info,
  Clock,
  Sparkles,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { artworkService } from '../services/artworkService';
import { formatTime } from '../utils/formatTime';

export function SpotifyQueuePanel() {
  const {
    spotifyPlayback,
    spotifyQueue,
    spotifyQueueRestricted,
    spotifySessionHistory,
    fetchSpotifyQueue,
    pollSpotifyPlayback,
    unifiedNext,
    unifiedPrevious,
    unifiedTogglePlay,
  } = usePlayerStore();

  const [activeCover, setActiveCover] = useState(null);
  const currentTitle = spotifyPlayback?.item?.title;
  const currentArtist = spotifyPlayback?.item?.artist;
  const currentCover = spotifyPlayback?.item?.cover;
  const isPlaying = Boolean(spotifyPlayback?.isPlaying);

  useEffect(() => {
    let isCancelled = false;
    if (currentCover) {
      setActiveCover(currentCover);
      return;
    }
    if (currentTitle && currentTitle !== 'Spotify' && currentTitle !== 'No Title') {
      artworkService.fetchArtwork(currentTitle, currentArtist).then((url) => {
        if (!isCancelled && url) {
          setActiveCover(url);
        }
      });
    } else {
      setActiveCover(null);
    }
    return () => {
      isCancelled = true;
    };
  }, [currentTitle, currentArtist, currentCover]);

  const handleOpenSpotifyQueue = () => {
    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal('spotify:app:queue');
    }
  };

  const hasApiQueue = Array.isArray(spotifyQueue) && spotifyQueue.length > 0;

  return (
    <div className="flex flex-col gap-2.5 w-full select-none app-no-drag text-left">
      {/* Header Info */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#1ed760] shadow-[0_0_8px_rgba(30,215,96,0.8)]" />
          <span className="text-[11px] font-semibold text-white/90 tracking-wider uppercase font-mono">
            Spotify Up Next
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            fetchSpotifyQueue?.();
            pollSpotifyPlayback?.();
          }}
          title="Refresh Spotify Queue"
          className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <RefreshCw size={11} />
        </button>
      </div>

      {/* Currently Playing Card */}
      {currentTitle ? (
        <div className="relative p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center gap-3 overflow-hidden shadow-sm">
          {/* Cover */}
          <div className="relative w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-black/60 border border-white/10 shadow-inner">
            {activeCover ? (
              <img src={activeCover} alt={currentTitle} className="w-full h-full object-cover select-none" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#1ed760]/20 text-[#1ed760]">
                <Radio size={16} />
              </div>
            )}
          </div>

          {/* Title & Artist */}
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-[9px] font-mono tracking-wider text-[#1ed760] uppercase font-bold">
              Now Playing
            </span>
            <span className="text-[12px] font-bold text-white truncate leading-tight">
              {currentTitle}
            </span>
            <span className="text-[10px] text-white/60 truncate mt-0.5">
              {currentArtist}
            </span>
          </div>

          {/* Quick skip next */}
          <button
            type="button"
            onClick={unifiedNext}
            title="Next Track in Spotify"
            className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <SkipForward size={14} />
          </button>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-center text-white/40 text-[11px]">
          No track playing in Spotify
        </div>
      )}

      {/* Queue Content: Web API Queue or Free Session Queue */}
      {hasApiQueue ? (
        <div className="flex flex-col gap-1.5 max-h-[280px] overflow-y-auto custom-scrollbar pr-0.5">
          <span className="text-[10px] font-mono text-white/40 uppercase tracking-wider px-1">
            Upcoming Queue ({spotifyQueue.length})
          </span>
          {spotifyQueue.map((track, idx) => (
            <div
              key={track.id || idx}
              className="group flex items-center justify-between p-2 rounded-xl hover:bg-white/[0.06] border border-transparent hover:border-white/10 transition-all"
            >
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <span className="text-[10px] font-mono text-white/30 w-3 text-center">
                  {idx + 1}
                </span>
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-black/60 border border-white/10 flex-shrink-0">
                  {track.cover ? (
                    <img src={track.cover} alt={track.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-white/5 text-white/40">
                      <Music2 size={12} />
                    </div>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[11.5px] font-medium text-white truncate leading-tight">
                    {track.title}
                  </span>
                  <span className="text-[9.5px] text-white/50 truncate">
                    {track.artist}
                  </span>
                </div>
              </div>
              <span className="text-[9.5px] font-mono text-white/40 flex-shrink-0">
                {formatTime(track.duration || 180)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {/* Informative Free Notice Card */}
          <div className="p-2.5 rounded-xl bg-[#1ed760]/[0.07] border border-[#1ed760]/20 flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <Info size={13} className="text-[#1ed760] flex-shrink-0 mt-0.5" />
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-white">
                  Spotify Free Queue
                </span>
                <span className="text-[10px] text-white/60 leading-relaxed mt-0.5">
                  Spotify Free limits upcoming queue reading via API. To manage your upcoming queue, use the Spotify Desktop app.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenSpotifyQueue}
              className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg bg-[#1ed760]/20 hover:bg-[#1ed760]/30 text-[#1ed760] border border-[#1ed760]/40 text-[11px] font-medium transition-all shadow-sm"
            >
              <ExternalLink size={12} />
              <span>Open Spotify Desktop Queue</span>
            </button>
          </div>

          {/* Session History (Tracks played in this Spotify session) */}
          {spotifySessionHistory.length > 0 && (
            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-[10px] font-mono text-white/40 uppercase tracking-wider px-1">
                Session Tracks ({spotifySessionHistory.length})
              </span>
              <div className="flex flex-col gap-1 max-h-[175px] overflow-y-auto custom-scrollbar pr-0.5">
                {spotifySessionHistory.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="flex items-center justify-between p-1.5 rounded-lg hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <div className="w-7 h-7 rounded-md overflow-hidden bg-black/60 border border-white/10 flex-shrink-0">
                        {item.cover ? (
                          <img src={item.cover} alt={item.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-white/5 text-white/30">
                            <Music2 size={10} />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-medium text-white/90 truncate leading-tight">
                          {item.title}
                        </span>
                        <span className="text-[9px] text-white/45 truncate">
                          {item.artist}
                        </span>
                      </div>
                    </div>
                    {item.title === currentTitle ? (
                      <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-[#1ed760]/20 text-[#1ed760] font-bold border border-[#1ed760]/30">
                        PLAYING
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-white/30">
                        {idx === 0 ? 'Current' : 'Played'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SpotifyQueuePanel;
