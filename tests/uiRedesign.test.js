import { describe, it, expect, beforeEach, vi } from 'vitest';
import { usePlayerStore } from '../src/store/usePlayerStore';
import { DEFAULT_APPEARANCE, validateAppearance } from '../src/utils/settingsDefaults';

describe('VIBE Premium UI Redesign Tests', () => {
  it('has correct resting compact and panoramic expanded default dimensions', () => {
    expect(DEFAULT_APPEARANCE.compactWidth).toBe(340);
    expect(DEFAULT_APPEARANCE.compactHeight).toBe(88);
    expect(DEFAULT_APPEARANCE.expandedWidth).toBe(960);
    expect(DEFAULT_APPEARANCE.expandedHeight).toBe(480);
  });

  it('validates and clamps dimensions to safe bounds', () => {
    const clamped = validateAppearance({
      compactWidth: 100,
      compactHeight: 20,
      expandedWidth: 2000,
      expandedHeight: 1000,
    });
    expect(clamped.compactWidth).toBe(280);
    expect(clamped.compactHeight).toBe(70);
    expect(clamped.expandedWidth).toBe(1200);
    expect(clamped.expandedHeight).toBe(600);
  });

  it('manages queue reordering and upcoming carousel items safely', () => {
    const store = usePlayerStore.getState();
    const initialQueueLength = store.queue.length;

    // Test add mock track
    store.addNextMockTrack();
    expect(usePlayerStore.getState().queue.length).toBe(initialQueueLength + 1);

    // Test reorder
    if (usePlayerStore.getState().queue.length >= 2) {
      const firstId = usePlayerStore.getState().queue[0].id;
      const secondId = usePlayerStore.getState().queue[1].id;
      store.reorderQueue(0, 1);
      expect(usePlayerStore.getState().queue[1].id).toBe(firstId);
      expect(usePlayerStore.getState().queue[0].id).toBe(secondId);
    }
  });

  it('toggles pin state to keep player expanded', () => {
    const store = usePlayerStore.getState();
    const initialPin = store.isPinned;
    store.togglePin();
    expect(usePlayerStore.getState().isPinned).toBe(!initialPin);
    store.togglePin();
    expect(usePlayerStore.getState().isPinned).toBe(initialPin);
  });
});
