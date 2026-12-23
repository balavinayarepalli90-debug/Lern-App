#!/usr/bin/env node
/**
 * Lernheft static PII and secret scanner. Zero extra dependencies.
 * Custom deny tokens come only from PII_DENY_PATTERNS (pipe-separated).
 * Never commit real student, school, or teacher names into this file.
 *
 * Fails on:
 * - Tracked *.pdf files under scanned roots
 * - Unredacted "school" / "student" JSON values (non-placeholder)
 * - Built-in secret and identity patterns
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOTS = ['src', 'public', 'tests', 'index.html', 'vite.config.ts'];
const IGNORE_DIRS = new Set(['node_modules', 'dist', '.git', 'playwright-report', 'test-results']);
const TEXT_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.json', '.html', '.css', '.md']);

/** Allowed synthetic / placeholder values for school/student JSON fields */
const PLACEHOLDER_RE =
  /^(?:<[^>]+>|Demo Student|Muster-Gymnasium|Gymnasium|Grade\s*\d+|Muster\s*Schule|Demo\s*Schule|Teacher\s*[A-Z]|T-[A-Z]{2,5}|$)$/i;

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
  {
    name: 'UNREDACTED_SCHOOL_JSON',
    re: /"school"\s*:\s*"([^"]*)"/gi,
    validate: (match) => {
      const value = match[1]?.trim() ?? '';
      if (!value) return false;
      return !PLACEHOLDER_RE.test(value);
    },
  },
  {
    name: 'UNREDACTED_STUDENT_JSON',
    re: /"student"\s*:\s*"([^"]*)"/gi,
    validate: (match) => {
      const value = match[1]?.trim() ?? '';
      if (!value) return false;
      return !PLACEHOLDER_RE.test(value);
    },
  },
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

function listTrackedPdfs() {
  try {
    const out = execSync('git ls-files "*.pdf"', { encoding: 'utf8' }).trim();
    if (!out) return [];
    return out.split(/\r?\n/).filter(Boolean);
  } catch {
    // Fallback: walk filesystem when git is unavailable
    const found = [];
    for (const root of ROOTS) {
      for (const file of walk(root)) {
        if (path.extname(file).toLowerCase() === '.pdf') found.push(file);
      }
    }
    return found;
  }
}

let hits = 0;

for (const pdf of listTrackedPdfs()) {
  console.error(`[FAIL] TRACKED_PDF -> ${pdf}`);
  hits += 1;
}

for (const root of ROOTS) {
  for (const file of walk(root)) {
    const ext = path.extname(file).toLowerCase();
    if (ext === '.pdf') {
      console.error(`[FAIL] TRACKED_PDF -> ${file}`);
      hits += 1;
      continue;
    }
    if (!TEXT_EXT.has(ext) && path.basename(file) !== 'index.html') continue;
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (const rule of rules) {
      if (rule.re.global || rule.re.sticky) rule.re.lastIndex = 0;
      lines.forEach((line, idx) => {
        rule.re.lastIndex = 0;
        if (typeof rule.validate === 'function') {
          let m;
          const re = new RegExp(rule.re.source, rule.re.flags.includes('g') ? rule.re.flags : `${rule.re.flags}g`);
          while ((m = re.exec(line)) !== null) {
            if (rule.validate(m)) {
              console.error(`[FAIL] ${rule.name} -> ${file}:${idx + 1} (redacted match)`);
              hits += 1;
            }
          }
          return;
        }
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
