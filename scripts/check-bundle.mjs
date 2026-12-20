#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.resolve('dist/assets');
const INDEX_HTML = path.resolve('dist/index.html');
const MAIN_RAW_LIMIT_KB = 500;
const INITIAL_COMPRESSED_LIMIT_KB = 250;
const KEY_RE = /AIza[0-9A-Za-z\-_]{30,}/g;

if (!fs.existsSync(DIST)) {
  console.error('[FAIL] dist/assets missing. Run npm run build first.');
  process.exit(1);
}

const files = fs.readdirSync(DIST).filter((name) => name.endsWith('.js') || name.endsWith('.css'));
const rows = files.map((name) => {
  const buf = fs.readFileSync(path.join(DIST, name));
  const rawKb = buf.length / 1024;
  const gzipKb = zlib.gzipSync(buf).length / 1024;
  const brotliKb = zlib.brotliCompressSync(buf).length / 1024;
  return { name, rawKb, gzipKb, brotliKb, bytes: buf.length };
});

rows.sort((a, b) => b.bytes - a.bytes);
console.log('chunk'.padEnd(42), 'raw_kB'.padStart(10), 'gzip_kB'.padStart(10), 'brotli_kB'.padStart(10));
for (const row of rows) {
  console.log(
    row.name.padEnd(42),
    row.rawKb.toFixed(1).padStart(10),
    row.gzipKb.toFixed(1).padStart(10),
    row.brotliKb.toFixed(1).padStart(10)
  );
}

const jsRows = rows.filter((r) => r.name.endsWith('.js'));
const main = jsRows.find((row) => row.name.startsWith('index-')) ?? jsRows[0];
const largest = jsRows[0];
let failed = false;

if (!main) {
  console.error('[FAIL] No JS chunks found.');
  process.exit(1);
}
if (main.rawKb > MAIN_RAW_LIMIT_KB) {
  console.error(`[FAIL] Main JS chunk ${main.name} is ${main.rawKb.toFixed(1)} kB raw (limit ${MAIN_RAW_LIMIT_KB} kB).`);
  failed = true;
} else {
  console.log(
    `[PASS] Main JS chunk ${main.name} is ${main.rawKb.toFixed(1)} kB raw / ${main.gzipKb.toFixed(1)} kB gzip / ${main.brotliKb.toFixed(1)} kB brotli.`
  );
}
if (largest && largest.rawKb > MAIN_RAW_LIMIT_KB) {
  console.error(`[FAIL] Largest JS chunk ${largest.name} is ${largest.rawKb.toFixed(1)} kB raw (limit ${MAIN_RAW_LIMIT_KB} kB).`);
  failed = true;
}

// Compute initial load budget from scripts/stylesheets referenced directly in dist/index.html
if (fs.existsSync(INDEX_HTML)) {
  const html = fs.readFileSync(INDEX_HTML, 'utf8');
  const referenced = new Set();
  for (const match of html.matchAll(/\/assets\/([A-Za-z0-9._-]+\.(?:js|css))/g)) {
    referenced.add(match[1]);
  }
  let initialRaw = 0;
  let initialGzip = 0;
  let initialBrotli = 0;
  for (const row of rows) {
    if (referenced.has(row.name)) {
      initialRaw += row.rawKb;
      initialGzip += row.gzipKb;
      initialBrotli += row.brotliKb;
    }
  }
  console.log(
    `[INFO] Initial load (${referenced.size} assets): ${initialRaw.toFixed(1)} kB raw / ${initialGzip.toFixed(1)} kB gzip / ${initialBrotli.toFixed(1)} kB brotli.`
  );
  if (initialBrotli > INITIAL_COMPRESSED_LIMIT_KB) {
    console.error(
      `[FAIL] Initial compressed load (${initialBrotli.toFixed(1)} kB brotli) exceeds ${INITIAL_COMPRESSED_LIMIT_KB} kB budget.`
    );
    failed = true;
  } else {
    console.log(`[PASS] Initial compressed load is under ${INITIAL_COMPRESSED_LIMIT_KB} kB budget.`);
  }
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
