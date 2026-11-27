const { spawn } = require('child_process');
const path = require('path');

const isWin = process.platform === 'win32';

console.log('\x1b[32m%s\x1b[0m', '🚀 Memulai FinTrack: Backend Laravel (:8000) & Frontend Vite (:5173)...');

const backend = spawn(isWin ? 'cmd.exe' : 'sh', [isWin ? '/c' : '-c', 'php artisan serve --port=8000'], {
  cwd: path.join(__dirname, 'backend'),
});

const frontend = spawn(isWin ? 'cmd.exe' : 'sh', [isWin ? '/c' : '-c', 'npm run dev'], {
  cwd: path.join(__dirname, 'frontend'),
});

const pipeOutput = (stream, prefix, colorCode) => {
  if (!stream) return;
  stream.on('data', (chunk) => {
    const lines = chunk.toString().split('\n');
    lines.forEach((line) => {
      const trimmed = line.replace(/\r$/, '');
      if (trimmed.trim().length > 0) {
        console.log(`\x1b[${colorCode}m[${prefix}]\x1b[0m ${trimmed}`);
      }
    });
  });
};

pipeOutput(backend.stdout, 'BACKEND', '35');  // Ungu / Magenta
pipeOutput(backend.stderr, 'BACKEND', '31');  // Merah
pipeOutput(frontend.stdout, 'FRONTEND', '36'); // Cyan / Biru Muda
pipeOutput(frontend.stderr, 'FRONTEND', '31'); // Merah

backend.on('close', (code) => {
  console.log(`\x1b[31m[BACKEND]\x1b[0m Server backend Laravel berhenti (kode ${code})`);
});

frontend.on('close', (code) => {
  console.log(`\x1b[31m[FRONTEND]\x1b[0m Server frontend Vite berhenti (kode ${code})`);
});

const killProcesses = () => {
  console.log('\n\x1b[33m%s\x1b[0m', '🛑 Menghentikan seluruh proses server...');
  if (isWin) {
    if (backend && backend.pid) spawn('taskkill', ['/pid', backend.pid, '/f', '/t'], { stdio: 'ignore' });
    if (frontend && frontend.pid) spawn('taskkill', ['/pid', frontend.pid, '/f', '/t'], { stdio: 'ignore' });
  } else {
    try { backend.kill(); } catch (e) {}
    try { frontend.kill(); } catch (e) {}
  }
  process.exit();
};

process.on('SIGINT', killProcesses);
process.on('SIGTERM', killProcesses);
