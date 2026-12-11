import { describe, it, expect, beforeEach } from 'vitest';
import { usePlayerStore } from '../src/store/usePlayerStore';

describe('Database and Playlist Operations Audit', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      library: [
        { id: 'track-1', title: 'Song One', artist: 'Artist A', album: 'Album X', duration: 200, dateAdded: 1000 },
        { id: 'track-2', title: 'Song Two', artist: 'Artist B', album: 'Album Y', duration: 180, dateAdded: 2000 },
      ],
      playlists: [],
      favorites: [],
      recentlyPlayed: [],
    });
  });

  it('creates, renames, and deletes playlists', () => {
    const store = usePlayerStore.getState();

    // Create playlist
    const pl = store.createPlaylist('Late Night Vibes');
    expect(pl).toBeDefined();
    expect(pl.name).toBe('Late Night Vibes');
    expect(usePlayerStore.getState().playlists.length).toBe(1);

    // Rename playlist
    store.renamePlaylist(pl.id, 'Midnight Chill');
    expect(usePlayerStore.getState().playlists[0].name).toBe('Midnight Chill');

    // Add track to playlist
    store.addTrackToPlaylist(pl.id, 'track-1');
    expect(usePlayerStore.getState().playlists[0].trackIds).toContain('track-1');

    // Remove track from playlist
    store.removeTrackFromPlaylist(pl.id, 'track-1');
    expect(usePlayerStore.getState().playlists[0].trackIds).not.toContain('track-1');

    // Delete playlist
    store.deletePlaylist(pl.id);
    expect(usePlayerStore.getState().playlists.length).toBe(0);
  });

  it('toggles track favorite status', () => {
    const store = usePlayerStore.getState();
    expect(store.isFavorite('track-1')).toBe(false);

    store.toggleFavorite('track-1');
    expect(usePlayerStore.getState().favorites).toContain('track-1');
    expect(usePlayerStore.getState().isFavorite('track-1')).toBe(true);

    store.toggleFavorite('track-1');
    expect(usePlayerStore.getState().favorites).not.toContain('track-1');
    expect(usePlayerStore.getState().isFavorite('track-1')).toBe(false);
  });

  it('records recently played history with counter increment on track play', () => {
    const store = usePlayerStore.getState();
    const track = { id: 'track-1', title: 'Song One', artist: 'Artist A' };

    store.playTrack(track);
    let recent = usePlayerStore.getState().recentlyPlayed;
    expect(recent.length).toBe(1);
    expect(recent[0].trackId).toBe('track-1');
    expect(recent[0].playCount).toBe(1);

    // Play again: counter should increment and move to top
    store.playTrack(track);
    recent = usePlayerStore.getState().recentlyPlayed;
    expect(recent.length).toBe(1);
    expect(recent[0].playCount).toBe(2);
  });

  it('removes track from library, favorites, and playlists', () => {
    const store = usePlayerStore.getState();
    const pl = store.createPlaylist('Playlist Test');
    store.addTrackToPlaylist(pl.id, 'track-1');
    store.toggleFavorite('track-1');

    expect(usePlayerStore.getState().favorites).toContain('track-1');
    expect(usePlayerStore.getState().playlists[0].trackIds).toContain('track-1');

    store.removeFromLibrary('track-1');

    expect(usePlayerStore.getState().library.some((t) => t.id === 'track-1')).toBe(false);
    expect(usePlayerStore.getState().favorites).not.toContain('track-1');
    expect(usePlayerStore.getState().playlists[0].trackIds).not.toContain('track-1');
  });
});
