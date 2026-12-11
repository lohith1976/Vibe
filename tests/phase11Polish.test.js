import { describe, it, expect, beforeEach, vi } from 'vitest';
import { usePlayerStore } from '../src/store/usePlayerStore';

describe('Phase 11: Final Product Polish & Release 1.0 Tests', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('initializes with correct release version and onboarding state', () => {
    const state = usePlayerStore.getState();
    expect(state.appVersion).toBe('1.0.0');
    expect(typeof state.hasCompletedOnboarding).toBe('boolean');
  });

  it('completes and resets onboarding workflow correctly', () => {
    const store = usePlayerStore.getState();
    
    store.completeOnboarding();
    expect(usePlayerStore.getState().hasCompletedOnboarding).toBe(true);

    store.resetOnboarding();
    expect(usePlayerStore.getState().hasCompletedOnboarding).toBe(false);
  });

  it('handles update check lifecycle smoothly', async () => {
    const store = usePlayerStore.getState();
    
    const checkPromise = store.checkForUpdates();
    expect(usePlayerStore.getState().isCheckingForUpdates).toBe(true);
    expect(usePlayerStore.getState().updateStatus).toBe('checking');

    // Fast-forward simulated network timeout
    vi.advanceTimersByTime(1200);

    await checkPromise;
    expect(usePlayerStore.getState().isCheckingForUpdates).toBe(false);
    expect(usePlayerStore.getState().updateStatus).toBe('latest');
  });

  it('adjusts volume within 0.0 to 1.0 bounds and toggles mute', () => {
    const store = usePlayerStore.getState();
    
    // Set baseline
    usePlayerStore.setState({ volume: 0.5, isMuted: false });

    // Step up
    store.adjustVolume(0.1);
    expect(usePlayerStore.getState().volume).toBeCloseTo(0.6, 2);

    // Clamp top
    store.adjustVolume(1.0);
    expect(usePlayerStore.getState().volume).toBe(1.0);

    // Step down
    store.adjustVolume(-0.3);
    expect(usePlayerStore.getState().volume).toBeCloseTo(0.7, 2);

    // Clamp bottom
    store.adjustVolume(-2.0);
    expect(usePlayerStore.getState().volume).toBe(0.0);

    // Toggle mute
    store.toggleMute();
    expect(usePlayerStore.getState().isMuted).toBe(true);
    store.toggleMute();
    expect(usePlayerStore.getState().isMuted).toBe(false);
  });
});
