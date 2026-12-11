import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Trash2,
  Play,
  GripVertical,
  CornerUpRight,
  Sparkles,
  Music2,
  Shuffle,
  Heart,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/formatTime';

export function QueuePanel({ showHeader = true, maxListHeight = 'max-h-[195px]' }) {
  const {
    queue,
    playTrack,
    playNext,
    removeFromQueue,
    reorderQueue,
    clearQueue,
    shuffleQueue,
    addNextMockTrack,
    toggleFavorite,
    isFavorite,
    setIsInteractingWithQueue,
    setActiveTab,
  } = usePlayerStore();

  const [draggedIdx, setDraggedIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  const handleDragStart = (e, index) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
    setDraggedIdx(index);
    setIsInteractingWithQueue(true);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIdx !== index) {
      setDragOverIdx(index);
    }
  };

  const handleDrop = (e, targetIdx) => {
    e.preventDefault();
    const sourceIdx = Number(e.dataTransfer.getData('text/plain'));
    if (!isNaN(sourceIdx) && sourceIdx !== targetIdx) {
      reorderQueue(sourceIdx, targetIdx);
    }
    setDraggedIdx(null);
    setDragOverIdx(null);
    setIsInteractingWithQueue(false);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
    setIsInteractingWithQueue(false);
  };

  return (
    <div
      onMouseEnter={() => setIsInteractingWithQueue(true)}
      onMouseLeave={() => {
        if (draggedIdx === null) {
          setIsInteractingWithQueue(false);
        }
      }}
      className="flex flex-col gap-2 select-none app-no-drag w-full"
    >
      {/* Header Actions for Queue */}
      {showHeader && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-mono text-white/40">
            {queue.length} track{queue.length === 1 ? '' : 's'} queued
          </span>

          <div className="flex items-center gap-1.5">
            {/* Shuffle Queue Button */}
            {queue.length > 1 && (
              <button
                type="button"
                onClick={shuffleQueue}
                title="Shuffle Queue"
                className="flex items-center gap-1 text-[11px] text-white/60 hover:text-white px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] hover:border-white/[0.12] transition-colors"
              >
                <Shuffle size={11} />
                <span>Shuffle</span>
              </button>
            )}

            {/* Add Sample Mock */}
            <button
              type="button"
              onClick={addNextMockTrack}
              title="Add sample track to queue"
              className="flex items-center gap-1 text-[11px] text-white/70 hover:text-white px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] hover:border-white/[0.12] transition-colors"
            >
              <Plus size={11} />
              <span>Add Mock</span>
            </button>

            {/* Clear Queue */}
            {queue.length > 0 && (
              <button
                type="button"
                onClick={clearQueue}
                title="Clear entire queue"
                className="flex items-center gap-1 text-[11px] text-white/40 hover:text-white/80 px-1.5 py-0.5 rounded-md hover:bg-white/5 transition-colors"
              >
                <Trash2 size={11} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Queue Items List */}
      <div className={`${maxListHeight} overflow-y-auto pr-1 flex flex-col gap-1.5 custom-scrollbar`}>
        <AnimatePresence initial={false}>
          {queue.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-6 px-3 text-center flex flex-col items-center justify-center gap-2 rounded-xl bg-white/[0.02] border border-dashed border-white/[0.08]"
            >
              <Sparkles size={16} className="text-white/30" />
              <div className="flex flex-col">
                <span className="text-[12px] font-medium text-white/70">
                  Your queue is empty
                </span>
                <span className="text-[10px] text-white/40 mt-0.5">
                  Queue songs from your music library or add sample tracks
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="flex items-center gap-1.5 text-[11px] text-white font-medium px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 transition-all shadow-sm"
                >
                  <Music2 size={12} />
                  <span>Browse Library</span>
                </button>

                <button
                  type="button"
                  onClick={addNextMockTrack}
                  className="flex items-center gap-1 text-[11px] text-white/70 hover:text-white px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all"
                >
                  <Plus size={12} />
                  <span>Add Sample</span>
                </button>
              </div>
            </motion.div>
          ) : (
            queue.map((track, index) => {
              const isBeingDragged = draggedIdx === index;
              const isOver = dragOverIdx === index;
              const isFav = isFavorite(track.id);

              return (
                <div
                  key={track.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  onDoubleClick={() => playTrack(track)}
                  title="Double-click to play"
                  className={`group relative flex items-center justify-between p-1.5 rounded-xl transition-all ${
                    isBeingDragged
                      ? 'opacity-30 scale-[0.98]'
                      : isOver
                      ? 'bg-white/[0.1] border-white/30 shadow-[0_0_12px_rgba(255,255,255,0.1)]'
                      : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/[0.05] hover:border-white/[0.12]'
                  } border`}
                >
                  {/* Left: Drag Handle & Track Info */}
                  <div className="flex items-center gap-2 min-w-0 flex-1 pr-1">
                    <div
                      title="Drag to reorder"
                      className="cursor-grab active:cursor-grabbing text-white/30 group-hover:text-white/60 p-0.5 hover:bg-white/5 rounded"
                    >
                      <GripVertical size={13} />
                    </div>

                    <div
                      onClick={() => playTrack(track)}
                      title="Click to play now"
                      className="relative w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 bg-black/50 border border-white/10 cursor-pointer"
                    >
                      {track.cover ? (
                        <img
                          src={track.cover}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-white/[0.04]">
                          <Music2 size={12} className="text-white/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play
                          size={10}
                          className="fill-white text-white translate-x-[0.5px]"
                        />
                      </div>
                    </div>

                    <div
                      onClick={() => playTrack(track)}
                      className="flex flex-col min-w-0 cursor-pointer flex-1"
                    >
                      <span className="text-[12px] font-medium text-white/90 truncate leading-snug">
                        {track.title}
                      </span>
                      <span className="text-[10px] text-white/50 truncate leading-tight">
                        {track.artist}
                      </span>
                    </div>
                  </div>

                  {/* Right: Favorite, Duration & Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {/* Favorite Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(track.id);
                      }}
                      title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
                      className={`p-1 rounded transition-colors ${
                        isFav
                          ? 'text-white'
                          : 'text-white/20 hover:text-white/60 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Heart
                        size={12}
                        className={isFav ? 'fill-white stroke-white' : ''}
                      />
                    </button>

                    <span className="text-[10px] font-mono text-white/35 group-hover:hidden pr-1">
                      {track.duration > 0 ? formatTime(track.duration) : '--:--'}
                    </span>

                    <div className="hidden group-hover:flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playNext(track);
                        }}
                        title="Play Next"
                        className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        <CornerUpRight size={11} />
                        <span>Play Next</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFromQueue(track.id);
                        }}
                        title="Remove from queue"
                        className="p-1 rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
