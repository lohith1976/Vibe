import { describe, it, expect, beforeEach } from 'vitest';
import { audioEngine } from '../src/audio/audioEngine';
import { usePlayerStore } from '../src/store/usePlayerStore';

describe('AudioEngine Operational Audit', () => {
  beforeEach(() => {
    audioEngine.setStore(usePlayerStore);
  });

  it('adjusts volume within valid [0, 1] range', () => {
    audioEngine.setVolume(0.5);
    expect(audioEngine.audio.volume).toBe(0.5);

    audioEngine.setVolume(1.8);
    expect(audioEngine.audio.volume).toBe(1.0);

    audioEngine.setVolume(-0.2);
    expect(audioEngine.audio.volume).toBe(0.0);
  });

  it('toggles audio mute status', () => {
    audioEngine.setMute(true);
    expect(audioEngine.audio.muted).toBe(true);

    audioEngine.setMute(false);
    expect(audioEngine.audio.muted).toBe(false);
  });

  it('initializes Web Audio context safely without errors', () => {
    audioEngine.initAudioContext();
    expect(audioEngine.isAudioContextReady).toBe(true);
    expect(audioEngine.analyser).toBeDefined();
  });

  it('updates smoothing time constant on analyser', () => {
    audioEngine.initAudioContext();
    audioEngine.setSmoothing(0.9);
    expect(audioEngine.analyser.smoothingTimeConstant).toBe(0.9);
  });

  it('returns valid audio data structures for visualizer', () => {
    audioEngine.initAudioContext();
    const data = audioEngine.getAudioData();
    expect(data).toHaveProperty('frequencyData');
    expect(data).toHaveProperty('waveformData');
    expect(data).toHaveProperty('isPlaying');
  });

  it('handles audio output device routing via setAudioOutput', async () => {
    const success = await audioEngine.setAudioOutput('default');
    expect(typeof success).toBe('boolean');
  });
});
