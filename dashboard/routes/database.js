/** Supabase REST database browser. Prefer the backend-only service role for
 * owner CRUD after dashboard password authentication. Never expose this key
 * to the browser; when absent, reads can fall back to anon + RLS and writes
 * remain disabled.
 */
import express from 'express';
import { HttpError } from '../lib/files.js';

const router = express.Router();
const config = () => ({
  url: String(process.env.SUPABASE_URL || '').replace(/\/+$/, ''),
  key: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_ANON_KEY || '',
  admin: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
});
const validName = (name) => /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(String(name || ''));

async function request(path, options = {}) {
  const { url, key } = config();
  if (!url || !key) throw new HttpError(503, 'Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY atau SUPABASE_SERVICE_ROLE_KEY di Environment server.');
  const response = await fetch(`${url}/rest/v1${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(12000),
  });
  const body = await response.text();
  let data;
  try { data = body ? JSON.parse(body) : null; } catch { data = body; }
  if (!response.ok) {
    const message = data?.message || data?.hint || `Supabase HTTP ${response.status}`;
    throw new HttpError(response.status === 404 ? 404 : 502, message);
  }
  return { data, headers: response.headers };
}

let schemaCache = { at: 0, tables: [] };
async function getTables() {
  if (Date.now() - schemaCache.at < 30000 && schemaCache.tables.length) return schemaCache.tables;
  const { url, key } = config();
  if (!url || !key) throw new HttpError(503, 'Supabase belum dikonfigurasi.');
  const response = await fetch(`${url}/rest/v1/`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/openapi+json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new HttpError(502, `Tidak bisa membaca skema Supabase (HTTP ${response.status}).`);
  const spec = await response.json();
  const tables = Object.entries(spec.definitions || {})
    .filter(([name, def]) => !name.startsWith('_') && def && typeof def === 'object')
    .map(([name, def]) => ({ name, count: null, columns: Object.entries(def.properties || {}).map(([column, meta]) => ({
      name: column, type: meta.format || meta.type || 'text', pk: ['id', 'key'].includes(column), notnull: false, default: null,
    })) }))
    .filter((table) => validName(table.name));
  schemaCache = { at: Date.now(), tables };
  return tables;
}

router.get('/status', async (req, res) => {
  const { url, key } = config();
  if (!url || !key) return res.json({ connected: false, configured: false, provider: 'Supabase', editable: false });
  try {
    const tables = await getTables();
    res.json({ connected: true, configured: true, provider: 'Supabase', project: new URL(url).hostname.split('.')[0], tables: tables.length, editable: Boolean(config().admin), security: config().admin ? 'server service role + dashboard password' : 'anon key / RLS' });
  } catch (error) {
    res.status(200).json({ connected: false, configured: true, provider: 'Supabase', editable: false, error: error.message });
  }
});

router.get('/tables', async (req, res, next) => {
  try { const tables = await getTables(); res.json({ provider: 'Supabase', editable: Boolean(config().admin), tables }); }
  catch (error) { next(error); }
});

router.get('/tables/:table', async (req, res, next) => {
  try {
    const table = req.params.table;
    if (!validName(table)) throw new HttpError(400, 'Nama tabel tidak valid.');
    const tables = await getTables();
    const definition = tables.find((item) => item.name === table);
    if (!definition) throw new HttpError(404, `Tabel '${table}' tidak ditemukan pada skema yang dapat diakses.`);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const params = new URLSearchParams({ select: '*', limit: String(limit), offset: String((page - 1) * limit) });
    if (req.query.q) {
      const searchable = definition.columns.slice(0, 12).filter((col) => ['text','character varying','varchar','uuid'].includes(String(col.type).toLowerCase()));
      if (searchable.length) params.set('or', `(${searchable.map((col) => `${col.name}.ilike.*${String(req.query.q).replace(/[,*()]/g, '')}*`).join(',')})`);
    }
    const { data, headers } = await request(`/${encodeURIComponent(table)}?${params.toString()}`);
    const range = headers.get('content-range');
    const total = range && range.includes('/') && range.split('/')[1] !== '*' ? Number(range.split('/')[1]) : data.length;
    const primary = definition.columns.find((column) => column.pk);
    res.json({
      table, columns: definition.columns,
      rows: data.map((row) => ({ ...row, __rowid: primary ? String(row[primary.name]) : null })),
      total, page, limit, editable: Boolean(config().admin && primary), provider: 'Supabase',
    });
  } catch (error) { next(error); }
});

// Operasi tulis hanya memakai Service Role di backend, setelah dashboard
// password owner lolos. Jika hanya anon key tersedia, dashboard tetap read-only.
function adminReady(res) {
  if (!config().admin) {
    res.status(403).json({ error: 'Operasi tulis memerlukan SUPABASE_SERVICE_ROLE_KEY di Environment server. Jangan taruh key ini di frontend.' });
    return false;
  }
  return true;
}
function primaryColumn(table) {
  return table === 'bot_config' ? 'key' : 'id';
}
router.post('/tables/:table', async (req, res, next) => {
  try {
    if (!adminReady(res)) return;
    const table = req.params.table;
    if (!validName(table) || !req.body?.values || typeof req.body.values !== 'object' || Array.isArray(req.body.values)) throw new HttpError(400, 'Data baris tidak valid.');
    const tables = await getTables();
    if (!tables.some((item) => item.name === table)) throw new HttpError(404, 'Tabel tidak ditemukan.');
    const { data } = await request(`/${encodeURIComponent(table)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(req.body.values),
    });
    res.status(201).json({ row: data?.[0] || null });
  } catch (error) { next(error); }
});
router.put('/tables/:table/:rowid', async (req, res, next) => {
  try {
    if (!adminReady(res)) return;
    const table = req.params.table;
    if (!validName(table) || !req.body?.values || typeof req.body.values !== 'object' || Array.isArray(req.body.values)) throw new HttpError(400, 'Data perubahan tidak valid.');
    const tables = await getTables();
    if (!tables.some((item) => item.name === table)) throw new HttpError(404, 'Tabel tidak ditemukan.');
    const pk = primaryColumn(table);
    const params = new URLSearchParams({ [pk]: `eq.${req.params.rowid}` });
    const { data } = await request(`/${encodeURIComponent(table)}?${params}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(req.body.values),
    });
    if (!data?.length) throw new HttpError(404, 'Baris tidak ditemukan atau tidak dapat diubah.');
    res.json({ row: data[0] });
  } catch (error) { next(error); }
});
router.delete('/tables/:table/:rowid', async (req, res, next) => {
  try {
    if (!adminReady(res)) return;
    const table = req.params.table;
    if (!validName(table)) throw new HttpError(400, 'Nama tabel tidak valid.');
    const tables = await getTables();
    if (!tables.some((item) => item.name === table)) throw new HttpError(404, 'Tabel tidak ditemukan.');
    const pk = primaryColumn(table);
    const params = new URLSearchParams({ [pk]: `eq.${req.params.rowid}`, select: pk });
    const { data } = await request(`/${encodeURIComponent(table)}?${params}`, {
      method: 'DELETE', headers: { Prefer: 'return=representation' },
    });
    if (!data?.length) throw new HttpError(404, 'Baris tidak ditemukan atau tidak dapat dihapus.');
    res.json({ deleted: true });
  } catch (error) { next(error); }
});
router.post('/query', (req, res) => res.status(403).json({ error: 'Konsol SQL langsung dinonaktifkan untuk mencegah eksekusi SQL bebas.' }));

export default router;
