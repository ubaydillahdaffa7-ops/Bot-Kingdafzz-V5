import crypto from 'node:crypto';

const failures = new Map();
const WINDOW = 15 * 60 * 1000;
const MAX_FAILURES = 8;

export function verifyDashboardPassword(req, res, next) {
  const expected = String(process.env.DASHBOARD_PASSWORD || '');
  if (!expected || expected.length < 12) {
    return res.status(503).json({ error: 'DASHBOARD_PASSWORD wajib diisi minimal 12 karakter sebelum dashboard dapat dikelola.' });
  }
  const supplied = String(req.headers['x-dashboard-password'] || '');
  const keyA = Buffer.from(expected);
  const keyB = Buffer.from(supplied);
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
  const now = Date.now();
  const record = failures.get(ip);
  if (record && now - record.started < WINDOW && record.count >= MAX_FAILURES) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba lagi 15 menit.' });
  }
  if (keyA.length === keyB.length && keyA.length && crypto.timingSafeEqual(keyA, keyB)) {
    failures.delete(ip);
    req.dashboardAuthenticated = true;
    return next();
  }
  const current = record && now - record.started < WINDOW ? record : { started: now, count: 0 };
  current.count += 1;
  failures.set(ip, current);
  return res.status(401).json({ error: 'Password dashboard salah atau belum diberikan.' });
}
