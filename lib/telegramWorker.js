import { setTimeout as sleep } from 'node:timers/promises';
import os from 'node:os';
import config from '../config.js';

const API = 'https://api.telegram.org/bot';
// Environment variable menang atas config.js; keduanya didukung agar cara konfigurasi lama tetap berfungsi.
const token = () => String(process.env.TELEGRAM_BOT_TOKEN || config.TELEGRAM?.token || '').trim();
let stopped = false;
let running = false;
let offset = 0;

async function call(method, payload = {}, timeout = 35000) {
  const current = token();
  if (!current) throw new Error('TELEGRAM_BOT_TOKEN belum diisi.');
  const response = await fetch(`${API}${current}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeout),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.description || `Telegram API HTTP ${response.status}`);
  return result.result;
}
async function send(chatId, text) {
  return call('sendMessage', { chat_id: chatId, text, disable_web_page_preview: true }, 15000);
}
async function handle(update, botInfo) {
  const message = update.message || update.edited_message;
  if (!message?.chat?.id || typeof message.text !== 'string') return;
  const text = message.text.trim();
  if (!text.startsWith('/')) return;
  const command = text.split(/\s+/)[0].split('@')[0].toLowerCase();
  const name = process.env.BOT_NAME || 'DAFZZ BOT';
  if (command === '/start') {
    await send(message.chat.id, `${name} aktif.\n\nGunakan /help untuk melihat perintah yang tersedia.`);
  } else if (command === '/help' || command === '/menu') {
    await send(message.chat.id, `${name} — MENU TELEGRAM\n\n/start — mulai bot\n/menu — menu perintah Telegram\n/help — bantuan\n/ping — cek respons\n/status — status layanan\n\nCatatan: command WhatsApp tidak dijalankan di Telegram.`);
  } else if (command === '/ping') {
    await send(message.chat.id, 'Pong. Telegram Bot API merespons.');
  } else if (command === '/status') {
    await send(message.chat.id, `${name}\nStatus: aktif\nBot: @${botInfo.username}\nHost: ${os.platform()}/${os.arch()}\nUptime: ${Math.floor(process.uptime())} detik`);
  } else {
    await send(message.chat.id, `Perintah Telegram tidak dikenal. Ketik /menu untuk melihat command yang tersedia.`);
  }
}
export async function startTelegramWorker() {
  if (running) return { enabled: false, reason: 'worker sudah berjalan' };
  if (!token()) return { enabled: false, reason: 'TELEGRAM_BOT_TOKEN / TELEGRAM.token belum diisi' };
  running = true;
  stopped = false;
  try {
    // getUpdates tidak dapat dipakai bersamaan dengan webhook.
    await call('deleteWebhook', { drop_pending_updates: false }, 15000);
    const me = await call('getMe', {}, 15000);
    global.statusConnected = global.statusConnected || {};
    global.statusConnected.telegram = true;
    console.log(`[TELEGRAM] Worker aktif sebagai @${me.username}`);
    while (!stopped) {
      try {
        const updates = await call('getUpdates', { offset, timeout: 25, allowed_updates: ['message'] }, 35000);
        for (const update of updates) {
          offset = Math.max(offset, Number(update.update_id) + 1);
          try { await handle(update, me); }
          catch (error) { console.warn('[TELEGRAM] Gagal menangani update:', error.message); }
        }
      } catch (error) {
        if (!stopped) {
          console.warn('[TELEGRAM] Polling gagal:', error.message);
          await sleep(4000);
        }
      }
    }
  } catch (error) {
    global.statusConnected = global.statusConnected || {};
    global.statusConnected.telegram = false;
    console.error('[TELEGRAM] Worker tidak dapat dimulai:', error.message);
    return { enabled: false, reason: error.message };
  } finally {
    running = false;
  }
  return { enabled: true };
}
export function stopTelegramWorker() { stopped = true; global.statusConnected = global.statusConnected || {}; global.statusConnected.telegram = false; }
