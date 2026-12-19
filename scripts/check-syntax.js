import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ignored = new Set(['node_modules', '.git']);
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) walk(path.join(dir, entry.name));
    } else if (/\.(?:js|mjs|cjs)$/.test(entry.name)) {
      files.push(path.join(dir, entry.name));
    }
  }
}
walk(process.cwd());
let failed = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed++;
    process.stderr.write(`${file}\n${result.stderr || result.stdout}`);
  }
}
if (failed) process.exitCode = 1;
else console.log(`Syntax OK: ${files.length} file JavaScript.`);
