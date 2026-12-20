#!/usr/bin/env node
import fs from 'node:fs';

const source = fs.readFileSync('vite.config.ts', 'utf8');
if (source.includes('__dirname')) {
  console.error('[FAIL] vite.config.ts still uses deprecated __dirname.');
  process.exit(1);
}
if (!source.includes('import.meta.dirname')) {
  console.error('[FAIL] vite.config.ts must use import.meta.dirname.');
  process.exit(1);
}
console.log('[PASS] vite.config.ts uses import.meta.dirname.');
