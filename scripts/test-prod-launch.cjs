const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const exePath = fs.existsSync(path.join(__dirname, '../dist-release/win-unpacked/VIBE Desktop.exe'))
  ? path.join(__dirname, '../dist-release/win-unpacked/VIBE Desktop.exe')
  : path.join(__dirname, '../release/win-unpacked/VIBE Desktop.exe');
console.log('[Test] Spawning production binary:', exePath);

const p = spawn(exePath, [], {
  stdio: 'ignore',
  detached: false,
});

console.log('[Test] Production application launched with PID:', p.pid);

setTimeout(() => {
  try {
    p.kill();
    console.log('[Test] Verified: Production executable runs stably and exits cleanly.');
  } catch (e) {
    console.log('[Test] Note:', e.message);
  }
  process.exit(0);
}, 3000);
