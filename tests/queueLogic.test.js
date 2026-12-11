import { describe, it, expect, beforeEach } from 'vitest';
import { usePlayerStore } from '../src/store/usePlayerStore';
import { INITIAL_TRACKS } from '../src/data/mockTracks';

describe('Player Store & Queue Logic Audit', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      currentTrack: INITIAL_TRACKS[0],
      queue: [...INITIAL_TRACKS.slice(1)],
      history: [],
      isPlaying: false,
      progress: 0,
      playbackMode: 'none',
    });
  });

  it('initializes with expected initial tracks', () => {
    const state = usePlayerStore.getState();
    expect(state.currentTrack).toBeDefined();
    expect(state.queue.length).toBeGreaterThan(0);
  });

  it('toggles playback state correctly', () => {
    const store = usePlayerStore.getState();
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    store.togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    store.togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(false);
  });

  it('advances to next track and moves previous track to history', () => {
    const initialTrack = usePlayerStore.getState().currentTrack;
    const nextInQueue = usePlayerStore.getState().queue[0];

    usePlayerStore.getState().nextTrack();

    const state = usePlayerStore.getState();
    expect(state.currentTrack.id).toBe(nextInQueue.id);
    expect(state.history.length).toBe(1);
    expect(state.history[0].id).toBe(initialTrack.id);
  });

  it('restarts track if progress > 3s on prevTrack, otherwise goes to history', () => {
    // Progress > 3 seconds: should reset progress to 0
    usePlayerStore.setState({ progress: 5 });
    usePlayerStore.getState().prevTrack();
    expect(usePlayerStore.getState().progress).toBe(0);

    // Progress <= 3 seconds with history: should go to history
    const prevMock = { id: 'test-prev', title: 'Prev Song', artist: 'Artist' };
    usePlayerStore.setState({ history: [prevMock], progress: 1 });
    usePlayerStore.getState().prevTrack();
    expect(usePlayerStore.getState().currentTrack.id).toBe('test-prev');
  });

  it('respects repeat one mode on track ended', () => {
    usePlayerStore.setState({ playbackMode: 'one', progress: 180 });
    const currentId = usePlayerStore.getState().currentTrack.id;

    usePlayerStore.getState().onTrackEnded();

    const state = usePlayerStore.getState();
    expect(state.currentTrack.id).toBe(currentId);
    expect(state.progress).toBe(0);
  });

  it('loops queue when repeat all mode is active', () => {
    const currentTrack = usePlayerStore.getState().currentTrack;
    const historyTrack = { id: 'hist-1', title: 'History Song' };

    usePlayerStore.setState({
      playbackMode: 'all',
      queue: [],
      history: [historyTrack],
    });

    usePlayerStore.getState().onTrackEnded();

    const state = usePlayerStore.getState();
    expect(state.currentTrack.id).toBe('hist-1');
  });

  it('adds tracks to queue with duplicate prevention', () => {
    const newTrack = { id: 'unique-1', title: 'Unique Song', artist: 'Artist' };
    usePlayerStore.getState().addToQueue(newTrack);

    expect(usePlayerStore.getState().queue.some((t) => t.id === 'unique-1')).toBe(true);

    const initialLen = usePlayerStore.getState().queue.length;
    // Attempt duplicate addition
    usePlayerStore.getState().addToQueue(newTrack);
    expect(usePlayerStore.getState().queue.length).toBe(initialLen);
  });

  it('reorders queue tracks correctly', () => {
    const trackA = { id: 'a', title: 'A' };
    const trackB = { id: 'b', title: 'B' };
    const trackC = { id: 'c', title: 'C' };

    usePlayerStore.setState({ queue: [trackA, trackB, trackC] });
    usePlayerStore.getState().reorderQueue(0, 2);

    const queue = usePlayerStore.getState().queue;
    expect(queue.map((t) => t.id)).toEqual(['b', 'c', 'a']);
  });

  it('removes tracks from queue', () => {
    const trackA = { id: 'item-to-remove', title: 'Remove Me' };
    usePlayerStore.setState({ queue: [trackA] });

    usePlayerStore.getState().removeFromQueue(trackA.id);
    expect(usePlayerStore.getState().queue.length).toBe(0);
  });
});
