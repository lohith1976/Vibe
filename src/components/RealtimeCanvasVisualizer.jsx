import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart2,
  Activity,
  CircleDot,
  Sliders,
  Power,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { usePlayerStore } from '../store/usePlayerStore';

export const COLOR_THEMES = {
  neon: {
    id: 'neon',
    name: 'Electric Neon',
    primary: '#00f5d4', // cyan
    secondary: '#7b2cbf', // violet
    accent: '#f72585', // hot pink
    glow: 'rgba(0, 245, 212, 0.55)',
    glowSecondary: 'rgba(247, 37, 133, 0.4)',
    accentRgb: '0, 245, 212',
    peakColor: '#f72585',
    dot: 'bg-gradient-to-r from-[#00f5d4] to-[#f72585]',
  },
  cyber: {
    id: 'cyber',
    name: 'Cyberpunk',
    primary: '#00e5ff',
    secondary: '#ff007f',
    accent: '#ffe600',
    glow: 'rgba(255, 0, 127, 0.55)',
    glowSecondary: 'rgba(0, 229, 255, 0.4)',
    accentRgb: '255, 0, 127',
    peakColor: '#ffe600',
    dot: 'bg-gradient-to-r from-[#00e5ff] to-[#ff007f]',
  },
  emerald: {
    id: 'emerald',
    name: 'Spotify Emerald',
    primary: '#1ed760',
    secondary: '#10b981',
    accent: '#a3e635',
    glow: 'rgba(30, 215, 96, 0.55)',
    glowSecondary: 'rgba(163, 230, 53, 0.4)',
    accentRgb: '30, 215, 96',
    peakColor: '#a3e635',
    dot: 'bg-gradient-to-r from-[#1ed760] to-[#a3e635]',
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Glow',
    primary: '#ff5e62',
    secondary: '#ff9966',
    accent: '#ffd166',
    glow: 'rgba(255, 94, 98, 0.55)',
    glowSecondary: 'rgba(255, 209, 102, 0.4)',
    accentRgb: '255, 94, 98',
    peakColor: '#ffd166',
    dot: 'bg-gradient-to-r from-[#ff5e62] to-[#ffd166]',
  },
  aurora: {
    id: 'aurora',
    name: 'Northern Aurora',
    primary: '#38bdf8',
    secondary: '#a855f7',
    accent: '#34d399',
    glow: 'rgba(56, 189, 248, 0.55)',
    glowSecondary: 'rgba(168, 85, 247, 0.4)',
    accentRgb: '56, 189, 248',
    peakColor: '#34d399',
    dot: 'bg-gradient-to-r from-[#38bdf8] to-[#a855f7]',
  },
  monochrome: {
    id: 'monochrome',
    name: 'Pure Monochrome',
    primary: '#ffffff',
    secondary: 'rgba(255, 255, 255, 0.7)',
    accent: 'rgba(255, 255, 255, 0.95)',
    glow: 'rgba(255, 255, 255, 0.35)',
    glowSecondary: 'rgba(255, 255, 255, 0.2)',
    accentRgb: '255, 255, 255',
    peakColor: '#ffffff',
    dot: 'bg-white',
  },
};

export function RealtimeCanvasVisualizer({
  className = '',
  compact = false,
  showControls = true,
}) {
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const peaksRef = useRef([]);

  const {
    mediaSource,
    isPlaying,
    spotifyPlayback,
    windowsPlaying,
    visualizerEnabled,
    visualizerMode,
    visualizerColor = 'neon',
    visualizerSensitivity,
    visualizerBarCount = 32,
    visualizerSpeed = 0.82,
    visualizerSize,
    setVisualizerEnabled,
    setVisualizerMode,
    setVisualizerColor,
    setVisualizerSensitivity,
    setVisualizerSize,
  } = usePlayerStore();

  const isSpotify = mediaSource === 'spotify';
  const isWindows = mediaSource === 'windows';
  const activeIsPlaying = isSpotify
    ? Boolean(spotifyPlayback?.isPlaying)
    : isWindows
    ? Boolean(windowsPlaying)
    : Boolean(isPlaying);

  const [showSettings, setShowSettings] = useState(false);

  // Sync analyser smoothing whenever visualizerSpeed updates
  useEffect(() => {
    audioEngine.setSmoothing(visualizerSpeed);
  }, [visualizerSpeed]);

  // Fallback procedural animation state for mock tracks & external Spotify
  const mockPhaseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isMounted = true;

    // Handle high-DPI scaling
    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);

    // Main render loop
    const render = () => {
      if (!isMounted) return;

      // Performance Optimization: Throttle visualizer to 0% CPU when window is hidden/minimized
      if (document.hidden) {
        animFrameRef.current = null;
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      if (!visualizerEnabled) {
        animFrameRef.current = null;
        return;
      }

      // Current active color theme
      const currentThemeKey = usePlayerStore.getState().visualizerColor || 'neon';
      const theme = COLOR_THEMES[currentThemeKey] || COLOR_THEMES.neon;

      // Get real audio analysis data
      const { frequencyData, waveformData, isPlaying: isAudioActive, isRealAudio } =
        audioEngine.getAudioData();

      const sensitivity = visualizerSensitivity;
      const active = activeIsPlaying && (isAudioActive || !isRealAudio || isSpotify || isWindows);

      // Fallback synthetic frequency data if playing mock track or external Spotify without raw PCM
      let freqArray = frequencyData;
      let waveArray = waveformData;

      if (active && (!isRealAudio || !frequencyData || isSpotify || isWindows)) {
        mockPhaseRef.current += 0.05;
        const phase = mockPhaseRef.current;
        const fakeLen = 64;
        freqArray = new Uint8Array(fakeLen);
        waveArray = new Uint8Array(fakeLen);

        for (let i = 0; i < fakeLen; i++) {
          const norm = i / fakeLen;
          const bass = Math.sin(phase * 1.8 + i * 0.09) * 0.5 + 0.5;
          const beat = Math.pow(Math.sin(phase * 2.5), 6) * 0.55;
          const mid = Math.cos(phase * 2.6 + i * 0.22) * 0.5 + 0.5;
          const treble = Math.sin(phase * 3.8 + i * 0.35) * 0.5 + 0.5;
          const decay = Math.max(0.18, 1 - Math.pow(norm, 0.7));
          const val = Math.max(
            0,
            Math.min(255, (bass * 0.5 + beat * 0.35 + mid * 0.25 + treble * 0.15) * 255 * decay)
          );
          freqArray[i] = val;
          waveArray[i] = 128 + Math.sin(phase * 2.0 + (i / fakeLen) * Math.PI * 4) * (32 + beat * 25);
        }
      }

      // If paused or inactive, decay smoothly to baseline
      if (!active) {
        if (freqArray) {
          for (let i = 0; i < freqArray.length; i++) {
            freqArray[i] = Math.max(0, freqArray[i] * 0.88 - 2);
          }
        }
        if (waveArray) {
          for (let i = 0; i < waveArray.length; i++) {
            waveArray[i] = 128 + (waveArray[i] - 128) * 0.85;
          }
        }
      }

      // ====================================================
      // MODE A: SPECTRUM BARS (Vibrant Glowing Multi-tone)
      // ====================================================
      if (visualizerMode === 'bars') {
        const barCount = compact ? Math.min(24, visualizerBarCount) : visualizerBarCount;
        const gap = compact ? 2 : 3;
        const barWidth = Math.max(2, (width - (barCount - 1) * gap) / barCount);

        if (!peaksRef.current || peaksRef.current.length !== barCount) {
          peaksRef.current = new Array(barCount).fill(0);
        }

        // Draw ambient floor glow
        if (active) {
          ctx.save();
          const floorGlow = ctx.createRadialGradient(width / 2, height, 5, width / 2, height, width * 0.65);
          floorGlow.addColorStop(0, theme.glow);
          floorGlow.addColorStop(1, 'transparent');
          ctx.fillStyle = floorGlow;
          ctx.fillRect(0, height * 0.4, width, height * 0.6);
          ctx.restore();
        }

        for (let i = 0; i < barCount; i++) {
          let value = 0;
          if (freqArray && freqArray.length > 0) {
            const sampleIndex = Math.min(
              freqArray.length - 1,
              Math.floor(Math.pow(i / barCount, 1.35) * (freqArray.length * 0.78))
            );
            value = freqArray[sampleIndex] || 0;
          }

          const rawHeight = (value / 255) * height * 0.88 * sensitivity;
          const barHeight = Math.max(active ? 3 : 1.5, Math.min(height * 0.92, rawHeight));
          const x = i * (barWidth + gap);
          const y = height - barHeight;

          // Multi-color dynamic gradient per bar
          const grad = ctx.createLinearGradient(0, y, 0, height);
          grad.addColorStop(0, theme.accent);
          grad.addColorStop(0.4, theme.primary);
          grad.addColorStop(1, theme.secondary);

          ctx.save();
          if (active) {
            ctx.shadowColor = theme.glow;
            ctx.shadowBlur = 10;
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, [3, 3, 0, 0]);
          ctx.fill();
          ctx.restore();

          // Floor mirror reflection
          if (active && barHeight > 6) {
            ctx.save();
            ctx.globalAlpha = 0.18;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(x, height, barWidth, barHeight * 0.25, [0, 0, 2, 2]);
            ctx.fill();
            ctx.restore();
          }

          // Floating glowing peak cap
          if (barHeight >= peaksRef.current[i]) {
            peaksRef.current[i] = barHeight;
          } else {
            peaksRef.current[i] = Math.max(0, peaksRef.current[i] - 1.1);
          }

          if (peaksRef.current[i] > 3) {
            ctx.save();
            ctx.fillStyle = theme.peakColor;
            if (active) {
              ctx.shadowColor = theme.peakColor;
              ctx.shadowBlur = 6;
            }
            ctx.fillRect(x, Math.max(1, height - peaksRef.current[i] - 2), barWidth, 1.8);
            ctx.restore();
          }
        }
      }

      // ====================================================
      // MODE B: CONTINUOUS WAVEFORM (Fluid Glowing Ribbon)
      // ====================================================
      else if (visualizerMode === 'wave') {
        const sliceWidth = width / (waveArray ? waveArray.length : 64);

        ctx.save();
        ctx.beginPath();
        let prevX = 0;
        let prevY = height / 2;

        if (waveArray && waveArray.length > 0) {
          for (let i = 0; i < waveArray.length; i++) {
            const v = (waveArray[i] - 128) / 128;
            const y = height / 2 + v * (height * 0.42) * sensitivity;
            const x = i * sliceWidth;

            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              const midX = (prevX + x) / 2;
              const midY = (prevY + y) / 2;
              ctx.quadraticCurveTo(prevX, prevY, midX, midY);
            }

            prevX = x;
            prevY = y;
          }
          ctx.lineTo(width, prevY);
        } else {
          ctx.moveTo(0, height / 2);
          ctx.lineTo(width, height / 2);
        }

        // Background wider soft glowing wave
        ctx.strokeStyle = theme.glow;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        if (active) {
          ctx.shadowColor = theme.glow;
          ctx.shadowBlur = 16;
        }
        ctx.stroke();

        // Foreground sharp neon wave
        const waveGrad = ctx.createLinearGradient(0, 0, width, 0);
        waveGrad.addColorStop(0, theme.primary);
        waveGrad.addColorStop(0.5, theme.secondary);
        waveGrad.addColorStop(1, theme.accent);
        ctx.strokeStyle = waveGrad;
        ctx.lineWidth = 2.4;
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Radiant fill under wave
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        const waveFill = ctx.createLinearGradient(0, height / 2, 0, height);
        waveFill.addColorStop(0, theme.glow);
        waveFill.addColorStop(0.6, theme.glowSecondary);
        waveFill.addColorStop(1, 'transparent');
        ctx.fillStyle = waveFill;
        ctx.fill();
        ctx.restore();
      }

      // ====================================================
      // MODE C: CIRCULAR RADIAL EQUALIZER (Dynamic Energy Core)
      // ====================================================
      else if (visualizerMode === 'circle') {
        const centerX = width / 2;
        const centerY = height / 2;
        const baseRadius = Math.min(width, height) * 0.25;

        let bassEnergy = 0;
        if (freqArray && freqArray.length > 8) {
          for (let k = 0; k < 8; k++) bassEnergy += freqArray[k];
          bassEnergy = (bassEnergy / 8 / 255) * sensitivity;
        }

        const pulseRadius = baseRadius + bassEnergy * 8;

        ctx.save();
        // Inner glowing energy core
        ctx.beginPath();
        ctx.arc(centerX, centerY, Math.max(4, pulseRadius * 0.58), 0, Math.PI * 2);
        ctx.fillStyle = theme.glow;
        if (active) {
          ctx.shadowColor = theme.primary;
          ctx.shadowBlur = 20;
        }
        ctx.fill();
        ctx.strokeStyle = theme.primary;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Dashed orbital guide ring
        ctx.beginPath();
        ctx.setLineDash([3, 5]);
        ctx.arc(centerX, centerY, pulseRadius * 0.88, 0, Math.PI * 2);
        ctx.strokeStyle = theme.secondary;
        ctx.stroke();
        ctx.setLineDash([]);

        // Radial frequency rays
        const numRays = compact ? 36 : 52;
        const angleStep = (Math.PI * 2) / numRays;

        for (let j = 0; j < numRays; j++) {
          const angle = j * angleStep;
          const halfIndex = j < numRays / 2 ? j : numRays - j;
          const sampleIndex = Math.min(
            (freqArray ? freqArray.length : 64) - 1,
            Math.floor((halfIndex / (numRays / 2)) * 42)
          );
          const rawValue = freqArray ? freqArray[sampleIndex] || 0 : 0;
          const rayLen = Math.max(active ? 3 : 1, (rawValue / 255) * (height * 0.3) * sensitivity);

          const x1 = centerX + Math.cos(angle) * pulseRadius;
          const y1 = centerY + Math.sin(angle) * pulseRadius;
          const x2 = centerX + Math.cos(angle) * (pulseRadius + rayLen);
          const y2 = centerY + Math.sin(angle) * (pulseRadius + rayLen);

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = (j % 2 === 0) ? theme.primary : theme.accent;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          if (active && rawValue > 80) {
            ctx.shadowColor = theme.glow;
            ctx.shadowBlur = 8;
          } else {
            ctx.shadowBlur = 0;
          }
          ctx.stroke();

          // Particle cap dot at tip of ray
          if (active && rayLen > 8) {
            ctx.beginPath();
            ctx.arc(x2, y2, 1.4, 0, Math.PI * 2);
            ctx.fillStyle = theme.peakColor;
            ctx.fill();
          }
        }
        ctx.restore();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && isMounted && visualizerEnabled) {
        if (!animFrameRef.current) {
          animFrameRef.current = requestAnimationFrame(render);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      isMounted = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', updateCanvasSize);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [
    isPlaying,
    activeIsPlaying,
    isSpotify,
    isWindows,
    visualizerEnabled,
    visualizerMode,
    visualizerColor,
    visualizerSensitivity,
    visualizerBarCount,
    visualizerSize,
    compact,
  ]);

  const targetHeight = className.includes('h-')
    ? ''
    : visualizerSize === 'compact' || compact
    ? 'h-[46px]'
    : 'h-[74px]';

  return (
    <div
      className={`relative w-full ${targetHeight} rounded-2xl overflow-hidden glass-panel border border-white/[0.08] select-none flex flex-col items-center justify-center group ${className}`}
    >
      {/* Real-time HTML5 Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block pointer-events-none"
      />

      {/* Floating Mode / Controls Trigger Toolbar */}
      {showControls && (
        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10 app-no-drag">
          {/* Mode switch pills */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/60 backdrop-blur-md border border-white/10">
            <button
              type="button"
              onClick={() => setVisualizerMode('bars')}
              title="Spectrum Bars"
              className={`p-1 rounded-md transition-colors ${
                visualizerMode === 'bars'
                  ? 'bg-white/20 text-white'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              <BarChart2 size={11} />
            </button>
            <button
              type="button"
              onClick={() => setVisualizerMode('wave')}
              title="Continuous Waveform"
              className={`p-1 rounded-md transition-colors ${
                visualizerMode === 'wave'
                  ? 'bg-white/20 text-white'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              <Activity size={11} />
            </button>
            <button
              type="button"
              onClick={() => setVisualizerMode('circle')}
              title="Circular Radial"
              className={`p-1 rounded-md transition-colors ${
                visualizerMode === 'circle'
                  ? 'bg-white/20 text-white'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              <CircleDot size={11} />
            </button>
          </div>

          {/* Color theme quick cycle button */}
          <button
            type="button"
            onClick={() => {
              const keys = Object.keys(COLOR_THEMES);
              const nextIdx = (keys.indexOf(visualizerColor) + 1) % keys.length;
              setVisualizerColor(keys[nextIdx]);
            }}
            title={`Visualizer Palette: ${COLOR_THEMES[visualizerColor]?.name || 'Neon'}`}
            className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-[10px] text-white/70 hover:text-white transition-colors"
          >
            <span className={`w-2 h-2 rounded-full ${COLOR_THEMES[visualizerColor]?.dot || 'bg-[#00f5d4]'}`} />
          </button>

          {/* Settings popover button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              title="Visualizer Settings"
              className="p-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-white/50 hover:text-white transition-colors"
            >
              <Sliders size={11} />
            </button>

            {/* Quick Settings Popover */}
            {showSettings && (
              <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl glass-panel p-2.5 z-30 shadow-2xl flex flex-col gap-2.5">
                {/* Power Toggle */}
                <div className="flex items-center justify-between text-[11px] text-white/80">
                  <span>Visualizer</span>
                  <button
                    type="button"
                    onClick={() => setVisualizerEnabled(!visualizerEnabled)}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium transition-colors ${
                      visualizerEnabled
                        ? 'bg-white/20 text-white'
                        : 'bg-white/5 text-white/40'
                    }`}
                  >
                    <Power size={10} />
                    <span>{visualizerEnabled ? 'On' : 'Off'}</span>
                  </button>
                </div>

                {/* Color Scheme Selector */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-white/50 font-mono">Theme Palette</span>
                  <div className="grid grid-cols-3 gap-1">
                    {Object.values(COLOR_THEMES).map((thm) => (
                      <button
                        key={thm.id}
                        type="button"
                        onClick={() => setVisualizerColor(thm.id)}
                        className={`flex items-center gap-1 px-1.5 py-1 rounded-md text-[9px] font-medium transition-colors ${
                          visualizerColor === thm.id
                            ? 'bg-white/20 text-white border border-white/20'
                            : 'bg-white/5 text-white/50 hover:text-white'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${thm.dot}`} />
                        <span className="truncate">{thm.id}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sensitivity Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] text-white/50 font-mono">
                    <span>Sensitivity</span>
                    <span>{visualizerSensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={visualizerSensitivity}
                    onChange={(e) =>
                      setVisualizerSensitivity(parseFloat(e.target.value))
                    }
                    className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-[#00f5d4]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
