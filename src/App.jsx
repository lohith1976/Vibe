import React from 'react';
import { PlayerWidget } from './components/PlayerWidget';

export default function App() {
  const isElectron = Boolean(window.electronAPI?.isElectron);

  return (
    <div
      className={`w-full h-full flex items-center justify-center overflow-hidden ${
        isElectron
          ? 'p-0 m-0 bg-transparent'
          : 'min-h-screen bg-[#0d0e12] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#181920] via-[#0d0e12] to-[#08080a]'
      }`}
    >
      <PlayerWidget />
    </div>
  );
}
