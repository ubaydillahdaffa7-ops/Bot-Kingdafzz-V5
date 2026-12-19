import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appDir = path.join(root, 'telegram-resbot');
const entry = path.join(appDir, 'index.js');

let child = null;

export async function startTelegramWorker() {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) return { enabled: false, reason: 'TELEGRAM_BOT_TOKEN belum diisi' };
  if (child && child.exitCode === null) return { enabled: true, alreadyRunning: true };

  global.statusConnected = global.statusConnected || {};
  global.statusConnected.telegram = false;

  child = spawn(process.execPath, [entry], {
    cwd: appDir,
    env: {
      ...process.env,
      BOT_TOKEN: token,
      BOT_MODE: process.env.TELEGRAM_BOT_MODE || 'polling',
      OWNER_NAME: process.env.BOT_NAME || 'DAFZZ',
      TELEGRAM_OWNER_IDS: process.env.TELEGRAM_OWNER_IDS || process.env.OWNER_IDS || '',
      APIKEY: process.env.TELEGRAM_APIKEY || process.env.APIKEY || '',
    },
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });

  const current = child;
  current.on('message', message => {
    if (message?.type === 'telegram:connected') {
      global.statusConnected.telegram = true;
      console.log(`[TELEGRAM] Resbot aktif sebagai @${message.username}`);
    }
  });
  current.on('error', error => {
    console.error('[TELEGRAM] Gagal menjalankan Resbot:', error.message);
  });
  current.on('exit', (code, signal) => {
    if (child === current) child = null;
    global.statusConnected.telegram = false;
    console.log(`[TELEGRAM] Resbot berhenti (code=${code}, signal=${signal || 'none'}).`);
  });

  console.log('[TELEGRAM] Memulai engine Resbot...');
  return { enabled: true, starting: true };
}

export function stopTelegramWorker() {
  if (child) {
    const current = child;
    child = null;
    current.kill('SIGTERM');
  }
  global.statusConnected = global.statusConnected || {};
  global.statusConnected.telegram = false;
}
