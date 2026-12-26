/**
 * Promote companion/index.html as the primary SPA shell for publish and Express.
 * Runs after Vite sync so public/ still keeps /assets/zeno media from prior syncs.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const companionIndex = path.join(root, 'companion', 'index.html');
if (!fs.existsSync(companionIndex)) {
  console.error('promote-companion: companion/index.html missing.');
  process.exit(1);
}

let html = fs.readFileSync(companionIndex, 'utf8');
// Strip any prior injections of zeno-core.js and companion-bridge.js, then inject once each.
html = html.replace(/^\s*<script src="\/zeno-core\.js"><\/script>\r?\n?/gm, '');
html = html.replace(/^\s*<script type="module" src="\/encyclopedia-client\.js"><\/script>\r?\n?/gm, '');
const vpMatch = html.match(/<meta name="viewport"[^>]*>/i);
if (vpMatch && vpMatch.index !== undefined) {
  const insertAt = vpMatch.index + vpMatch[0].length;
  html = html.slice(0, insertAt) + '\n  <script src="/zeno-core.js"></script>\n  <script type="module" src="/encyclopedia-client.js"></script>' + html.slice(insertAt);
} else {
  const headClose = html.indexOf('</head>');
  if (headClose !== -1) {
    html = html.slice(0, headClose) + '  <script src="/zeno-core.js"></script>\n  <script type="module" src="/encyclopedia-client.js"></script>\n' + html.slice(headClose);
  }
}
html = html.replace(/^\s*<script type="module" src="\/companion-bridge\.js"><\/script>\r?\n?/gm, '');
html = html.replace(/^\s*<script src="\/study-pals\.js(?:\?[^"]*)?"><\/script>\r?\n?/gm, '');
const bodyClose = html.lastIndexOf('</body>');
if (bodyClose === -1) {
  console.error('promote-companion: missing </body> in companion/index.html');
  process.exit(1);
}
html =
  html.slice(0, bodyClose) +
  '  <script type="module" src="/companion-bridge.js"></script>\n' +
  '  <script src="/study-pals.js?v=7"></script>\n' +
  html.slice(bodyClose);

const targets = [path.join(root, 'public'), path.join(root, 'dist')];
for (const dir of targets) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

for (const asset of ['companion-bridge.js', 'zeno-core.js', 'zeno-tw-modules.css', 'encyclopedia-client.js', 'study-pals.js']) {
  const src = path.join(root, 'companion', asset);
  if (fs.existsSync(src)) {
    for (const dir of targets) {
      fs.copyFileSync(src, path.join(dir, asset));
    }
  }
}

for (const name of ['impressum.html', 'datenschutz.html']) {
  const src = path.join(root, 'companion', name);
  if (!fs.existsSync(src)) continue;
  for (const dir of targets) {
    fs.copyFileSync(src, path.join(dir, name));
  }
}

// Copy local CSP-safe Whiteboard vendor libraries (Rough.js + Vivus)
const vendorFiles = [
  { src: path.join(root, 'node_modules', 'roughjs', 'bundled', 'rough.js'), dest: 'rough.js' },
  { src: path.join(root, 'node_modules', 'vivus', 'dist', 'vivus.min.js'), dest: 'vivus.min.js' },
];
for (const vf of vendorFiles) {
  if (!fs.existsSync(vf.src)) continue;
  for (const dir of targets) {
    const vDir = path.join(dir, 'vendor');
    fs.mkdirSync(vDir, { recursive: true });
    fs.copyFileSync(vf.src, path.join(vDir, vf.dest));
  }
}

const encyclopediaSrc = path.join(root, 'data', 'encyclopedias');
if (fs.existsSync(encyclopediaSrc)) {
  for (const dir of targets) {
    const dest = path.join(dir, 'data', 'encyclopedias');
    fs.mkdirSync(dest, { recursive: true });
    fs.cpSync(encyclopediaSrc, dest, { recursive: true, force: true });
  }
}

console.log('Promoted companion/index.html to public/ and dist/ as primary SPA shell.');
