import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderPlus,
  FilePlus,
  Search,
  Play,
  CornerUpRight,
  Plus,
  Trash2,
  Music2,
  AlertCircle,
  FolderOpen,
  Heart,
  Disc3,
  User,
  ListMusic,
  Clock,
  ArrowUpDown,
  ChevronLeft,
  Edit2,
  Sparkles,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/formatTime';

function timeAgo(timestamp) {
  if (!timestamp) return '';
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay}d ago`;
}

export function LibraryPanel() {
  const {
    library,
    playlists,
    favorites,
    recentlyPlayed,
    libraryView,
    setLibraryView,
    selectedAlbum,
    setSelectedAlbum,
    selectedArtist,
    setSelectedArtist,
    selectedPlaylistId,
    setSelectedPlaylistId,
    searchQuery,
    setSearchQuery,
    sortBy,
    sortOrder,
    setSortBy,
    playTrack,
    playNext,
    addToQueue,
    removeFromLibrary,
    toggleFavorite,
    isFavorite,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    playPlaylist,
    importFiles,
    importFolder,
    isImporting,
    setIsInteractingWithQueue,
  } = usePlayerStore();

  const [showImportMenu, setShowImportMenu] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [playlistMenuTrackId, setPlaylistMenuTrackId] = useState(null);
  const [isCreatingPlaylist, setIsCreatingPlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [renamingPlaylistId, setRenamingPlaylistId] = useState(null);
  const [renamingText, setRenamingText] = useState('');

  // Map of all available tracks for quick lookup (library + mock initial tracks)
  const trackMap = useMemo(() => {
    const map = new Map();
    library.forEach((t) => map.set(t.id, t));
    return map;
  }, [library]);

  // Filtered & Sorted Tracks for 'All Songs' view
  const processedSongs = useMemo(() => {
    let list = [...library];

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist && t.artist.toLowerCase().includes(q)) ||
          (t.album && t.album.toLowerCase().includes(q))
      );
    }

    // Sort
    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'title') {
        comparison = (a.title || '').localeCompare(b.title || '');
      } else if (sortBy === 'artist') {
        comparison = (a.artist || '').localeCompare(b.artist || '');
      } else if (sortBy === 'album') {
        comparison = (a.album || '').localeCompare(b.album || '');
      } else if (sortBy === 'dateAdded') {
        comparison = (b.dateAdded || 0) - (a.dateAdded || 0);
      } else if (sortBy === 'duration') {
        comparison = (b.duration || 0) - (a.duration || 0);
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    return list;
  }, [library, searchQuery, sortBy, sortOrder]);

  // Grouped by Album
  const albums = useMemo(() => {
    const map = new Map();
    library.forEach((track) => {
      const albumName = track.album || 'Unknown Album';
      if (!map.has(albumName)) {
        map.set(albumName, {
          name: albumName,
          artist: track.artist || 'Unknown Artist',
          cover: track.cover,
          tracks: [],
        });
      }
      map.get(albumName).tracks.push(track);
    });
    return Array.from(map.values());
  }, [library]);

  // Grouped by Artist
  const artists = useMemo(() => {
    const map = new Map();
    library.forEach((track) => {
      const artistName = track.artist || 'Unknown Artist';
      if (!map.has(artistName)) {
        map.set(artistName, {
          name: artistName,
          cover: track.cover,
          tracks: [],
        });
      }
      map.get(artistName).tracks.push(track);
    });
    return Array.from(map.values());
  }, [library]);

  // Favorited tracks list
  const favoritedTracks = useMemo(() => {
    const favSet = new Set(favorites);
    return library.filter((t) => favSet.has(t.id));
  }, [library, favorites]);

  // Handle Create Playlist
  const handleCreatePlaylistSubmit = (e) => {
    e.preventDefault();
    if (newPlaylistName.trim()) {
      createPlaylist(newPlaylistName.trim());
      setNewPlaylistName('');
      setIsCreatingPlaylist(false);
    }
  };

  // Handle Rename Playlist
  const handleRenameSubmit = (e, playlistId) => {
    e.preventDefault();
    if (renamingText.trim()) {
      renamePlaylist(playlistId, renamingText.trim());
      setRenamingPlaylistId(null);
      setRenamingText('');
    }
  };

  const currentPlaylist = playlists.find((p) => p.id === selectedPlaylistId);
  const currentPlaylistTracks = useMemo(() => {
    if (!currentPlaylist) return [];
    return currentPlaylist.trackIds.map((id) => trackMap.get(id)).filter(Boolean);
  }, [currentPlaylist, trackMap]);

  return (
    <div
      onMouseEnter={() => setIsInteractingWithQueue(true)}
      onMouseLeave={() => {
        setIsInteractingWithQueue(false);
        setPlaylistMenuTrackId(null);
      }}
      className="flex flex-col gap-2 select-none app-no-drag w-full"
    >
      {/* Sub-view Navigation Pills */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-1 py-0.5">
        {[
          { id: 'all', label: 'All Songs', count: library.length },
          { id: 'albums', label: 'Albums', count: albums.length },
          { id: 'artists', label: 'Artists', count: artists.length },
          { id: 'playlists', label: 'Playlists', count: playlists.length },
          { id: 'favorites', label: 'Favourites', count: favoritedTracks.length },
          { id: 'recent', label: 'Recent', count: recentlyPlayed.length },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setLibraryView(tab.id)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all flex-shrink-0 ${
              libraryView === tab.id
                ? 'bg-white/20 text-white border border-white/20'
                : 'text-white/50 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <span>{tab.label}</span>
            <span className="text-[9px] text-white/40">({tab.count})</span>
          </button>
        ))}
      </div>

      {/* Search Bar & Import & Sort Header */}
      <div className="flex items-center gap-2 px-1">
        {/* Search Input */}
        <div className="relative flex-1 flex items-center">
          <Search
            size={12}
            className="absolute left-2.5 text-white/40 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search songs, artists, albums..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/[0.04] hover:bg-white/[0.07] focus:bg-white/[0.09] text-white text-[11px] placeholder-white/30 rounded-xl pl-7 pr-3 py-1.5 border border-white/[0.08] focus:border-white/20 outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 text-white/40 hover:text-white text-[10px]"
            >
              ×
            </button>
          )}
        </div>

        {/* Sort Menu Button (for All Songs) */}
        {libraryView === 'all' && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSortMenu(!showSortMenu)}
              title="Sort library"
              className="flex items-center gap-1 text-[11px] text-white/70 hover:text-white px-2 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] transition-colors"
            >
              <ArrowUpDown size={11} />
              <span className="capitalize">{sortBy}</span>
            </button>

            {showSortMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowSortMenu(false)}
                />
                <div className="absolute left-0 top-full mt-1.5 w-32 rounded-xl bg-[#13151c]/95 backdrop-blur-2xl border border-white/15 p-1.5 z-50 shadow-[0_16px_36px_rgba(0,0,0,0.85)] flex flex-col gap-1">
                  {['title', 'artist', 'album', 'dateAdded', 'duration'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSortBy(key);
                        setShowSortMenu(false);
                      }}
                      className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-[10.5px] font-medium capitalize transition-colors ${
                        sortBy === key
                          ? 'text-[#00f5d4] bg-white/15 font-semibold'
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <span>{key === 'dateAdded' ? 'Date Added' : key}</span>
                      {sortBy === key && (
                        <span className="text-[10px] text-[#00f5d4] font-bold">
                          {sortOrder === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Import dropdown menu */}
        <div className="relative">
          <button
            type="button"
            disabled={isImporting}
            onClick={() => setShowImportMenu(!showImportMenu)}
            title="Import Music"
            className="flex items-center gap-1.5 text-[11px] font-medium text-white/80 hover:text-white px-2.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] hover:border-white/20 transition-all shadow-sm"
          >
            <FolderPlus size={13} />
            <span>{isImporting ? 'Importing...' : 'Import'}</span>
          </button>

          {showImportMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowImportMenu(false)}
              />
              <div className="absolute right-0 top-full mt-1.5 w-36 rounded-xl bg-[#13151c]/95 backdrop-blur-2xl border border-white/15 p-1.5 z-50 shadow-[0_16px_36px_rgba(0,0,0,0.85)] flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportMenu(false);
                    importFiles();
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] text-white/80 hover:text-white hover:bg-white/10 transition-colors text-left"
                >
                  <FilePlus size={13} className="text-[#00f5d4]" />
                  <span>Audio Files...</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowImportMenu(false);
                    importFolder();
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] text-white/80 hover:text-white hover:bg-white/10 transition-colors text-left"
                >
                  <FolderOpen size={13} className="text-[#00f5d4]" />
                  <span>Music Folder...</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Content Area Based on Active Library View */}
      <div className="max-h-[195px] overflow-y-auto pr-1 flex flex-col gap-1.5 custom-scrollbar">
        {/* VIEW 1: ALL SONGS */}
        {libraryView === 'all' && (
          <AnimatePresence initial={false}>
            {processedSongs.length === 0 ? (
              <div className="py-6 px-3 text-center flex flex-col items-center justify-center gap-2 rounded-xl bg-white/[0.02] border border-dashed border-white/[0.08]">
                <Music2 size={18} className="text-white/30" />
                <span className="text-[12px] font-medium text-white/70">
                  {searchQuery ? 'No matching songs' : 'No local music imported'}
                </span>
                <span className="text-[10px] text-white/40 max-w-[260px] leading-relaxed">
                  {searchQuery
                    ? 'Check your search query or clear the filter.'
                    : 'Import your personal music folders or individual audio files to begin listening.'}
                </span>

                {!searchQuery && (
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={importFolder}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[11px] font-medium transition-all shadow-sm"
                    >
                      <FolderOpen size={12} />
                      <span>{isImporting ? 'Importing...' : 'Select Music Folder'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={importFiles}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/70 hover:text-white text-[11px] font-medium transition-all"
                    >
                      <FilePlus size={12} />
                      <span>Import Files</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              processedSongs.map((track) => (
                <TrackItemRow
                  key={track.id}
                  track={track}
                  isFav={isFavorite(track.id)}
                  onPlay={() => playTrack(track)}
                  onPlayNext={() => playNext(track)}
                  onAddToQueue={() => addToQueue(track)}
                  onToggleFav={() => toggleFavorite(track.id)}
                  onRemove={() => removeFromLibrary(track.id)}
                  playlists={playlists}
                  onAddToPlaylist={(plId) => addTrackToPlaylist(plId, track.id)}
                />
              ))
            )}
          </AnimatePresence>
        )}

        {/* VIEW 2: ALBUMS */}
        {libraryView === 'albums' && (
          <div>
            {selectedAlbum ? (
              // Album Detail View
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => setSelectedAlbum(null)}
                    className="flex items-center gap-1 text-[11px] text-white/60 hover:text-white"
                  >
                    <ChevronLeft size={13} />
                    <span>Back to Albums</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const albumTracks = library.filter(
                        (t) => (t.album || 'Unknown Album') === selectedAlbum
                      );
                      if (albumTracks.length > 0) {
                        usePlayerStore.setState({ queue: albumTracks.slice(1) });
                        playTrack(albumTracks[0]);
                      }
                    }}
                    className="flex items-center gap-1 text-[11px] text-white font-medium px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                  >
                    <Play size={10} className="fill-white" />
                    <span>Play Album</span>
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  {library
                    .filter((t) => (t.album || 'Unknown Album') === selectedAlbum)
                    .map((track) => (
                      <TrackItemRow
                        key={track.id}
                        track={track}
                        isFav={isFavorite(track.id)}
                        onPlay={() => playTrack(track)}
                        onPlayNext={() => playNext(track)}
                        onAddToQueue={() => addToQueue(track)}
                        onToggleFav={() => toggleFavorite(track.id)}
                        playlists={playlists}
                        onAddToPlaylist={(plId) => addTrackToPlaylist(plId, track.id)}
                      />
                    ))}
                </div>
              </div>
            ) : (
              // Albums List Grid
              <div className="grid grid-cols-2 gap-2">
                {albums.length === 0 ? (
                  <div className="col-span-2 py-6 text-center text-[11px] text-white/40">
                    No albums found. Import music to see your albums.
                  </div>
                ) : (
                  albums.map((album) => (
                    <div
                      key={album.name}
                      onClick={() => setSelectedAlbum(album.name)}
                      className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.05] hover:border-white/15 cursor-pointer transition-all flex flex-col gap-1.5 group"
                    >
                      <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-black/40 border border-white/10 flex items-center justify-center">
                        {album.cover ? (
                          <img
                            src={album.cover}
                            alt={album.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Disc3 size={24} className="text-white/30" />
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Play size={16} className="fill-white text-white" />
                        </div>
                      </div>
                      <div className="flex flex-col min-w-0 text-left">
                        <span className="text-[11px] font-semibold text-white/90 truncate">
                          {album.name}
                        </span>
                        <span className="text-[10px] text-white/50 truncate">
                          {album.tracks.length} track{album.tracks.length > 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: ARTISTS */}
        {libraryView === 'artists' && (
          <div>
            {selectedArtist ? (
              // Artist Detail View
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => setSelectedArtist(null)}
                    className="flex items-center gap-1 text-[11px] text-white/60 hover:text-white"
                  >
                    <ChevronLeft size={13} />
                    <span>Back to Artists</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const artistTracks = library.filter(
                        (t) => (t.artist || 'Unknown Artist') === selectedArtist
                      );
                      if (artistTracks.length > 0) {
                        usePlayerStore.setState({ queue: artistTracks.slice(1) });
                        playTrack(artistTracks[0]);
                      }
                    }}
                    className="flex items-center gap-1 text-[11px] text-white font-medium px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                  >
                    <Play size={10} className="fill-white" />
                    <span>Play Artist</span>
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  {library
                    .filter((t) => (t.artist || 'Unknown Artist') === selectedArtist)
                    .map((track) => (
                      <TrackItemRow
                        key={track.id}
                        track={track}
                        isFav={isFavorite(track.id)}
                        onPlay={() => playTrack(track)}
                        onPlayNext={() => playNext(track)}
                        onAddToQueue={() => addToQueue(track)}
                        onToggleFav={() => toggleFavorite(track.id)}
                        playlists={playlists}
                        onAddToPlaylist={(plId) => addTrackToPlaylist(plId, track.id)}
                      />
                    ))}
                </div>
              </div>
            ) : (
              // Artists List
              <div className="flex flex-col gap-1.5">
                {artists.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-white/40">
                    No artists found. Import music to view artists.
                  </div>
                ) : (
                  artists.map((artist) => (
                    <div
                      key={artist.name}
                      onClick={() => setSelectedArtist(artist.name)}
                      className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.04] hover:border-white/15 cursor-pointer transition-all flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/10 text-white/70">
                          <User size={13} />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[12px] font-medium text-white/90 truncate">
                            {artist.name}
                          </span>
                          <span className="text-[10px] text-white/45">
                            {artist.tracks.length} song{artist.tracks.length > 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                      <ChevronLeft size={13} className="rotate-180 text-white/40 group-hover:text-white" />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: PLAYLISTS */}
        {libraryView === 'playlists' && (
          <div>
            {selectedPlaylistId ? (
              // Playlist Detail View
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => setSelectedPlaylistId(null)}
                    className="flex items-center gap-1 text-[11px] text-white/60 hover:text-white"
                  >
                    <ChevronLeft size={13} />
                    <span>Back to Playlists</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {currentPlaylistTracks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => playPlaylist(selectedPlaylistId)}
                        className="flex items-center gap-1 text-[11px] text-white font-medium px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                      >
                        <Play size={10} className="fill-white" />
                        <span>Play All</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-baseline justify-between px-1">
                  <span className="text-[13px] font-semibold text-white">
                    {currentPlaylist?.name}
                  </span>
                  <span className="text-[10px] text-white/40 font-mono">
                    {currentPlaylistTracks.length} song{currentPlaylistTracks.length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {currentPlaylistTracks.length === 0 ? (
                    <div className="py-6 text-center text-[11px] text-white/40">
                      This playlist is empty. Add songs from All Songs or Albums!
                    </div>
                  ) : (
                    currentPlaylistTracks.map((track) => (
                      <TrackItemRow
                        key={track.id}
                        track={track}
                        isFav={isFavorite(track.id)}
                        onPlay={() => playTrack(track)}
                        onPlayNext={() => playNext(track)}
                        onAddToQueue={() => addToQueue(track)}
                        onToggleFav={() => toggleFavorite(track.id)}
                        onRemove={() => removeTrackFromPlaylist(selectedPlaylistId, track.id)}
                        removeTooltip="Remove from playlist"
                      />
                    ))
                  )}
                </div>
              </div>
            ) : (
              // Playlists Main List
              <div className="flex flex-col gap-2">
                {/* Create Playlist Button / Inline Form */}
                {isCreatingPlaylist ? (
                  <form
                    onSubmit={handleCreatePlaylistSubmit}
                    className="flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.05] border border-white/20"
                  >
                    <input
                      type="text"
                      autoFocus
                      placeholder="Playlist name..."
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      className="flex-1 bg-transparent text-[11px] text-white placeholder-white/40 px-2 py-1 outline-none"
                    />
                    <button
                      type="submit"
                      className="text-[11px] font-medium text-white px-2 py-0.5 rounded bg-white/15 hover:bg-white/25"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreatingPlaylist(false)}
                      className="text-[11px] text-white/40 hover:text-white px-1.5 py-0.5"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsCreatingPlaylist(true)}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-dashed border-white/15 text-[11px] text-white/80 hover:text-white transition-all"
                  >
                    <Plus size={13} />
                    <span>Create New Playlist</span>
                  </button>
                )}

                {/* Playlists List */}
                <div className="flex flex-col gap-1.5">
                  {playlists.length === 0 ? (
                    <div className="py-6 text-center text-[11px] text-white/40">
                      No playlists created yet. Click above to create one.
                    </div>
                  ) : (
                    playlists.map((pl) => (
                      <div
                        key={pl.id}
                        className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.04] hover:border-white/15 transition-all flex items-center justify-between group"
                      >
                        {renamingPlaylistId === pl.id ? (
                          <form
                            onSubmit={(e) => handleRenameSubmit(e, pl.id)}
                            className="flex items-center gap-1 flex-1"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={renamingText}
                              onChange={(e) => setRenamingText(e.target.value)}
                              className="flex-1 bg-white/10 text-[11px] text-white px-2 py-0.5 rounded outline-none"
                            />
                            <button
                              type="submit"
                              className="text-[10px] text-white px-1.5 py-0.5 rounded bg-white/20"
                            >
                              Save
                            </button>
                          </form>
                        ) : (
                          <div
                            onClick={() => setSelectedPlaylistId(pl.id)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center border border-white/10 text-white/70">
                              <ListMusic size={13} />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-[12px] font-medium text-white/90 truncate">
                                {pl.name}
                              </span>
                              <span className="text-[10px] text-white/45">
                                {pl.trackIds.length} song{pl.trackIds.length > 1 ? 's' : ''}
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1">
                          {pl.trackIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => playPlaylist(pl.id)}
                              title="Play Playlist"
                              className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10"
                            >
                              <Play size={12} className="fill-white" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingPlaylistId(pl.id);
                              setRenamingText(pl.name);
                            }}
                            title="Rename"
                            className="p-1 rounded text-white/35 hover:text-white hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Edit2 size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePlaylist(pl.id)}
                            title="Delete Playlist"
                            className="p-1 rounded text-white/35 hover:text-white hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 5: FAVOURITES */}
        {libraryView === 'favorites' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-mono text-white/40">
                {favoritedTracks.length} favourite{favoritedTracks.length > 1 ? 's' : ''}
              </span>
              {favoritedTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    usePlayerStore.setState({ queue: favoritedTracks.slice(1) });
                    playTrack(favoritedTracks[0]);
                  }}
                  className="flex items-center gap-1 text-[11px] text-white font-medium px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <Play size={10} className="fill-white" />
                  <span>Play All</span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              {favoritedTracks.length === 0 ? (
                <div className="py-6 text-center flex flex-col items-center gap-1 text-[11px] text-white/40">
                  <Heart size={16} className="text-white/20" />
                  <span>No favourites yet. Click the heart on any song to save it here.</span>
                </div>
              ) : (
                favoritedTracks.map((track) => (
                  <TrackItemRow
                    key={track.id}
                    track={track}
                    isFav={true}
                    onPlay={() => playTrack(track)}
                    onPlayNext={() => playNext(track)}
                    onAddToQueue={() => addToQueue(track)}
                    onToggleFav={() => toggleFavorite(track.id)}
                    playlists={playlists}
                    onAddToPlaylist={(plId) => addTrackToPlaylist(plId, track.id)}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* VIEW 6: RECENTLY PLAYED */}
        {libraryView === 'recent' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-mono text-white/40">
                {recentlyPlayed.length} recently played
              </span>
              {recentlyPlayed.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const recentList = recentlyPlayed.map((r) => r.track).filter(Boolean);
                    if (recentList.length > 0) {
                      usePlayerStore.setState({ queue: recentList.slice(1) });
                      playTrack(recentList[0]);
                    }
                  }}
                  className="flex items-center gap-1 text-[11px] text-white font-medium px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <Play size={10} className="fill-white" />
                  <span>Play All</span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              {recentlyPlayed.length === 0 ? (
                <div className="py-6 text-center text-[11px] text-white/40">
                  No recently played tracks yet. Start playing music to see your history.
                </div>
              ) : (
                recentlyPlayed.map(({ track, lastPlayedAt, playCount }) => {
                  if (!track) return null;
                  return (
                    <div
                      key={track.id}
                      onDoubleClick={() => playTrack(track)}
                      className="group relative flex items-center justify-between p-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.04] hover:border-white/[0.12] transition-all"
                    >
                      <div
                        onClick={() => playTrack(track)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer pr-1"
                      >
                        <div className="relative w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 bg-black/50 border border-white/10">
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
                            <Play size={10} className="fill-white text-white" />
                          </div>
                        </div>

                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-[12px] font-medium text-white/90 truncate leading-snug">
                            {track.title}
                          </span>
                          <span className="text-[10px] text-white/50 truncate leading-tight">
                            {track.artist}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="flex flex-col items-end text-[9px] font-mono text-white/35">
                          <span>{timeAgo(lastPlayedAt)}</span>
                          <span className="text-white/20">{playCount} plays</span>
                        </div>

                        <div className="hidden group-hover:flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => playNext(track)}
                            title="Play Next"
                            className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10"
                          >
                            <CornerUpRight size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => addToQueue(track)}
                            title="Add to Queue"
                            className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Reusable individual track item row
function TrackItemRow({
  track,
  isFav,
  onPlay,
  onPlayNext,
  onAddToQueue,
  onToggleFav,
  onRemove,
  playlists = [],
  onAddToPlaylist,
  removeTooltip = 'Remove from library',
}) {
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);

  return (
    <div
      onDoubleClick={onPlay}
      className="group relative flex items-center justify-between p-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.04] hover:border-white/[0.12] transition-all"
    >
      <div
        onClick={onPlay}
        title="Double-click to play"
        className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer pr-1"
      >
        <div className="relative w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 bg-black/50 border border-white/10">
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
            <Play size={10} className="fill-white text-white translate-x-[0.5px]" />
          </div>
        </div>

        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-medium text-white/90 truncate leading-snug">
              {track.title}
            </span>
            {track.isMissing && (
              <span
                title="File not found at original path"
                className="flex items-center gap-0.5 text-[9px] px-1 py-0.2 rounded bg-white/10 text-white/50"
              >
                <AlertCircle size={9} />
                <span>Missing</span>
              </span>
            )}
          </div>
          <span className="text-[10px] text-white/50 truncate leading-tight">
            {track.artist} {track.album ? `• ${track.album}` : ''}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0">
        {/* Favorite Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          title={isFav ? 'Remove from Favourites' : 'Add to Favourites'}
          className={`p-1 rounded transition-colors ${
            isFav
              ? 'text-white'
              : 'text-white/20 hover:text-white/60 opacity-0 group-hover:opacity-100'
          }`}
        >
          <Heart size={12} className={isFav ? 'fill-white stroke-white' : ''} />
        </button>

        <span className="text-[10px] font-mono text-white/35 group-hover:hidden pr-1">
          {track.duration > 0 ? formatTime(track.duration) : '--:--'}
        </span>

        {/* Hover Quick Actions */}
        <div className="hidden group-hover:flex items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlayNext();
            }}
            title="Play Next"
            className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <CornerUpRight size={12} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToQueue();
            }}
            title="Add to Queue"
            className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Plus size={13} />
          </button>

          {/* Add to Playlist button & dropdown */}
          {playlists.length > 0 && onAddToPlaylist && (
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPlaylistMenu(!showPlaylistMenu);
                }}
                title="Add to Playlist"
                className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ListMusic size={12} />
              </button>

              {showPlaylistMenu && (
                <div className="absolute right-0 top-full mt-1 w-32 rounded-xl glass-panel p-1 z-30 shadow-2xl flex flex-col gap-0.5">
                  <span className="text-[9px] text-white/40 uppercase font-mono px-1.5 py-0.5">
                    Add to Playlist
                  </span>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToPlaylist(pl.id);
                        setShowPlaylistMenu(false);
                      }}
                      className="text-left px-2 py-1 rounded text-[10px] text-white/70 hover:text-white hover:bg-white/10 truncate"
                    >
                      {pl.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {onRemove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              title={removeTooltip}
              className="p-1 rounded text-white/35 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Trash2 size={11} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
