/**
 * Stage the Vite client build into public/ so Grok Build / Vercel Express
 * can serve the SPA from the CDN while server.ts handles /api/*.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const distDir = path.join(root, 'dist');
const publicDir = path.join(root, 'public');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('sync-client-to-public: dist/index.html missing. Run vite build first.');
  process.exit(1);
}

fs.mkdirSync(publicDir, { recursive: true });

const pubAssets = path.join(publicDir, 'assets');
if (fs.existsSync(pubAssets)) {
  for (const entry of fs.readdirSync(pubAssets)) {
    if (entry === 'zeno' || entry === 'study-pals') continue;
    fs.rmSync(path.join(pubAssets, entry), { recursive: true, force: true });
  }
}

for (const name of fs.readdirSync(distDir)) {
  if (name === 'server.mjs' || name === 'server.js') continue;
  const src = path.join(distDir, name);
  const dest = path.join(publicDir, name);
  fs.cpSync(src, dest, { recursive: true, force: true });
}

const firebaseSrc = path.join(root, 'firebase-applet-config.json');
const firebaseDest = path.join(distDir, 'firebase-applet-config.json');
if (fs.existsSync(firebaseSrc)) {
  fs.copyFileSync(firebaseSrc, firebaseDest);
}

const encyclopediaSrc = path.join(root, 'data', 'encyclopedias');
const encyclopediaDest = path.join(distDir, 'data', 'encyclopedias');
if (fs.existsSync(encyclopediaSrc)) {
  fs.mkdirSync(path.dirname(encyclopediaDest), { recursive: true });
  fs.cpSync(encyclopediaSrc, encyclopediaDest, { recursive: true, force: true });
}

console.log('Synced Vite client build into public/ for host static CDN.');
