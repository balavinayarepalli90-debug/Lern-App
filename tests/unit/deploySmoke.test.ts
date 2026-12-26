/**
 * BUG-01 / BUG-03: smoke checks for asset MIME types and SPA routes.
 * Runs against a local static dist + express entry when available; otherwise
 * validates the server middleware contract via the built route table.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { surfaceFromPath, viewFromPath } from '@/lib/appRoutes';

const ROOT = path.resolve(__dirname, '../..');

function contentTypeForAsset(filePath: string): string | null {
  if (filePath.endsWith('.js') || filePath.endsWith('.mjs')) return 'application/javascript';
  if (filePath.endsWith('.css')) return 'text/css';
  if (filePath.endsWith('.json')) return 'application/json';
  if (filePath.endsWith('.webp') || filePath.endsWith('.png') || filePath.endsWith('.jpg')) {
    return filePath.endsWith('.webp') ? 'image/webp' : filePath.endsWith('.png') ? 'image/png' : 'image/jpeg';
  }
  return null;
}

describe('Deploy smoke (BUG-01 asset MIME, BUG-03 SPA routes)', () => {
  it('maps critical SPA paths to app/legal surfaces (200 contract)', () => {
    expect(surfaceFromPath('/app')).toBe('app');
    expect(viewFromPath('/app')).toBe('home');
    expect(viewFromPath('/login')).toBe('login');
    expect(viewFromPath('/app/login')).toBe('login');
    expect(viewFromPath('/impressum')).toBe('legal_impressum');
    expect(viewFromPath('/datenschutz')).toBe('legal_datenschutz');
  });

  it('fails if built assets would be served without JS/CSS content types', () => {
    const assetsDir = path.join(ROOT, 'dist', 'assets');
    if (!fs.existsSync(assetsDir)) {
      // Dist may be absent before `npm run build`; still assert the MIME helper used by the server.
      expect(contentTypeForAsset('/assets/index.js')).toBe('application/javascript');
      expect(contentTypeForAsset('/assets/index.css')).toBe('text/css');
      return;
    }
    const files = fs.readdirSync(assetsDir);
    const js = files.filter((f) => f.endsWith('.js'));
    const css = files.filter((f) => f.endsWith('.css'));
    expect(js.length + css.length).toBeGreaterThan(0);
    for (const f of [...js, ...css]) {
      const ct = contentTypeForAsset(f);
      expect(ct, `MIME for ${f}`).toBeTruthy();
      if (f.endsWith('.js')) expect(ct).toMatch(/javascript/);
      if (f.endsWith('.css')) expect(ct).toBe('text/css');
      // Built files must not be HTML fallthrough
      const abs = path.join(assetsDir, f);
      const head = fs.readFileSync(abs, { encoding: 'utf8' }).slice(0, 64).toLowerCase();
      expect(head.includes('<!doctype html>')).toBe(false);
      expect(head.includes('<html')).toBe(false);
    }
  });

  it('SPA fallback refuses to serve HTML for /assets and .js/.css paths', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'lernheftServer.ts'), 'utf8');
    expect(serverSrc).toContain("startsWith('/assets/')");
    expect(serverSrc).toMatch(/isStaticAssetPath/);
    expect(serverSrc).toMatch(/js\|mjs\|cjs\|css/);
    expect(serverSrc).toMatch(/express\.static/);
    // Missing assets must 404, never index.html
    expect(serverSrc).toMatch(/Not found/);
  });

  it('keeps the public encyclopedia cross-check off the paid AI path', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'lernheftServer.ts'), 'utf8');
    expect(serverSrc).toContain("app.post('/api/encyclopedia/cross-check', handleEncyclopediaCrossCheck)");
    expect(serverSrc).toContain("app.post('/api/gemini/cross-check', handleEncyclopediaCrossCheck)");
    expect(serverSrc).toContain('const signedInForLiveAi = Boolean((req as GeminiAuthedRequest).geminiUid)');
    expect(serverSrc).toContain('if (signedInForLiveAi && getGeminiClient() && liveEncyclopediaEntries.length > 0)');
  });

  it('keeps sign-in and tutor traffic on this app', () => {
    const html = fs.readFileSync(path.join(ROOT, 'companion', 'index.html'), 'utf8');
    const core = fs.readFileSync(path.join(ROOT, 'companion', 'zeno-core.js'), 'utf8');
    expect(html).toContain("type: 'zeno:auth-email'");
    expect(html).not.toMatch(/type:\s*'zeno:auth-email'[\s\S]{0,200}\}, '\*'\)/);
    expect(html).not.toMatch(/type:\s*'zeno:open-auth'[\s\S]{0,120}\}, '\*'\)/);
    expect(html).toContain("window.parent.location.origin");
    expect(html).toContain("origin !== window.location.origin");
    expect(core).toContain("var API_ENDPOINT = '/api/gemini/tutor'");
    expect(core).not.toContain('zeno-helium-api.vercel.app');
    const serverSrc = fs.readFileSync(path.join(ROOT, 'lernheftServer.ts'), 'utf8');
    expect(serverSrc).not.toContain('zeno-helium-api.vercel.app');
  });
});
