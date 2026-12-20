#!/usr/bin/env node
/**
 * Lernheft static PII and secret scanner. Zero extra dependencies.
 * Custom deny tokens come only from PII_DENY_PATTERNS (pipe-separated).
 * Never commit real student, school, or teacher names into this file.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = ['src', 'public', 'tests', 'index.html', 'vite.config.ts'];
const IGNORE_DIRS = new Set(['node_modules', 'dist', '.git', 'playwright-report', 'test-results']);
const TEXT_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.json', '.html', '.css', '.md']);

const BUILTIN_RULES = [
  { name: 'GOOGLE_API_KEY', re: /AIza[0-9A-Za-z\-_]{30,}/g },
  { name: 'HARDCODED_BEARER', re: /Bearer\s+[A-Za-z0-9\-_.]{25,}/g },
  { name: 'VITE_SECRET_KEY', re: /VITE_(?:GEMINI|API|GOOGLE|OPENAI)_KEY\s*[:=]\s*['"][^'"]+['"]/g },
  { name: 'DRIVE_REAL_PATH', re: /Lernheft[^"'`]*\/(?!Demo_Workspace|<class>|<student>)[A-Z][a-z]+_[A-Z][a-z]+/g },
  { name: 'HARDCODED_EXAM_NAME', re: /Name:\s*(?!<student>|\{|\$|\[|\s*$)[A-ZÄÖÜ][a-zäöüß]+\s+[A-ZÄÖÜ][a-zäöüß]+/g },
  { name: 'CLASS_SECTION_LITERAL', re: /\bKlasse\s+\d{1,2}[a-f]\b/gi },
  { name: 'CLASS_SECTION_JSON', re: /"class"\s*:\s*"\d{1,2}[a-f]"/gi },
  { name: 'CLASS_SECTION_FILE', re: /\b(?:KA_|AB_)\d{1,2}[a-f]_/gi },
  { name: 'AUTO_GET_USER_MEDIA', re: /useEffect\([^)]*getUserMedia/gs },
];

const customEnv = [
  ...(process.env.PII_DENY_PATTERNS || '').split('|'),
  ...(process.env.PII_DENYLIST_CSV || '').split(','),
]
  .map((s) => s.trim())
  .filter(Boolean);

const rules = [
  ...BUILTIN_RULES,
  ...customEnv.map((tok, i) => ({
    name: `DENY_ENV_${i + 1}`,
    re: new RegExp(tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
  })),
];

function walk(target, out = []) {
  if (!fs.existsSync(target)) return out;
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    out.push(target);
    return out;
  }
  for (const entry of fs.readdirSync(target)) {
    if (IGNORE_DIRS.has(entry)) continue;
    walk(path.join(target, entry), out);
  }
  return out;
}

let hits = 0;
for (const root of ROOTS) {
  for (const file of walk(root)) {
    if (!TEXT_EXT.has(path.extname(file)) && path.basename(file) !== 'index.html') continue;
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (const rule of rules) {
      if (rule.re.global || rule.re.sticky) rule.re.lastIndex = 0;
      lines.forEach((line, idx) => {
        rule.re.lastIndex = 0;
        if (rule.re.test(line)) {
          console.error(`[FAIL] ${rule.name} -> ${file}:${idx + 1} (redacted match)`);
          hits += 1;
        }
      });
    }
  }
}

if (hits > 0) {
  console.error(`PII/Secret scan FAILED with ${hits} finding(s). Fix before committing or sharing.`);
  process.exit(1);
}

console.log('[PASS] Static PII & Secret scan clean (0 findings).');
