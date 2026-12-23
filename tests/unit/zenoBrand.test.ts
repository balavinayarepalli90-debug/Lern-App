import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ZenoLogo } from '@/components/brand/ZenoLogo';
import { ZenoAvatar, type ZenoAvatarState } from '@/components/brand/ZenoAvatar';
import { CONSENT_STORAGE_KEY } from '@/lib/consentGate';

describe('Zeno rebrand components, assets, and storage compatibility', () => {
  it('renders ZenoLogo icon and wordmark variants with Sunlit Coral and theme ink planes', () => {
    const iconHtml = renderToStaticMarkup(React.createElement(ZenoLogo, { variant: 'icon', size: 28 }));
    expect(iconHtml).toContain('<svg');
    expect(iconHtml).toContain('var(--text-primary, #292524)');
    expect(iconHtml).toContain('var(--accent-primary, #F06449)');
    expect(iconHtml).not.toContain('Zeno');

    const wordmarkHtml = renderToStaticMarkup(React.createElement(ZenoLogo, { variant: 'wordmark', size: 28 }));
    expect(wordmarkHtml).toContain('<svg');
    expect(wordmarkHtml).toContain('Zeno');
  });

  it('renders all 4 ZenoAvatar states (idle, thinking, happy, error) with expected tilts and colors', () => {
    const states: Array<{ state: ZenoAvatarState; tilt: string; ribbon: string }> = [
      { state: 'idle', tilt: 'rotate(-5deg)', ribbon: '#F06449' },
      { state: 'thinking', tilt: 'rotate(-8deg)', ribbon: '#F06449' },
      { state: 'happy', tilt: 'rotate(-2deg)', ribbon: '#F06449' },
      { state: 'error', tilt: 'rotate(4deg)', ribbon: '#C62828' },
    ];

    for (const { state, tilt, ribbon } of states) {
      const html = renderToStaticMarkup(React.createElement(ZenoAvatar, { size: 32, state }));
      expect(html).toContain(`data-zeno-avatar-state="${state}"`);
      expect(html).toContain(tilt);
      expect(html).toContain(`fill="${ribbon}"`);
      expect(html).toContain('#292524');
      expect(html).toContain('#FFF8F0');
    }

    const thinkingHtml = renderToStaticMarkup(React.createElement(ZenoAvatar, { state: 'thinking' }));
    expect(thinkingHtml).toContain('scaleY(0.62)');
    expect(thinkingHtml).toContain('zeno-ribbon-pulse');

    // Happy maps NAILED IT curved eyes (paths rather than rectangular pills)
    const happyHtml = renderToStaticMarkup(React.createElement(ZenoAvatar, { state: 'happy' }));
    expect(happyHtml).toContain('translateY(-1.5px)');
  });

  it('keeps legacy localStorage, IndexedDB, and Firestore identifiers compatible', () => {
    expect(CONSENT_STORAGE_KEY).toBe('lernheft_dsgvo_consent_v1');

    const root = path.resolve(__dirname, '../..');
    const firebaseCfg = JSON.parse(fs.readFileSync(path.join(root, 'firebase-applet-config.json'), 'utf8'));
    expect(firebaseCfg.firestoreDatabaseId).toBe('lernheft-db');

    const blobStore = fs.readFileSync(path.join(root, 'src/lib/sourceBlobStore.ts'), 'utf8');
    expect(blobStore).toContain('lernheft_source_blobs_v1');

    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    expect(indexHtml).toContain("localStorage.getItem('lernheft_theme')");
    expect(indexHtml).toContain('<title>Zeno');
    expect(indexHtml).toContain('/manifest.webmanifest');

    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/manifest.webmanifest'), 'utf8'));
    expect(manifest.name).toBe('Zeno');
    expect(manifest.short_name).toBe('Zeno');
    expect(manifest.background_color).toBe('#FFF8F0');

    const favicon = fs.readFileSync(path.join(root, 'public/favicon.svg'), 'utf8');
    expect(favicon).toContain('#F06449');
  });
});
