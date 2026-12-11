# VIBE Desktop

A modern, always-on-top glassmorphic music player widget for Windows built with **Electron**, **React**, **Tailwind CSS**, and the **Web Audio API**.

VIBE blends a floating compact pill with a 3-column expanded player featuring real-time FFT audio visualization, dynamic album-art glassmorphism auras, local library management, Spotify integration, and native Windows media & hardware volume controls.

---

## Screenshots

### Expanded Player
![VIBE Desktop Expanded Player](docs/screenshots/expanded-player.png)

### Compact Floating Widget
![VIBE Desktop Compact Widget](docs/screenshots/compact-player.png)

---

## Key Features

- **Compact & Expanded Modes**: Click the chevron toggle button to switch smoothly between a compact floating pill (`340×88`) and a 3-column expanded studio view (`960×480`).
- **Always-on-Top & System Tray**: Pins above other windows (`screen-saver` level), remembers resting position across multi-monitor setups, and minimizes cleanly to the Windows system tray.
- **Real-Time Web Audio Visualizer**: 44.1kHz FFT frequency & waveform rendering with **Bars**, **Wave**, and **Circle** modes plus 6 customizable neon/gradient color palettes.
- **Dynamic Glassmorphism Aura**: Extracts dominant colors from active album artwork (with fallback to the active visualizer theme) to animate subtle floating aurora glows behind frosted glass panels.
- **Local Music Library & Queue**:
  - Import individual audio files or scan entire folders recursively (`.mp3`, `.wav`, `.flac`, `.m4a`, `.aac`, `.ogg`, `.opus`, `.webm`) with embedded ID3 cover art extraction via `music-metadata`.
  - Search, sort (`Title`, `Artist`, `Album`, `Date Added`, `Duration`), manage playlists, favorites, recently played, and drag/reorder the playback queue.
  - **Windows File Associations**: Open or double-click any supported audio file in Windows Explorer to launch VIBE Desktop and play the track immediately.
- **Spotify & Windows Media Integration**:
  - Supports **Spotify Free** via Windows Global System Media Transport Controls (SMTC) as well as **Spotify Web API** OAuth (PKCE) for queue and playback sync.
  - Controls other Windows media sessions and physical **Windows Master Volume** directly via CoreAudio.

---

## Tech Stack

- **Desktop Shell**: Electron (`main.cjs`, `preload.cjs`, custom `vibe-audio://` streaming protocol with CORS support)
- **Frontend**: React 19, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons
- **State & Audio**: Zustand, Web Audio API (`AnalyserNode`), `music-metadata`
- **Testing & Packaging**: Vitest, Testing Library, `electron-builder` (NSIS & Portable)

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**
- **Windows 10 / 11** (for Windows SMTC, CoreAudio volume bridge, and NSIS packaging)

### Installation & Development

```bash
# 1. Install dependencies
npm install

# 2. Run in development mode (Vite + Electron)
npm run app
```

### Testing & Linting

```bash
# Run unit and integration tests
npm test

# Run ESLint
npm run lint
```

### Building for Production

```bash
# Build frontend bundle only
npm run build

# Build Windows NSIS installer (outputs to dist-release/VIBE-Setup.exe)
npm run dist:installer

# Build Windows portable executable
npm run dist:portable
```

---

## Global Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Alt + Space` | Play / Pause |
| `Ctrl + Alt + Right` | Next Track |
| `Ctrl + Alt + Left` | Previous Track |
| `Ctrl + Alt + V` | Show / Hide VIBE Window |
