import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, CornerUpRight, Trash2, Music2, Plus } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/formatTime';

export function UpcomingAlbumCarousel({ showHeader = true }) {
  const {
    queue,
    currentTrack,
    playTrack,
    playNext,
    removeFromQueue,
    reorderQueue,
    addNextMockTrack,
    setIsInteractingWithQueue,
  } = usePlayerStore();

  const scrollRef = useRef(null);

  // Filter queue to upcoming items (exclude currently playing track if at top)
  const upcomingTracks = queue.filter((t) => t.id !== currentTrack?.id);

  const handleDragStart = (e, index) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
    setIsInteractingWithQueue(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, targetIdx) => {
    e.preventDefault();
    const sourceIdx = Number(e.dataTransfer.getData('text/plain'));
    if (!isNaN(sourceIdx) && sourceIdx !== targetIdx) {
      const sourceTrack = upcomingTracks[sourceIdx];
      const targetTrack = upcomingTracks[targetIdx];
      if (sourceTrack && targetTrack) {
        const qSource = queue.findIndex((t) => t.id === sourceTrack.id);
        const qTarget = queue.findIndex((t) => t.id === targetTrack.id);
        if (qSource !== -1 && qTarget !== -1) {
          reorderQueue(qSource, qTarget);
        }
      }
    }
    setIsInteractingWithQueue(false);
  };

  return (
    <div
      onMouseEnter={() => setIsInteractingWithQueue(true)}
      onMouseLeave={() => setIsInteractingWithQueue(false)}
      className="flex flex-col gap-2 w-full select-none app-no-drag"
    >
      {showHeader && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider font-mono">
            Upcoming Albums & Queue ({upcomingTracks.length})
          </span>
          <button
            type="button"
            onClick={addNextMockTrack}
            title="Add a sample track to queue"
            className="flex items-center gap-1 text-[10px] text-white/50 hover:text-white px-2 py-0.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
          >
            <Plus size={11} />
            <span>Add Sample</span>
          </button>
        </div>
      )}

      {upcomingTracks.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-white/40 text-[11px] gap-1.5 min-h-[110px]">
          <Music2 size={20} className="text-white/20" />
          <span>No upcoming tracks in queue</span>
          <button
            type="button"
            onClick={addNextMockTrack}
            className="text-[10px] text-white/70 hover:text-white underline mt-0.5"
          >
            Add sample tracks
          </button>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex items-center gap-3 overflow-x-auto custom-scrollbar pb-2 pt-1 px-1 scroll-smooth"
        >
          {upcomingTracks.map((track, idx) => (
            <motion.div
              key={`${track.id}-${idx}`}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              draggable
              onDragStart={(e) => handleDragStart(e, idx)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, idx)}
              className="relative flex-shrink-0 w-[110px] flex flex-col group rounded-xl p-2 bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-white/15 transition-all cursor-grab active:cursor-grabbing shadow-sm"
            >
              {/* Artwork Box */}
              <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-black/50 border border-white/10 shadow-md">
                {track.cover ? (
                  <img
                    src={track.cover}
                    alt={track.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-white/[0.04]">
                    <Music2 size={22} className="text-white/30" />
                  </div>
                )}

                {/* Hover Action Overlay */}
                <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => playTrack(track)}
                    title="Play Now"
                    className="w-7 h-7 rounded-full bg-white text-black flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                  >
                    <Play size={11} className="fill-black stroke-black translate-x-[1px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => playNext(track)}
                    title="Play Next"
                    className="w-6 h-6 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30 transition-colors"
                  >
                    <CornerUpRight size={10} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromQueue(track.id)}
                    title="Remove from Queue"
                    className="w-6 h-6 rounded-full bg-white/20 text-white/80 flex items-center justify-center hover:bg-red-500/30 hover:text-red-200 transition-colors"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>

              {/* Text Info */}
              <div className="flex flex-col mt-1.5 min-w-0">
                <span className="text-[11px] font-semibold text-white/90 truncate leading-snug">
                  {track.title}
                </span>
                <span className="text-[9.5px] text-white/50 truncate">
                  {track.artist}
                </span>
                <span className="text-[8.5px] font-mono text-white/35 mt-0.5">
                  {formatTime(track.duration || 180)}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
