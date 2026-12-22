import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const services = [
  { name: 'BACKEND', dir: 'backend', color: '\x1b[36m' },
  { name: 'WEB', dir: 'web', color: '\x1b[32m' },
  { name: 'BLOG', dir: 'blog', color: '\x1b[35m' },
  { name: 'ADMIN', dir: 'admin', color: '\x1b[33m' },
];

const reset = '\x1b[0m';
const children = [];

for (const svc of services) {
  const child = spawn(npmCmd, ['run', 'dev'], {
    cwd: path.join(root, svc.dir),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWin,
  });
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.trim()) console.log(`${svc.color}[${svc.name}]${reset} ${line}`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.trim()) console.error(`${svc.color}[${svc.name}]${reset} ${line}`);
    }
  });
  children.push(child);
}

console.log('\n🚀 EFI BlueGreen Web3 Ecosystem launching:');
console.log('   • Backend API : http://localhost:4000');
console.log('   • Web App     : http://localhost:5173');
console.log('   • EFI Blog    : http://localhost:5174');
console.log('   • Admin Portal: http://localhost:5175\n');

const shutdown = () => {
  for (const c of children) {
    try { c.kill('SIGINT'); } catch {}
  }
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
