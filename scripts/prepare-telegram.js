import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archive = path.join(root, 'Resbot MD Tele.zip');
const appDir = path.join(root, 'telegram-resbot');

if (!existsSync(archive)) {
  throw new Error('Arsip Resbot MD Tele.zip tidak ditemukan di root repository.');
}

mkdirSync(appDir, { recursive: true });
execFileSync('unzip', ['-oq', archive, '-d', appDir], { stdio: 'inherit' });

const patch = (relativePath, transform) => {
  const file = path.join(appDir, relativePath);
  if (!existsSync(file)) throw new Error(`File Resbot tidak ditemukan: ${relativePath}`);
  const before = readFileSync(file, 'utf8');
  const after = transform(before);
  if (after === before) throw new Error(`Patch tidak cocok untuk ${relativePath}; proses dihentikan agar tidak merusak source.`);
  writeFileSync(file, after);
};

patch('config.js', source => source
  .replace("const OWNER_NAME = 'Autoresbot';", "const OWNER_NAME = process.env.OWNER_NAME || process.env.BOT_NAME || 'DAFZZ';")
  .replace("const APIKEY = process.env.APIKEY || '';", "const APIKEY = process.env.TELEGRAM_APIKEY || process.env.APIKEY || '';")
  .replace("const EMAIL = 'autoresbot@gmail.com';", "const EMAIL = process.env.OWNER_EMAIL || '';")
  .replace("const WEBSITE = 'autoresbot.com';", "const WEBSITE = process.env.OWNER_WEBSITE || '';")
  .replace(/const DATA_OWNER = \[6398972009\];[^\n]*/, "const DATA_OWNER = (process.env.TELEGRAM_OWNER_IDS || process.env.OWNER_IDS || '').split(',').map(id => id.trim()).filter(Boolean);")
  .replace('Owner: Azhari Creative', 'Owner: ${OWNER_NAME}')
);

patch('lib/users.js', source => source.replace(
  /\/\/ Load data pertama kali\s*loadUsers\(\);\s*loadOwners\(\);/,
  '// Load data pertama kali dan tunggu selesai sebelum bot menerima pesan.\nawait loadUsers();\nawait loadOwners();'
));

patch('autoresbot.js', source => {
  let result = source.replace(
    /\/\/ Load plugin awal[\s\S]*?\/\/ Hot reload hanya di development/,
    `// Plugin harus siap sebelum pesan pertama diproses.\nlet pluginsReady = reloadPlugins().then((loadedPlugins) => {\n  plugins = loadedPlugins;\n  console.log(\`[✔] Load All Plugins done... (\${plugins.length} plugins)\`);\n  return plugins;\n});\n\n// Hot reload hanya di development`
  );
  result = result.replace(
    'async function processMessage(bot, messageInfo) {',
    'async function processMessage(bot, messageInfo) {\n  await pluginsReady;'
  );
  result = result.replace(
    `reloadPlugins()\n        .then((loadedPlugins) => {\n          plugins = loadedPlugins;\n        })\n        .catch((error) => {\n          console.error('❌ ERROR: Gagal memuat plugins:', error);\n        });`,
    `pluginsReady = reloadPlugins().then((loadedPlugins) => {\n          plugins = loadedPlugins;\n          return plugins;\n        });`
  );
  return result;
});

patch('lib/connection.js', source => source.replace(
  'global.botInfo = botInfo;',
  "global.botInfo = botInfo;\n    if (process.send) process.send({ type: 'telegram:connected', username: botInfo.username });"
));

for (const folder of ['logs', 'tmp']) {
  rmSync(path.join(appDir, folder), { recursive: true, force: true });
}

// Tidak menyertakan modul permainan kartu yang menyerupai perjudian.
rmSync(path.join(appDir, 'database', 'temporary_db', 'blackjack.js'), { force: true });

const install = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['ci', '--omit=dev', '--ignore-scripts'], {
  cwd: appDir,
  stdio: 'inherit',
});
if (install.status !== 0) {
  throw new Error(`Instalasi dependensi Resbot gagal (exit ${install.status ?? 'unknown'}).`);
}

console.log('[TELEGRAM BUILD] Resbot siap dijalankan.');
