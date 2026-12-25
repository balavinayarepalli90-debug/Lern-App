import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ZenoLogo } from '@/components/brand/ZenoLogo';
import { ZenoAvatar, type ZenoAvatarState } from '@/components/brand/ZenoAvatar';
import { CONSENT_STORAGE_KEY } from '@/lib/consentGate';

describe('Zeno rebrand components, assets, and storage compatibility', () => {
  it('renders ZenoLogo icon and wordmark from brand webp assets', () => {
    const iconHtml = renderToStaticMarkup(React.createElement(ZenoLogo, { variant: 'icon', size: 28 }));
    expect(iconHtml).toContain('/assets/zeno/zeno-logo-light.webp');
    expect(iconHtml).toContain('/assets/zeno/zeno-logo-dark.webp');
    expect(iconHtml).not.toContain('>Zeno<');

    const wordmarkHtml = renderToStaticMarkup(React.createElement(ZenoLogo, { variant: 'wordmark', size: 28 }));
    expect(wordmarkHtml).toContain('/assets/zeno/zeno-logo-light.webp');
    expect(wordmarkHtml).toContain('Zeno');
  });

  it('renders ZenoAvatar states with watermark-free StudyPal inline SVG poses', () => {
    const states: Array<{ state: ZenoAvatarState; poseClass: string }> = [
      { state: 'idle', poseClass: 'pose-peeking' },
      { state: 'thinking', poseClass: 'pose-thinking' },
      { state: 'happy', poseClass: 'pose-celebrating' },
      { state: 'hint', poseClass: 'pose-reading' },
      { state: 'error', poseClass: 'pose-thinking' },
    ];

    for (const { state, poseClass } of states) {
      const html = renderToStaticMarkup(React.createElement(ZenoAvatar, { size: 32, state }));
      expect(html).toContain(`data-zeno-avatar-state="${state}"`);
      expect(html).toContain('study-pal-svg');
      expect(html).toContain(poseClass);
      expect(html).not.toContain('zeno-pose-');
      expect(html).not.toContain('zeno-squircle-avatar');
    }
  });

  it('ships all six core brand assets under public/assets/zeno', () => {
    const root = path.resolve(__dirname, '../..');
    const dir = path.join(root, 'public/assets/zeno');
    const required = [
      'zeno-logo-light.webp',
      'zeno-logo-dark.webp',
      'zeno-squircle-avatar.webp',
      'zeno-fullbody.webp',
      'zeno-4pose-sheet.webp',
      'zeno-fox-emblem.webp',
    ];
    for (const name of required) {
      expect(fs.existsSync(path.join(dir, name))).toBe(true);
    }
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
