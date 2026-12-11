const { spawn } = require('child_process');
const electron = require('electron');
const path = require('path');

console.log('[Runner] Electron executable path:', electron);

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electron, [path.join(__dirname, '..')], {
  env,
  stdio: 'inherit',
  windowsHide: false,
});

child.on('error', (err) => {
  console.error('[Runner] Failed to spawn Electron:', err);
});

child.on('exit', (code, signal) => {
  console.log('[Runner] Electron exited with code:', code, 'signal:', signal);
  process.exit(code || 0);
});
