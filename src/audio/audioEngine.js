/**
 * Core AudioEngine wrapping HTMLAudioElement and Web Audio API AnalyserNode.
 * Provides real-time frequency and waveform analysis.
 */
class AudioEngine {
  constructor() {
    this.audio = new Audio();
    this.audio.crossOrigin = 'anonymous';
    this.audio.preload = 'auto';
    this.store = null;
    this.isSeeking = false;
    this.hasActiveAudio = false;

    // Web Audio API properties
    this.audioCtx = null;
    this.analyser = null;
    this.sourceNode = null;
    this.frequencyData = null;
    this.waveformData = null;
    this.isAudioContextReady = false;

    this.setupListeners();
  }

  setStore(store) {
    this.store = store;
  }

  initAudioContext() {
    if (this.isAudioContextReady) {
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(console.warn);
      }
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        console.warn('[AudioEngine] Web Audio API is not supported in this environment.');
        return;
      }

      this.audioCtx = new AudioContextClass();

      // Configure AnalyserNode
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256; // 128 frequency bins
      this.analyser.smoothingTimeConstant = 0.82;
      this.analyser.minDecibels = -90;
      this.analyser.maxDecibels = -10;

      // Connect HTMLAudioElement -> SourceNode -> Analyser -> Destination
      this.sourceNode = this.audioCtx.createMediaElementSource(this.audio);
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);

      const bufferLength = this.analyser.frequencyBinCount;
      this.frequencyData = new Uint8Array(bufferLength);
      this.waveformData = new Uint8Array(bufferLength);

      this.isAudioContextReady = true;

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(console.warn);
      }
    } catch (err) {
      console.warn('[AudioEngine] Web Audio Analyser setup:', err.message);
    }
  }

  setupListeners() {
    this.audio.addEventListener('timeupdate', () => {
      if (this.isSeeking || !this.store) return;
      const { setProgress } = this.store.getState();
      if (setProgress && Number.isFinite(this.audio.currentTime)) {
        setProgress(this.audio.currentTime);
      }
    });

    this.audio.addEventListener('loadedmetadata', () => {
      if (!this.store) return;
      const { setDuration } = this.store.getState();
      if (setDuration && Number.isFinite(this.audio.duration)) {
        setDuration(this.audio.duration);
      }
    });

    this.audio.addEventListener('ended', () => {
      if (!this.store) return;
      const { onTrackEnded } = this.store.getState();
      if (onTrackEnded) {
        onTrackEnded();
      }
    });

    this.audio.addEventListener('error', (e) => {
      const err = this.audio.error;
      console.warn('[AudioEngine] Playback error encountered:', err ? err.message : e);
      if (this.store) {
        const { setPlaybackError, pause } = this.store.getState();
        if (setPlaybackError) {
          setPlaybackError('Unable to play audio file (format unsupported or file missing).');
        }
        if (pause) pause();
      }
    });

    this.audio.addEventListener('play', () => {
      if (this.store) {
        const { isPlaying } = this.store.getState();
        if (!isPlaying) {
          this.store.setState({ isPlaying: true });
        }
      }
      // Ensure AudioContext is active
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(console.warn);
      }
    });

    this.audio.addEventListener('pause', () => {
      if (this.store) {
        const { isPlaying } = this.store.getState();
        if (isPlaying && !this.isSeeking) {
          this.store.setState({ isPlaying: false });
        }
      }
    });
  }

  async playTrack(track) {
    if (!track) return;

    // Initialize Web Audio Context on user playback initiation
    this.initAudioContext();

    if (track.audioSrc) {
      this.hasActiveAudio = true;
      try {
        if (this.audio.src !== track.audioSrc) {
          this.audio.src = track.audioSrc;
          this.audio.load();
        }
        await this.audio.play();
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('[AudioEngine] Error playing track:', err);
          if (this.store) {
            const { setPlaybackError } = this.store.getState();
            if (setPlaybackError) {
              setPlaybackError(`Cannot play "${track.title}": file may be missing or moved.`);
            }
          }
        }
      }
    } else {
      // Mock track without real audio source
      this.hasActiveAudio = false;
      this.audio.pause();
      this.audio.removeAttribute('src');
    }
  }

  pause() {
    if (this.hasActiveAudio) {
      this.audio.pause();
    }
  }

  async resume() {
    this.initAudioContext();
    if (this.hasActiveAudio && this.audio.src) {
      try {
        await this.audio.play();
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('[AudioEngine] Resume error:', err);
        }
      }
    }
  }

  seek(seconds) {
    if (this.hasActiveAudio && Number.isFinite(seconds)) {
      this.isSeeking = true;
      this.audio.currentTime = seconds;
      setTimeout(() => {
        this.isSeeking = false;
      }, 50);
    }
  }

  setVolume(volume) {
    if (Number.isFinite(volume)) {
      this.audio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  setMute(isMuted) {
    this.audio.muted = Boolean(isMuted);
  }

  setSmoothing(smoothing) {
    if (this.analyser && Number.isFinite(smoothing)) {
      this.analyser.smoothingTimeConstant = Math.max(0, Math.min(0.99, smoothing));
    }
  }

  async setAudioOutput(deviceId) {
    if (typeof this.audio.setSinkId === 'function') {
      try {
        await this.audio.setSinkId(deviceId === 'default' ? '' : deviceId);
        return true;
      } catch (err) {
        console.warn('[AudioEngine] Error setting audio output device:', err);
        return false;
      }
    }
    return false;
  }

  async getAudioOutputs() {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        return devices
          .filter((d) => d.kind === 'audiooutput')
          .map((d) => ({
            deviceId: d.deviceId,
            label: d.label || `Audio Output (${d.deviceId.slice(0, 5)})`,
          }));
      } catch (err) {
        console.warn('[AudioEngine] Error enumerating audio devices:', err);
      }
    }
    return [];
  }

  // Real-time audio analysis data
  getAudioData() {
    const isPlaying = this.hasActiveAudio && !this.audio.paused;

    if (this.analyser && this.isAudioContextReady) {
      this.analyser.getByteFrequencyData(this.frequencyData);
      this.analyser.getByteTimeDomainData(this.waveformData);

      return {
        frequencyData: this.frequencyData,
        waveformData: this.waveformData,
        isPlaying,
        isRealAudio: this.hasActiveAudio,
      };
    }

    return {
      frequencyData: null,
      waveformData: null,
      isPlaying,
      isRealAudio: false,
    };
  }

  destroy() {
    this.audio.pause();
    this.audio.src = '';
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(console.warn);
    }
  }
}

export const audioEngine = new AudioEngine();
