import React, { useState } from 'react';
import {
  Radio,
  Monitor,
  ExternalLink,
  Power,
  RefreshCw,
  AlertCircle,
  Laptop,
  CheckCircle2,
  Globe,
  Music,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

export function ExternalMediaView() {
  const {
    mediaSource,
    spotifyConnected,
    spotifyClientId,
    spotifyPlayback,
    spotifyError,
    spotifyConnectionState,
    spotifyNativeSession,
    connectSpotify,
    disconnectSpotify,
    pollSpotifyPlayback,
    windowsSessions,
    refreshWindowsSessions,
  } = usePlayerStore();

  const [inputClientId, setInputClientId] = useState(spotifyClientId || '');
  const [isConnecting, setIsConnecting] = useState(false);
  const [showWebAuth, setShowWebAuth] = useState(false);

  const handleSpotifyConnect = async (e) => {
    e.preventDefault();
    if (!inputClientId.trim()) return;
    setIsConnecting(true);
    await connectSpotify(inputClientId.trim());
    setIsConnecting(false);
  };

  if (mediaSource === 'spotify') {
    const isPlaying = Boolean(spotifyPlayback?.isPlaying);
    const hasActiveItem = Boolean(spotifyPlayback?.item?.title);
    const duration = spotifyPlayback?.duration || 180;
    const progress = spotifyPlayback?.progress || 0;
    const progressPercent = Math.min(100, Math.max(0, (progress / Math.max(1, duration)) * 100));

    return (
      <div className="flex flex-col gap-2.5 p-3 rounded-2xl glass-panel border border-white/10 select-none app-no-drag w-full text-left">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Radio size={14} className="text-white/80 shrink-0" />
            <span className="text-[12px] font-semibold text-white truncate">
              Spotify Integration
            </span>
            <span
              className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-medium border truncate ${
                spotifyConnectionState === 'Spotify playing'
                  ? 'bg-white/20 border-white/30 text-white'
                  : spotifyConnectionState === 'Spotify paused'
                  ? 'bg-white/10 border-white/20 text-white/80'
                  : spotifyConnectionState === 'Spotify detected'
                  ? 'bg-white/10 border-white/15 text-white/70'
                  : 'bg-white/5 border-white/10 text-white/40'
              }`}
            >
              {spotifyConnectionState || (spotifyConnected ? 'Spotify detected' : 'Media session unavailable')}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={pollSpotifyPlayback}
              title="Refresh Spotify session status"
              className="p-1 rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <RefreshCw size={11} />
            </button>
            {spotifyConnected && (
              <button
                type="button"
                onClick={disconnectSpotify}
                title="Disconnect Web API"
                className="p-1 rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Power size={11} />
              </button>
            )}
          </div>
        </div>

        {spotifyError && (
          <div className="flex items-center gap-1.5 p-2 rounded-xl bg-white/[0.08] border border-white/15 text-white text-[10px]">
            <AlertCircle size={12} className="flex-shrink-0 text-white/70" />
            <span className="truncate">{spotifyError}</span>
          </div>
        )}

        {/* Active Track Card (Free SMTC or Premium Web API) */}
        {hasActiveItem ? (
          <div className="flex flex-col gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              {spotifyPlayback.item.cover ? (
                <img
                  src={spotifyPlayback.item.cover}
                  alt={spotifyPlayback.item.title}
                  className="w-11 h-11 rounded-lg object-cover border border-white/10 shadow-sm shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
                  <Music size={18} className="text-white/60" />
                </div>
              )}

              <div className="flex flex-col min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[12px] font-semibold text-white truncate">
                    {spotifyPlayback.item.title}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded font-mono bg-white/10 text-white/60 shrink-0">
                    {isPlaying ? 'Playing' : 'Paused'}
                  </span>
                </div>
                <span className="text-[10px] text-white/50 truncate mt-0.5">
                  {spotifyPlayback.item.artist} {spotifyPlayback.item.album ? `• ${spotifyPlayback.item.album}` : ''}
                </span>
                <span className="text-[9px] text-white/35 font-mono mt-0.5">
                  Spotify Free Compatible • Windows Native SMTC
                </span>
              </div>
            </div>

            {/* Mini timeline bar */}
            {duration > 0 && (
              <div className="flex flex-col gap-1 pt-1">
                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white/60 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] font-mono text-white/40">
                  <span>
                    {Math.floor(progress / 60)}:{String(Math.floor(progress % 60)).padStart(2, '0')}
                  </span>
                  <span>
                    {Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-3 px-2 text-center text-[10px] text-white/40 flex flex-col items-center gap-1 rounded-xl bg-white/[0.02] border border-dashed border-white/[0.08]">
            <Music size={16} className="text-white/30" />
            <span className="text-white/70 font-medium">
              {spotifyConnectionState === 'Spotify detected' || spotifyConnectionState === 'No active media session'
                ? 'Spotify Desktop is Ready'
                : spotifyConnectionState}
            </span>
            <span className="text-[9px] text-white/40 leading-relaxed max-w-[280px]">
              {spotifyConnectionState === 'Spotify detected' || spotifyConnectionState === 'No active media session'
                ? 'Play any track in Spotify Desktop (Free or Premium) to control it directly from VIBE.'
                : 'Open Spotify Desktop on Windows to start listening.'}
            </span>
          </div>
        )}

        {/* Optional Spotify Web API Integration toggle for Premium users */}
        <div className="pt-1 border-t border-white/5">
          <button
            type="button"
            onClick={() => setShowWebAuth(!showWebAuth)}
            className="w-full flex items-center justify-between text-[10px] text-white/50 hover:text-white/80 py-1 transition-colors"
          >
            <span>Spotify Web API (Optional for Premium)</span>
            <span className="text-[9px] font-mono">{showWebAuth ? 'Hide ▲' : 'Configure ▼'}</span>
          </button>

          {showWebAuth && (
            <div className="pt-2 flex flex-col gap-2">
              {!spotifyConnected ? (
                <form onSubmit={handleSpotifyConnect} className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] text-white/40">
                      Spotify App Client ID
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Spotify Client ID..."
                      value={inputClientId}
                      onChange={(e) => setInputClientId(e.target.value)}
                      className="w-full bg-white/[0.04] text-white text-[11px] placeholder-white/30 rounded-xl px-2.5 py-1.5 border border-white/10 focus:border-white/25 outline-none font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isConnecting || !inputClientId.trim()}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-30 text-white text-[11px] font-medium transition-all shadow-sm"
                  >
                    <Radio size={12} />
                    <span>{isConnecting ? 'Connecting...' : 'Authorize Web API'}</span>
                  </button>

                  <div className="text-[9px] text-white/35 leading-relaxed pt-0.5">
                    Redirect URI:{' '}
                    <code className="text-white/60 font-mono">http://127.0.0.1:8888/callback</code>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-[10px]">
                  <span className="text-white/70">Connected with Spotify Web API</span>
                  <span className="text-[9px] text-emerald-400 font-mono">Active</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Windows & Browser Media Session View
  return (
    <div className="flex flex-col gap-2.5 p-3 rounded-2xl glass-panel border border-white/10 select-none app-no-drag w-full text-left">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Monitor size={14} className="text-white/80" />
          <span className="text-[12px] font-semibold text-white">
            Windows & Browser Media
          </span>
          <span className="text-[9px] px-1.5 py-0.2 rounded-full font-mono bg-white/10 text-white/60">
            GSMTC Bridge
          </span>
        </div>

        <button
          type="button"
          onClick={refreshWindowsSessions}
          title="Refresh running sessions"
          className="p-1 rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors"
        >
          <RefreshCw size={11} />
        </button>
      </div>

      <div className="text-[10px] text-white/50 leading-relaxed">
        Controls any active media playing in Google Chrome, Microsoft Edge, Firefox, Spotify, or VLC using Windows Media Transport Controls.
      </div>

      {/* Running Media Apps / Browser Sessions */}
      <div className="flex flex-col gap-1.5 pt-1">
        <span className="text-[9px] uppercase font-mono tracking-wider text-white/40">
          Detected Media Sessions ({windowsSessions.length})
        </span>

        {windowsSessions.length === 0 ? (
          <div className="py-4 text-center text-[10px] text-white/40 flex flex-col items-center gap-1 rounded-xl bg-white/[0.02] border border-dashed border-white/[0.08]">
            <Globe size={14} className="text-white/20" />
            <span>No running browser media players detected.</span>
            <span className="text-[9px] text-white/30">
              Open YouTube or a media player in your browser or desktop.
            </span>
          </div>
        ) : (
          windowsSessions.map((session, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/[0.06]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Globe size={12} className="text-white/40 flex-shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] font-medium text-white/90 truncate">
                    {session.source}
                  </span>
                  {session.title && (
                    <span className="text-[9px] text-white/45 truncate font-mono">
                      {session.title}
                    </span>
                  )}
                </div>
              </div>
              <span className="text-[9px] px-1 py-0.2 rounded bg-white/10 text-white/50">
                Ready
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
