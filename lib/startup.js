/**
 * Startup bot DAFZZ.
 *
 * Koneksi WhatsApp tidak lagi dikunci oleh pemeriksaan APIKEY Autoresbot.
 * APIKEY hanya opsional untuk plugin lama yang memang masih memanggil layanan
 * eksternal; dashboard dan koneksi WhatsApp tidak memerlukannya.
 */
import os from 'os';
import chalk from 'chalk';
import figlet from 'figlet';

import config from '../config.js';
import { success } from '../lib/utils.js';
import { connectToWhatsApp } from '../lib/connection.js';

const TERMINAL_WIDTH = process.stdout.columns || 45;

const getServerSpecs = async () => ({
  hostname: os.hostname(),
  platform: os.platform(),
  arch: os.arch(),
  totalMemory: `${(os.totalmem() / 1024 ** 3).toFixed(2)} GB`,
  freeMemory: `${(os.freemem() / 1024 ** 3).toFixed(2)} GB`,
  uptime: `${(os.uptime() / 3600).toFixed(2)} hours`,
  mode: config.mode,
});

async function showServerInfo(options = {}) {
  const { title = 'DAFZZ BOT', color = 'cyan' } = options;
  const specs = await getServerSpecs();
  const rows = [
    ['Hostname', specs.hostname],
    ['Platform', specs.platform],
    ['Architecture', specs.arch],
    ['Total Memory', specs.totalMemory],
    ['Free Memory', specs.freeMemory],
    ['Uptime', specs.uptime],
    ['Mode', specs.mode],
    ['Resbot REST API', 'Opsional - tidak memblokir koneksi WhatsApp'],
  ];
  const labelWidth = Math.max(...rows.map(([label]) => label.length));
  const details = rows
    .map(([label, value]) => `${chalk.green(label.padEnd(labelWidth))} : ${value}`)
    .join('\n');
  const line = '='.repeat(Math.max(20, Math.min(TERMINAL_WIDTH, 60)));

  console.log(
    `\n${chalk[color](line)}\n${chalk[color](figlet.textSync(title, { width: Math.min(TERMINAL_WIDTH - 4, 40) }))}\n${chalk[color](line)}\n${details}\n${chalk[color](line)}\n`,
  );
  return true;
}

async function start_app() {
  await showServerInfo();
  if (config.phone_number_bot) {
    success('WhatsApp', 'Memulai koneksi dengan nomor bot yang dipilih...');
    connectToWhatsApp();
  } else {
    success('WhatsApp', 'Menunggu nomor dipilih dari dashboard. OWNER_NUMBER hanya digunakan sebagai identitas owner.');
  }
  return true;
}

export { showServerInfo, start_app, getServerSpecs };
