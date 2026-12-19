/**
 * Dashboard web Resbot — kelola database, config.js, dan file lewat browser.
 *
 * Prinsip: dashboard hanya PENGONTROL dan tidak boleh mengganggu bot.
 *  - Dijalankan paling akhir, setelah bot WhatsApp terhubung.
 *  - Semua kegagalan (express belum terinstal, port tidak ada / terpakai,
 *    error saat start) hanya dicatat di console, bot tetap berjalan.
 *  - Tidak memasang handler proses global apa pun.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import config from '../config.js';
import { resolvePort, isPortFree } from './lib/port.js';
import { success, warning, danger } from '../lib/utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');


// Format sama dengan log bot lainnya: "[jam:menit] Dashboard : pesan", dengan
// warna sesuai jenisnya (hijau = aktif, kuning = dilewati, merah = error).
const log = {
  ok: (msg) => success('Dashboard', msg),
  warn: (msg) => warning('Dashboard', msg),
  error: (msg) => danger('Dashboard', msg),
};

async function startDashboard() {
  const dashConfig = config.dashboard || {};
  if (dashConfig.enabled === false || process.env.DASHBOARD_ENABLED === 'false') return;

  const target = resolvePort(dashConfig);
  if (!target.port) {
    log.warn(`Tidak dijalankan: ${target.reason}.`);
    return;
  }

  let express;
  try {
    express = (await import('express')).default;
  } catch {
    log.warn('Tidak dijalankan: module "express" belum terinstal (jalankan: npm install).');
    return;
  }

  if (!(await isPortFree(target.port, target.host))) {
    log.warn(`Tidak dijalankan: port ${target.port} sudah dipakai proses lain.`);
    return;
  }

  const { HttpError } = await import('./lib/files.js');
  const { verifyDashboardPassword } = await import('./lib/auth.js');
  const { default: databaseRouter } = await import('./routes/database.js');
  const { createFilesRouter } = await import('./routes/files.js');
  const { createSystemRouter } = await import('./routes/system.js');
  const { createCustomRouter } = await import('./routes/custom.js');
  const { createStringsRouter } = await import('./routes/strings.js');

  const loopbackHosts = new Set(['127.0.0.1', '::1', 'localhost']);
  const runtime = {
    panel: target.panel,
    port: target.port,
    startedAt: Date.now(),
    readOnly: false,
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');

  app.use((req, res, next) => {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'none'",
    );
    next();
  });

  app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html' }));

  const api = express.Router();
  api.use(express.json({ limit: '10mb' }));
  api.get('/info', (req, res) => res.json({
    version: global.version || config.version || '',
    readOnly: false,
    authRequired: true,
    dashboardConfigured: Boolean(process.env.DASHBOARD_PASSWORD && process.env.DASHBOARD_PASSWORD.length >= 12),
  }));
  // Semua API pengelolaan wajib password owner. Password dikirim melalui
  // header khusus; gunakan HTTPS pada hosting publik.
  api.post('/auth/check', verifyDashboardPassword, (req, res) => res.json({ authenticated: true }));
  api.use((req, res, next) => {
    if (req.path === '/info' && req.method === 'GET') return next();
    verifyDashboardPassword(req, res, next);
  });
  api.use('/db', databaseRouter);
  api.use('/files', createFilesRouter(ROOT_DIR));
  api.use('/system', createSystemRouter({ rootDir: ROOT_DIR, config, runtime }));
  api.use('/custom', createCustomRouter(ROOT_DIR));
  api.use('/strings', createStringsRouter(ROOT_DIR));
  api.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ada.' }));

  // Error handler: semua error dijawab JSON, tidak pernah membuat proses crash.
  api.use((err, req, res, next) => {
    let status = 500;
    if (err instanceof HttpError) status = err.status;
    else if (err?.code?.startsWith?.('SQLITE_') || err?.name === 'SqliteError') status = 400;
    else if (err?.type === 'entity.parse.failed') status = 400;
    else if (err?.type === 'entity.too.large') status = 413;
    if (status === 500) log.error(`Error: ${err?.stack || err}`);
    res.status(status).json({ error: err?.message || 'Terjadi kesalahan.' });
  });

  app.use('/api', api);

  const server = app.listen(target.port, target.host);
  server.on('error', (err) => log.error(`Server berhenti: ${err.message}`));
  server.on('listening', () => {
    let shownHost = target.host;
    if (target.panel) {
      const ip = process.env.SERVER_IP;
      shownHost = ip && ip !== '0.0.0.0' ? ip : 'IP-server-panel';
    }
    log.ok(`Aktif di http://${shownHost}:${target.port}`);
    if (!process.env.DASHBOARD_PASSWORD || process.env.DASHBOARD_PASSWORD.length < 12) log.warn('Atur DASHBOARD_PASSWORD minimal 12 karakter sebelum mengelola dashboard.');
  });
}

export { startDashboard };
