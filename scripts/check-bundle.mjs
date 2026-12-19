#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.resolve('dist/assets');
const MAIN_RAW_LIMIT_KB = 500;
const KEY_RE = /AIza[0-9A-Za-z\-_]{30,}/g;

if (!fs.existsSync(DIST)) {
  console.error('[FAIL] dist/assets missing. Run npm run build first.');
  process.exit(1);
}

const files = fs.readdirSync(DIST).filter((name) => name.endsWith('.js'));
const rows = files.map((name) => {
  const buf = fs.readFileSync(path.join(DIST, name));
  const rawKb = buf.length / 1024;
  const gzipKb = zlib.gzipSync(buf).length / 1024;
  return { name, rawKb, gzipKb, bytes: buf.length };
});

rows.sort((a, b) => b.bytes - a.bytes);
console.log('chunk'.padEnd(42), 'raw_kB'.padStart(10), 'gzip_kB'.padStart(10));
for (const row of rows) {
  console.log(row.name.padEnd(42), row.rawKb.toFixed(1).padStart(10), row.gzipKb.toFixed(1).padStart(10));
}

const main = rows.find((row) => row.name.startsWith('index-')) ?? rows[0];
const largest = rows[0];
let failed = false;
if (!main) {
  console.error('[FAIL] No JS chunks found.');
  process.exit(1);
}
if (main.rawKb > MAIN_RAW_LIMIT_KB) {
  console.error(`[FAIL] Main JS chunk ${main.name} is ${main.rawKb.toFixed(1)} kB raw (limit ${MAIN_RAW_LIMIT_KB} kB).`);
  failed = true;
} else {
  console.log(`[PASS] Main JS chunk ${main.name} is ${main.rawKb.toFixed(1)} kB raw / ${main.gzipKb.toFixed(1)} kB gzip.`);
}
if (largest && largest.rawKb > MAIN_RAW_LIMIT_KB) {
  console.error(`[FAIL] Largest JS chunk ${largest.name} is ${largest.rawKb.toFixed(1)} kB raw (limit ${MAIN_RAW_LIMIT_KB} kB).`);
  failed = true;
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

for (const file of walk(path.resolve('dist'))) {
  if (!/\.(js|html|css)$/.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  KEY_RE.lastIndex = 0;
  if (KEY_RE.test(text)) {
    console.error(`[FAIL] API key pattern found in ${path.relative(process.cwd(), file)}`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
