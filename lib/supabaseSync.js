const getConfig = () => ({
  url: String(process.env.SUPABASE_URL || '').replace(/\/+$/, ''),
  key: process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
});
async function upsert(table, rows, conflict) {
  const { url, key } = getConfig();
  if (!url || !key) return false;
  const response = await fetch(`${url}/rest/v1/${table}?on_conflict=${encodeURIComponent(conflict)}`, {
    method: 'POST',
    headers: {
      apikey: key, Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Supabase ${table}: HTTP ${response.status}`);
  return true;
}
let timer;
let syncing = false;
export async function syncOperationalState(config) {
  if (syncing) return;
  syncing = true;
  try {
    const status = global.statusConnected || {};
    const connected = Object.values(status).some(Boolean);
    const telegramConfigured = Boolean(process.env.TELEGRAM_BOT_TOKEN || config.TELEGRAM?.token);
    await upsert('bot_status', [
      { bot_type: 'whatsapp', status: connected ? 'connected' : 'disconnected', phone_number: null, last_connected_at: connected ? new Date().toISOString() : null, last_error: null },
      ...(telegramConfigured ? [{ bot_type: 'telegram', status: status.telegram ? 'connected' : 'disconnected', username: null, last_connected_at: status.telegram ? new Date().toISOString() : null, last_error: null }] : []),
    ], 'bot_type');
    await upsert('bot_config', [
      { key: 'bot_name', value: JSON.stringify(process.env.BOT_NAME || config.owner_name || 'DAFZZ BOT') },
      { key: 'bot_prefix', value: JSON.stringify(process.env.BOT_PREFIX || config.prefix?.[0] || '.') },
      { key: 'owner_number', value: JSON.stringify(process.env.OWNER_NUMBER || '') },
    ], 'key');
  } catch (error) {
    console.warn('[SUPABASE] Sinkronisasi status gagal:', error.message);
  } finally { syncing = false; }
}
export function startSupabaseSync(config) {
  if (timer) return;
  if (!(process.env.SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY))) {
    console.log('[SUPABASE] Sync dilewati: secret key atau URL belum dikonfigurasi.');
    return;
  }
  syncOperationalState(config);
  timer = setInterval(() => syncOperationalState(config), 30000);
  timer.unref?.();
}
export function stopSupabaseSync() { if (timer) clearInterval(timer); timer = null; }
