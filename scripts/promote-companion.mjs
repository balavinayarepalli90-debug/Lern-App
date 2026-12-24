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
// Strip any prior injections, then add exactly one before the final </body>.
html = html.replace(/^\s*<script type="module" src="\/companion-bridge\.js"><\/script>\r?\n?/gm, '');
const bodyClose = html.lastIndexOf('</body>');
if (bodyClose === -1) {
  console.error('promote-companion: missing </body> in companion/index.html');
  process.exit(1);
}
html =
  html.slice(0, bodyClose) +
  '  <script type="module" src="/companion-bridge.js"></script>\n' +
  html.slice(bodyClose);

const targets = [path.join(root, 'public'), path.join(root, 'dist')];
for (const dir of targets) {
  fs.mkdirSync(dir, { recursive: true });
  // Keep the Vite React index as the study-app shell. Companion is served at /.
  fs.writeFileSync(path.join(dir, 'companion.html'), html, 'utf8');
}

const bridgeSrc = path.join(root, 'companion', 'companion-bridge.js');
if (fs.existsSync(bridgeSrc)) {
  for (const dir of targets) {
    fs.copyFileSync(bridgeSrc, path.join(dir, 'companion-bridge.js'));
  }
}

for (const name of ['impressum.html', 'datenschutz.html']) {
  const src = path.join(root, 'companion', name);
  if (!fs.existsSync(src)) continue;
  for (const dir of targets) {
    fs.copyFileSync(src, path.join(dir, name));
  }
}

console.log('Promoted companion/index.html to public/companion.html and dist/companion.html.');
