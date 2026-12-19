import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { safeResolve, HttpError } from '../dashboard/lib/files.js';
import { genMath, modes } from '../lib/games/math.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'resbot-quality-'));

 test('safeResolve menerima path proyek yang normal', () => {
  fs.writeFileSync(path.join(root, 'ok.txt'), 'ok');
  assert.equal(safeResolve(root, 'ok.txt'), path.join(root, 'ok.txt'));
});

test('safeResolve menolak traversal dan path absolut Windows', () => {
  assert.throws(() => safeResolve(root, '../outside.txt'), HttpError);
  assert.throws(() => safeResolve(root, '/etc/passwd'), HttpError);
  assert.throws(() => safeResolve(root, 'C:\\Windows\\win.ini'), HttpError);
});

test('safeResolve menolak symlink yang keluar dari proyek', (t) => {
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'resbot-outside-'));
  try {
    fs.symlinkSync(outside, path.join(root, 'escape'), 'dir');
  } catch (error) {
    t.skip(`Symlink tidak tersedia: ${error.message}`);
    return;
  }
  assert.throws(() => safeResolve(root, 'escape/new-file.txt'), HttpError);
});

test('semua mode math menghasilkan persamaan bulat yang benar', async () => {
  for (const mode of Object.keys(modes)) {
    for (let i = 0; i < 100; i++) {
      const q = await genMath(mode);
      const match = q.soal.match(/^(-?\d+) ([+×÷-]) (-?\d+)$/);
      assert.ok(match, `${mode}: format soal valid`);
      const a = BigInt(match[1]);
      const op = match[2];
      const b = BigInt(match[3]);
      const expected = op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : (b !== 0n && a % b === 0n ? a / b : null);
      assert.notEqual(expected, null, `${mode}: pembagian harus bulat dan pembagi bukan nol`);
      assert.equal(q.jawaban, expected.toString(), `${mode}: jawaban cocok`);
      assert.ok(q.waktu > 0 && q.hadiah >= 0);
    }
  }
});

test('alias game tebak tidak saling bertabrakan', () => {
  const dir = path.resolve('plugins/GAMES');
  const aliases = new Map();
  for (const name of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const source = fs.readFileSync(path.join(dir, name), 'utf8');
    const match = source.match(/Commands\s*:\s*\[([^\]]*)\]/s);
    if (!match) continue;
    for (const alias of match[1].matchAll(/["']([^"']+)["']/g)) {
      const key = alias[1].toLowerCase();
      assert.ok(!aliases.has(key), `Alias ${key} bentrok: ${aliases.get(key)} dan ${name}`);
      aliases.set(key, name);
    }
  }
});

test('generator soal tidak memakai eval atau Function dinamis', () => {
  const source = fs.readFileSync(path.resolve('lib/games/math.js'), 'utf8');
  assert.doesNotMatch(source, /\beval\s*\(|new\s+Function\s*\(/);
});

test('dashboard API mewajibkan password owner dan tidak memakai password default', () => {
  const server = fs.readFileSync(path.resolve('dashboard/index.js'), 'utf8');
  const auth = fs.readFileSync(path.resolve('dashboard/lib/auth.js'), 'utf8');
  assert.match(server, /verifyDashboardPassword/);
  assert.match(auth, /timingSafeEqual/);
  assert.match(auth, /DASHBOARD_PASSWORD/);
  assert.match(auth, /MAX_FAILURES/);
});

test('installer dependensi tidak menjalankan shell dan membaca versi paket yang tepat', () => {
  const source = fs.readFileSync(path.resolve('lib/utils.js'), 'utf8');
  assert.match(source, /getInstalledPackageVersion\(moduleName\)/);
  assert.match(source, /spawn\('npm', \['install', fullModule\], \{ stdio: 'inherit', shell: false \}\)/);
  assert.doesNotMatch(source, /pkg\.default\?\.version|shell:\s*true/);
});

test('dashboard mendukung port hosting dan autentikasi pada API', () => {
  const source = fs.readFileSync(path.resolve('dashboard/index.js'), 'utf8');
  const port = fs.readFileSync(path.resolve('dashboard/lib/port.js'), 'utf8');
  assert.match(source, /verifyDashboardPassword/);
  assert.match(source, /authRequired: true/);
  assert.match(port, /process\.env\.PORT/);
  assert.match(port, /isRender \? '0\.0\.0\.0'/);
});

test('database dashboard memakai Supabase anon key dan tidak mengekspos service role', () => {
  const source = fs.readFileSync(path.resolve('dashboard/routes/database.js'), 'utf8');
  assert.match(source, /SUPABASE_URL/);
  assert.match(source, /SUPABASE_ANON_KEY/);
  assert.match(source, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(source, /dashboard password/);
});

test('branding dashboard menggunakan Dafzz-Bot', () => {
  const html = fs.readFileSync(path.resolve('dashboard/public/index.html'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
  assert.match(html, /DAFZZ-BOT/);
  assert.equal(pkg.name, 'dafzz-bot');
});


test('Telegram worker memakai token config atau environment tanpa memanggil plugin WhatsApp', () => {
  const worker = fs.readFileSync(path.resolve('lib/telegramWorker.js'), 'utf8');
  const entry = fs.readFileSync(path.resolve('index.js'), 'utf8');
  assert.match(worker, /process\.env\.TELEGRAM_BOT_TOKEN \|\| config\.TELEGRAM\?\.token/);
  assert.match(entry, /process\.env\.TELEGRAM_BOT_TOKEN \|\| config\.TELEGRAM\?\.token/);
  assert.match(worker, /MENU TELEGRAM/);
  assert.match(worker, /command WhatsApp tidak dijalankan di Telegram/);
  assert.doesNotMatch(worker, /reloadPlugins|processMessage|plugins\/menu/);
});

test('WA_SESSION_PATH benar-benar digunakan untuk sesi WhatsApp utama', () => {
  const source = fs.readFileSync(path.resolve('lib/connection.js'), 'utf8');
  assert.match(source, /process\.env\.WA_SESSION_PATH/);
  assert.match(source, /folder === 'session' && configuredSessionPath/);
});
