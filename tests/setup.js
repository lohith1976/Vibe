// Global test setup and browser mocks for Vitest
class MockAudioContext {
  constructor() {
    this.state = 'running';
    this.destination = {};
  }
  createAnalyser() {
    return {
      fftSize: 256,
      frequencyBinCount: 128,
      smoothingTimeConstant: 0.8,
      minDecibels: -90,
      maxDecibels: -10,
      connect: () => {},
      disconnect: () => {},
      getByteFrequencyData: (arr) => {
        if (arr) arr.fill(120);
      },
      getByteTimeDomainData: (arr) => {
        if (arr) arr.fill(128);
      },
    };
  }
  createMediaElementSource() {
    return {
      connect: () => {},
      disconnect: () => {},
    };
  }
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  close() {
    this.state = 'closed';
    return Promise.resolve();
  }
}

window.AudioContext = MockAudioContext;
window.webkitAudioContext = MockAudioContext;

// Mock HTMLAudioElement audio element behavior
window.HTMLMediaElement.prototype.play = function() {
  return Promise.resolve();
};
window.HTMLMediaElement.prototype.pause = function() {};
window.HTMLMediaElement.prototype.load = function() {};
window.HTMLMediaElement.prototype.setSinkId = function() {
  return Promise.resolve();
};

// Mock canvas getContext
HTMLCanvasElement.prototype.getContext = function() {
  return {
    clearRect: () => {},
    fillRect: () => {},
    beginPath: () => {},
    roundRect: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
    createLinearGradient: () => ({
      addColorStop: () => {},
    }),
    scale: () => {},
    setLineDash: () => {},
  };
};

// Mock electronAPI
window.electronAPI = {
  isElectron: true,
  setWindowSize: () => {},
  minimize: () => {},
  close: () => {},
  quit: () => {},
  setAlwaysOnTop: () => {},
  resetPosition: () => Promise.resolve(true),
  syncTrayState: () => {},
  onTrayAction: () => () => {},
  getLoginItemSettings: () => Promise.resolve({ openAtLogin: false }),
  setLoginItemSettings: () => Promise.resolve({ success: true, openAtLogin: false }),
  getShortcutsStatus: () => Promise.resolve({}),
  registerShortcuts: () => Promise.resolve({ success: true, status: {} }),
  onShortcutAction: () => () => {},
  importFiles: () => Promise.resolve({ tracks: [], error: null }),
  importFolder: () => Promise.resolve({ tracks: [], error: null }),
  loadData: () => Promise.resolve(null),
  saveData: () => Promise.resolve(true),
};
