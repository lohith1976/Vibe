const { spawn } = require('child_process');
const electron = require('electron');
const path = require('path');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

console.log('[Diagnosis] Starting VIBE Electron in production load mode for inspection...');

const child = spawn(electron, [path.join(__dirname, '..')], {
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: false,
});

let stdout = '';
let stderr = '';

child.stdout.on('data', (d) => {
  const str = d.toString();
  stdout += str;
  process.stdout.write(str);
});

child.stderr.on('data', (d) => {
  const str = d.toString();
  stderr += str;
  process.stderr.write(str);
});

child.on('error', (err) => {
  console.error('[Diagnosis] Spawn error:', err);
});

setTimeout(() => {
  console.log('\n[Diagnosis] Terminating test process after 6 seconds...');
  try {
    child.kill();
  } catch (e) {}
  console.log('[Diagnosis] Audit complete.');
  process.exit(0);
}, 6000);
