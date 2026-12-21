/**
 * Info sistem, statistik, form config, dan pembaca log.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import express from 'express';
import { getDb } from '../../lib/database.js';
import { HttpError, writeConfigFile } from '../lib/files.js';
import { ConfigFormError, readConfigForm, applyConfigForm } from '../lib/configForm.js';
import { sessions } from '../../lib/cache.js';
import { connectToWhatsApp } from '../../lib/connection.js';

const MAX_LOG_LINES = 500;
const PLUGIN_CACHE_MS = 60 * 1000;

function createSystemRouter({ rootDir, config, runtime }) {
  const router = express.Router();
  const configFile = path.join(rootDir, 'config.js');
  const logDir = path.join(rootDir, 'logs');

  // Hitung plugin cukup sesekali; folder plugins jarang berubah.
  let pluginCache = { at: 0, count: 0 };
  function countPlugins() {
    if (Date.now() - pluginCache.at < PLUGIN_CACHE_MS) return pluginCache.count;
    let count = 0;
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) walk(path.join(dir, entry.name));
        else if (entry.name.endsWith('.js')) count++;
      }
    };
    try {
      walk(path.join(rootDir, 'plugins'));
    } catch {
      // folder plugins tidak ada
    }
    pluginCache = { at: Date.now(), count };
    return count;
  }

  function countRows(sql) {
    try {
      return getDb().prepare(sql).get().c;
    } catch {
      return null;
    }
  }

  router.get('/profile', (req, res) => {
    res.json({
      name: config.owner_name || 'Admin',
      role: 'Administrator',
    });
  });

  router.get('/status', (req, res) => {
    const mem = process.memoryUsage();
    const connected = global.statusConnected || {};
    const mainNumber = config.phone_number_bot;

    res.json({
      version: global.version || config.version || '-',
      node: process.version,
      platform: `${os.platform()}/${os.arch()}`,
      panel: runtime.panel,
      port: runtime.port,
      uptime: Math.floor(process.uptime()),
      memory: { rss: mem.rss, heapUsed: mem.heapUsed },
      system: { total: os.totalmem(), free: os.freemem(), cpus: os.cpus().length, load: os.loadavg()[0] },
      bot: {
        number: runtime.readOnly ? '' : mainNumber,
        connected: connected[mainNumber] === true,
        sessions: runtime.readOnly ? [] : Object.entries(connected).map(([id, status]) => ({ id, connected: status })),
      },
      stats: {
        users: countRows('SELECT COUNT(*) AS c FROM users'),
        premium: countRows('SELECT COUNT(*) AS c FROM users WHERE premium IS NOT NULL AND premium != \'\''),
        groups: countRows('SELECT COUNT(*) AS c FROM groups_data'),
        sewa: countRows('SELECT COUNT(*) AS c FROM sewa'),
        plugins: countPlugins(),
      },
      startedAt: runtime.startedAt,
    });
  });

  router.get('/config', (req, res) => {
    res.json({ categories: readConfigForm(fs.readFileSync(configFile, 'utf-8')) });
  });

  router.get('/pairing/status', (req, res) => {
    const state = global.dafzzPairingState || {
      status: 'idle', method: null, phone: config.phone_number_bot || null,
      qrDataUrl: null, pairingCode: null, message: 'Belum ada status koneksi.',
    };
    res.json(state);
  });

  // Mulai pairing dari dashboard tanpa membuat socket WhatsApp ganda.
  router.post('/pairing/start', async (req, res) => {
    const phone = String(req.body?.phone || '').replace(/\D/g, '');
    const method = String(req.body?.method || '').toLowerCase();
    const pairingCode = String(req.body?.pairingCode || '').replace(/-/g, '').trim().toUpperCase();

    if (phone.length < 8 || phone.length > 15) {
      throw new HttpError(400, 'Nomor WhatsApp tidak valid.');
    }
    if (!['qr', 'pairing'].includes(method)) {
      throw new HttpError(400, 'Metode koneksi tidak valid.');
    }
    if (pairingCode && !/^[1-9A-HJ-NP-TV-Z]{8}$/.test(pairingCode)) {
      throw new HttpError(400, 'Kode pairing harus tepat 8 karakter dan tidak boleh mengandung 0, I, O, atau U.');
    }

    const existing = sessions.get('session');
    const pairingState = global.dafzzPairingState;
    if (pairingState?.status === 'cooldown' && Number(pairingState.retryAt) > Date.now()) {
      return res.status(429).json({
        error: pairingState.message || 'WhatsApp sedang membatasi permintaan kode. Tunggu sebelum mencoba lagi.',
        retryAt: pairingState.retryAt,
        connected: false,
      });
    }
    const wasConnected = global.statusConnected?.[config.phone_number_bot] === true;

    if (wasConnected && existing) {
      return res.status(409).json({
        error: 'WhatsApp sudah terhubung. Bot tidak akan memutus sesi aktif hanya untuk meminta kode baru.',
        connected: true,
      });
    }

    // Terapkan konfigurasi sebelum memicu reconnect. Startup sudah membuat
    // socket utama; menolak semua socket yang ada membuat tombol pairing tidak
    // pernah bisa memulihkan socket yang gagal. Tutup socket lama secara normal
    // agar handler connection.close yang sudah terpasang menjalankan satu
    // reconnect saja — jangan membuat socket kedua secara manual.
    config.phone_number_bot = phone;
    config.type_connection = method;
    config.pairing_code = pairingCode;
    // Jangan mengubah daftar owner berdasarkan nomor yang sedang ditautkan.
    global.statusConnected = global.statusConnected || {};
    global.statusConnected[phone] = false;
    global.dafzzPairingState = {
      ...(global.dafzzPairingState || {}),
      status: 'waiting',
      method,
      phone,
      qrDataUrl: null,
      pairingCode: null,
      message: existing
        ? 'Mengulang koneksi WhatsApp yang belum aktif...'
        : 'Memulai koneksi WhatsApp...',
      updatedAt: Date.now(),
    };

    try {
      if (existing) {
        if (!existing.ws?.close) {
          throw new Error('Socket lama tidak menyediakan fungsi close; reconnect otomatis tidak aman.');
        }
        await existing.ws.close();
        return res.status(202).json({
          ok: true,
          method,
          message: 'Socket lama ditutup. Sistem sedang menyambungkan ulang dengan konfigurasi terbaru.',
        });
      }

      await connectToWhatsApp('session');
      return res.status(202).json({
        ok: true,
        method,
        message: method === 'qr'
          ? 'Proses koneksi QR dimulai. Pantau status pairing dan log server.'
          : 'Permintaan pairing code dimulai. Pantau status pairing dan log server.',
      });
    } catch (error) {
      global.dafzzPairingState = {
        ...(global.dafzzPairingState || {}),
        status: 'error',
        message: `Gagal memulai koneksi WhatsApp: ${error?.message || error}`,
        updatedAt: Date.now(),
      };
      throw new HttpError(500, `Gagal memulai koneksi WhatsApp: ${error?.message || error}`);
    }
  });

  router.put('/config', (req, res) => {
    const source = fs.readFileSync(configFile, 'utf-8');
    let result;
    try {
      result = applyConfigForm(source, req.body?.values);
    } catch (err) {
      if (err instanceof ConfigFormError) throw new HttpError(400, err.message);
      throw err;
    }
    if (result.changed.length) writeConfigFile(rootDir, result.source);
    res.json({ ok: true, changed: result.changed });
  });

  router.get('/logs/hosting', async (req, res) => {
    const apiKey = process.env.RENDER_API_KEY;
    const ownerId = process.env.RENDER_OWNER_ID || 'tea-dbk8ocvf3r2c7391ors0';
    const serviceId = process.env.RENDER_SERVICE_ID || 'srv-dcj3gk3tqb8s73b6al90';
    if (!apiKey) {
      return res.status(424).json({
        error: 'Log hosting belum tersambung. Tambahkan RENDER_API_KEY di Environment Render. Kunci API disimpan di server dan tidak ditampilkan di dashboard.',
        configured: false,
      });
    }
    const params = new URLSearchParams({
      ownerId,
      direction: 'backward',
      limit: '100',
      type: 'app',
      startTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      endTime: new Date().toISOString(),
    });
    params.append('resource', serviceId);
    const response = await fetch(`https://api.render.com/v1/logs?${params}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      return res.status(response.status).json({
        error: `Render Logs API menolak permintaan (HTTP ${response.status}). Periksa RENDER_API_KEY dan akses workspace.`,
        detail: detail.slice(0, 300),
        configured: true,
      });
    }
    const data = await response.json();
    const content = (data.logs || [])
      .map((item) => `[${item.timestamp}] ${item.message}`)
      .reverse()
      .join('\\n');
    res.json({ content, count: data.logs?.length || 0, hasMore: Boolean(data.hasMore), source: 'Render Hosting' });
  });

  router.get('/logs', (req, res) => {
    const files = fs.existsSync(logDir)
      ? fs
          .readdirSync(logDir)
          .filter((name) => fs.statSync(path.join(logDir, name)).isFile())
          .sort()
      : [];

    const name = path.basename(String(req.query.file || ''));
    if (!name) return res.json({ files });

    const file = path.join(logDir, name);
    if (!files.includes(name)) throw new HttpError(404, 'File log tidak ditemukan.');

    // Ambil bagian akhir saja supaya log besar tidak membebani.
    const { size } = fs.statSync(file);
    const readSize = Math.min(size, 512 * 1024);
    const buffer = Buffer.alloc(readSize);
    const fd = fs.openSync(file, 'r');
    try {
      fs.readSync(fd, buffer, 0, readSize, size - readSize);
    } finally {
      fs.closeSync(fd);
    }
    const lines = buffer.toString('utf-8').split(/\r?\n/);
    res.json({ files, file: name, content: lines.slice(-MAX_LOG_LINES).join('\n') });
  });

  return router;
}

export { createSystemRouter };
