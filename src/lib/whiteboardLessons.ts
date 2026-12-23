import React from 'react';
import type { SubjectHub } from '../types/study';

export type WhiteboardLayout = 'landscape' | 'portrait';

export interface WhiteboardLessonStep {
  label: string;
  text: string;
}

export interface WhiteboardLesson {
  id: string;
  subjectId: string;
  title: string;
  steps: WhiteboardLessonStep[];
  renderSvg: (curStep: number, subject: SubjectHub, layout: WhiteboardLayout) => React.ReactNode;
}

export const WB_COPY = {
  en: {
    eyebrow: 'Animated Paper Whiteboard · Step by Step',
    heading: 'Watch, read, and listen step by step.',
    sectionAria: 'Animated Paper Whiteboard',
    topicGroupAria: 'Whiteboard topic switcher',
    stepsGroupAria: 'Whiteboard steps',
    play: 'Play & Explain',
    pause: 'Pause',
    resume: 'Resume',
    next: 'Next Step',
    reset: 'Reset Board',
    voiceOn: 'Voice: ON',
    voiceOff: 'Voice: OFF',
    audioReady: 'Audio Ready',
    speaking: 'Speaking…',
    paused: 'Paused',
    muted: 'Muted',
    textOnly: 'Text only',
    readyPrefix: 'Ready',
    boardAriaPrefix: 'Narrated teaching whiteboard',
  },
  de: {
    eyebrow: 'Animiertes Papier-Whiteboard · Schritt für Schritt',
    heading: 'Ansehen, lesen und Schritt für Schritt verstehen.',
    sectionAria: 'Animiertes Papier-Whiteboard',
    topicGroupAria: 'Whiteboard-Themen wechseln',
    stepsGroupAria: 'Whiteboard-Schritte',
    play: 'Abspielen & erklären',
    pause: 'Pause',
    resume: 'Fortsetzen',
    next: 'Nächster Schritt',
    reset: 'Zurücksetzen',
    voiceOn: 'Stimme: AN',
    voiceOff: 'Stimme: AUS',
    audioReady: 'Ton bereit',
    speaking: 'Spricht…',
    paused: 'Pausiert',
    muted: 'Stumm',
    textOnly: 'Nur Text',
    readyPrefix: 'Bereit',
    boardAriaPrefix: 'Erklärtes Unterrichts-Whiteboard',
  },
} as const;

/**
 * Word-boundary text wrapper for SVG `<text>`/`<tspan>`.
 * Never cuts mid-word unless a single token has no spaces; then prefers splitting
 * at `/` or `-` separators cleanly.
 */
export function wrapSvgText(text: string, maxCharsPerLine: number, maxLines = 4): string[] {
  const cleaned = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [''];

  const rawTokens = cleaned.split(' ');
  const tokens: string[] = [];

  for (const tok of rawTokens) {
    if (tok.length <= maxCharsPerLine) {
      tokens.push(tok);
      continue;
    }
    // Split oversized compound tokens only at safe separators (/, -, ·)
    const parts = tok.split(/([/-])/);
    let buf = '';
    for (const part of parts) {
      if (!part) continue;
      if ((buf + part).length <= maxCharsPerLine) {
        buf += part;
      } else {
        if (buf) tokens.push(buf);
        buf = part;
      }
    }
    if (buf) tokens.push(buf);
  }

  const lines: string[] = [];
  let current = '';

  for (const tok of tokens) {
    const candidate = current ? `${current} ${tok}` : tok;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = tok;
    }
  }
  if (current) lines.push(current);

  if (lines.length <= maxLines) {
    return lines;
  }

  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  if (last.length > maxCharsPerLine - 1) {
    const cut = last.slice(0, Math.max(1, maxCharsPerLine - 1));
    const spaceIdx = cut.lastIndexOf(' ');
    last = spaceIdx > 4 ? cut.slice(0, spaceIdx) : cut;
  }
  kept[maxLines - 1] = `${last.replace(/[,;:·–-]+$/, '')}…`;
  return kept;
}

function renderLines(
  lines: string[],
  x: number,
  startY: number,
  lineHeight: number,
  anchor: 'middle' | 'start' = 'middle'
): React.ReactNode {
  return lines.map((line, i) =>
    React.createElement(
      'tspan',
      {
        key: `${i}-${line}`,
        x,
        y: startY + i * lineHeight,
        textAnchor: anchor,
      },
      line
    )
  );
}

function createPhotosynthesisLesson(isDe: boolean): WhiteboardLesson {
  return {
    id: 'photo',
    subjectId: 'biology',
    title: isDe ? 'Photosynthese' : 'Photosynthesis',
    steps: isDe
      ? [
          {
            label: '1. Sonnenlicht',
            text: 'Schritt eins: Die Sonne liefert die Lichtenergie, mit der die Photosynthese startet.',
          },
          {
            label: '2. Wasser & CO₂',
            text: 'Schritt zwei: Wasser kommt über die Wurzeln, Kohlenstoffdioxid aus der Luft dazu.',
          },
          {
            label: '3. Chloroplast',
            text: 'Schritt drei: Im Chloroplasten fängt das grüne Chlorophyll das Sonnenlicht ein.',
          },
          {
            label: '4. Glukose & O₂',
            text: 'Schritt vier: Dabei entstehen Glukose (Zucker) für die Pflanze und Sauerstoff für die Luft.',
          },
        ]
      : [
          {
            label: '1. Sunlight',
            text: 'Step one: The sun brings the light energy that starts photosynthesis.',
          },
          {
            label: '2. Water & CO₂',
            text: 'Step two: Water from the roots and carbon dioxide from the air enter the leaf.',
          },
          {
            label: '3. Chloroplast',
            text: 'Step three: Inside the chloroplast, green chlorophyll traps sunlight.',
          },
          {
            label: '4. Glucose & O₂',
            text: 'Step four: Out comes glucose sugar for growth and oxygen for us to breathe.',
          },
        ],
    renderSvg: (curStep, _subject, layout) => {
      const sunLabel = isDe ? 'Licht' : 'Light';
      const sunSub = isDe ? '1. Sonne' : '1. sun';
      const inputsSub = isDe ? '2. Wasser + Luft' : '2. water + air';
      const chloroTitle = isDe ? 'Chloroplast' : 'chloroplast';
      const chloroSub1 = isDe ? '3. Chlorophyll' : '3. chlorophyll';
      const chloroSub2 = isDe ? 'fängt Licht' : 'traps light';
      const sugarSub = isDe ? 'Glukose (Zucker)' : 'glucose (sugar)';
      const oxySub = isDe ? '4. Sauerstoff frei' : '4. oxygen released';

      if (layout === 'portrait') {
        return React.createElement(
          React.Fragment,
          null,
          // Step 1: Sun (spacious ellipse y=12..88, x=88..232 so both labels sit well inside with padding)
          React.createElement('ellipse', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
            cx: 160,
            cy: 50,
            rx: 72,
            ry: 38,
            fill: 'var(--red-soft)',
            stroke: 'var(--red)',
            strokeWidth: 2.2,
          }),
          React.createElement(
            'g',
            { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 45, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--ink)' }, sunLabel),
            React.createElement('text', { x: 160, y: 66, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, sunSub)
          ),
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
            d: 'M160 92 L160 120 M153 112 L160 121 L167 112',
            fill: 'none',
            stroke: 'var(--red)',
            strokeWidth: 2.2,
            strokeLinecap: 'round',
          }),
          // Step 2: Inputs
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
            x: 24,
            y: 126,
            width: 272,
            height: 76,
            rx: 12,
            fill: 'var(--paper)',
            stroke: 'var(--ink)',
            strokeWidth: 2.2,
          }),
          React.createElement(
            'g',
            { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 158, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 17, fontWeight: 700, fill: 'var(--ink)' }, '6 H₂O + 6 CO₂'),
            React.createElement('text', { x: 160, y: 182, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, inputsSub)
          ),
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
            d: 'M160 204 L160 238 M153 230 L160 239 L167 230',
            fill: 'none',
            stroke: 'var(--ink)',
            strokeWidth: 2.2,
            strokeLinecap: 'round',
          }),
          // Step 3: Chloroplast oval (generous width for >= 13.5px text)
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
            d: 'M24 310 C50 248 270 248 296 310 C270 372 50 372 24 310 Z',
            fill: 'var(--sage-soft)',
            stroke: 'var(--sage)',
            strokeWidth: 2.5,
          }),
          React.createElement(
            'g',
            { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 296, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--sage)' }, chloroTitle),
            React.createElement('text', { x: 160, y: 318, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--ink)' }, chloroSub1),
            React.createElement('text', { x: 160, y: 337, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, chloroSub2)
          ),
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
            d: 'M160 374 L160 408 M153 400 L160 409 L167 400',
            fill: 'none',
            stroke: 'var(--red)',
            strokeWidth: 2.2,
            strokeLinecap: 'round',
          }),
          // Step 4: Outputs
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
            x: 24,
            y: 414,
            width: 272,
            height: 118,
            rx: 12,
            fill: 'var(--paper)',
            stroke: 'var(--red)',
            strokeWidth: 2.2,
          }),
          React.createElement(
            'g',
            { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 446, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 17, fontWeight: 700, fill: 'var(--red)' }, 'C₆H₁₂O₆'),
            React.createElement('text', { x: 160, y: 467, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, sugarSub),
            React.createElement('text', { x: 160, y: 496, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 17, fontWeight: 700, fill: 'var(--sage)' }, '+ 6 O₂'),
            React.createElement('text', { x: 160, y: 517, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, oxySub)
          )
        );
      }

      // Landscape (tablet & desktop: 680 x 300)
      return React.createElement(
        React.Fragment,
        null,
        // Step 1: Sun
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
          d: 'M54 66 C50 32 108 32 112 66 C116 98 58 98 54 66 Z',
          fill: 'var(--red-soft)',
          stroke: 'var(--ink)',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
        }),
        React.createElement(
          'g',
          { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
          React.createElement('path', {
            d: 'M83 22 L83 32 M122 66 L133 66 M83 102 L83 112 M34 66 L44 66 M112 38 L120 30',
            stroke: 'var(--red)',
            strokeWidth: 2,
            strokeLinecap: 'round',
          }),
          React.createElement('text', { x: 83, y: 71, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 13.5, fontWeight: 700, fill: 'var(--ink)' }, sunLabel),
          React.createElement('text', { x: 83, y: 130, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 11.5, fill: 'var(--muted)' }, sunSub)
        ),
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
          d: 'M136 78 Q178 92 216 118',
          fill: 'none',
          stroke: 'var(--red)',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
        }),
        // Step 2: Water + CO2
        React.createElement(
          'g',
          { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
          React.createElement('text', { x: 26, y: 196, fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--ink)' }, '6 H₂O + 6 CO₂'),
          React.createElement('path', { d: 'M24 205 Q84 207 146 204', fill: 'none', stroke: 'var(--ink)', strokeWidth: 1.6 }),
          React.createElement('text', { x: 26, y: 224, fontFamily: 'ui-monospace, monospace', fontSize: 11.5, fill: 'var(--muted)' }, inputsSub)
        ),
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
          d: 'M154 196 Q186 184 218 166',
          fill: 'none',
          stroke: 'var(--ink)',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
        }),
        // Step 3: Generous Chloroplast oval with clear inner margin for text
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
          d: 'M216 144 C244 50 434 50 462 144 C434 238 244 238 216 144 Z',
          fill: 'var(--sage-soft)',
          stroke: 'var(--sage)',
          strokeWidth: 2.6,
          strokeLinecap: 'round',
        }),
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
          d: 'M246 144 C298 142 380 142 432 144',
          fill: 'none',
          stroke: 'var(--sage)',
          strokeWidth: 1.3,
          strokeOpacity: 0.45,
          strokeLinecap: 'round',
        }),
        React.createElement(
          'g',
          { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
          React.createElement('text', { x: 339, y: 122, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--sage)' }, chloroTitle),
          React.createElement('text', { x: 339, y: 166, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 12, fill: 'var(--ink)' }, chloroSub1),
          React.createElement('text', { x: 339, y: 183, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 12, fill: 'var(--muted)' }, chloroSub2)
        ),
        // Step 4: Output arrow & products
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
          d: 'M468 144 L512 144 M502 136 L514 144 L502 152',
          fill: 'none',
          stroke: 'var(--red)',
          strokeWidth: 2.3,
          strokeLinecap: 'round',
        }),
        React.createElement(
          'g',
          { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
          React.createElement('text', { x: 526, y: 122, fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--red)' }, 'C₆H₁₂O₆'),
          React.createElement('text', { x: 526, y: 140, fontFamily: 'ui-monospace, monospace', fontSize: 11.5, fill: 'var(--muted)' }, sugarSub),
          React.createElement('text', { x: 526, y: 176, fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--sage)' }, '+ 6 O₂'),
          React.createElement('text', { x: 526, y: 194, fontFamily: 'ui-monospace, monospace', fontSize: 11.5, fill: 'var(--muted)' }, oxySub)
        )
      );
    },
  };
}

function createForcesLesson(isDe: boolean): WhiteboardLesson {
  return {
    id: 'force',
    subjectId: 'physics',
    title: isDe ? 'Kräfte (F = m · a)' : 'Forces (F = m · a)',
    steps: isDe
      ? [
          {
            label: '1. Untergrund',
            text: 'Schritt eins: Ich zeichne eine glatte Fläche, auf der die Kiste gleiten kann.',
          },
          {
            label: '2. Masse (m)',
            text: 'Schritt zwei: Ich skizziere eine Kiste mit einer Masse von zwei Kilogramm.',
          },
          {
            label: '3. Schubkraft (F)',
            text: 'Schritt drei: Ein roter Kraftpfeil von sechs Newton drückt von links.',
          },
          {
            label: '4. Beschleunigung (a)',
            text: 'Schritt vier: Sechs Newton geteilt durch zwei Kilogramm ergibt drei Meter pro Sekunde zum Quadrat.',
          },
        ]
      : [
          {
            label: '1. Surface',
            text: 'Step one: I draw a smooth floor where our box can slide.',
          },
          {
            label: '2. Mass (m)',
            text: 'Step two: I sketch a box with a mass of two kilograms.',
          },
          {
            label: '3. Push Force (F)',
            text: 'Step three: I draw a red push arrow of six Newtons from the left.',
          },
          {
            label: '4. Acceleration (a)',
            text: 'Step four: Dividing six Newtons by two kilograms gives three meters per second squared.',
          },
        ],
    renderSvg: (curStep, _subject, layout) => {
      const floorLbl = isDe ? '1. Glatte Fläche' : '1. Smooth floor surface';
      const massLbl = isDe ? 'Masse (m)' : 'Mass (m)';
      const forceLbl = isDe ? 'Kraft (F = 6 N)' : 'Force (F = 6 N)';
      const accelLbl = 'a = 3 m/s²';

      if (layout === 'portrait') {
        return React.createElement(
          React.Fragment,
          null,
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
            x: 24, y: 20, width: 272, height: 74, rx: 10,
            fill: 'var(--paper)', stroke: 'var(--ink)', strokeWidth: 2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
            React.createElement('line', { x1: 48, y1: 66, x2: 272, y2: 66, stroke: 'var(--muted)', strokeWidth: 3 }),
            React.createElement('text', { x: 160, y: 48, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15, fontWeight: 700, fill: 'var(--ink)' }, floorLbl)
          ),
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
            x: 68, y: 128, width: 184, height: 92, rx: 8,
            fill: 'var(--slate-soft)', stroke: 'var(--slate)', strokeWidth: 2.6,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 168, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 16.5, fontWeight: 700, fill: 'var(--slate)' }, massLbl),
            React.createElement('text', { x: 160, y: 194, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 15, fill: 'var(--ink)' }, '2 kg')
          ),
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
            x: 24, y: 256, width: 272, height: 90, rx: 10,
            fill: 'var(--red-soft)', stroke: 'var(--red)', strokeWidth: 2.2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 290, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--red)' }, forceLbl),
            React.createElement('line', { x1: 72, y1: 318, x2: 230, y2: 318, stroke: 'var(--red)', strokeWidth: 4, strokeLinecap: 'round' }),
            React.createElement('polygon', { points: '248,318 228,308 228,328', fill: 'var(--red)' })
          ),
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
            x: 24, y: 382, width: 272, height: 118, rx: 10,
            fill: 'var(--sage-soft)', stroke: 'var(--sage)', strokeWidth: 2.2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 422, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 16.5, fontWeight: 700, fill: 'var(--sage)' }, accelLbl),
            React.createElement('text', { x: 160, y: 454, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 15, fontWeight: 700, fill: 'var(--ink)' }, 'F = m · a  →  a = F / m'),
            React.createElement('text', { x: 160, y: 479, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, '6 N / 2 kg = 3 m/s²')
          )
        );
      }

      return React.createElement(
        React.Fragment,
        null,
        React.createElement('g', { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
          React.createElement('line', { x1: 48, y1: 204, x2: 632, y2: 204, stroke: 'var(--muted)', strokeWidth: 2.6 }),
          React.createElement('text', { x: 340, y: 232, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 12.5, fill: 'var(--muted)' }, floorLbl)
        ),
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
          d: 'M228 110 L348 110 L348 202 L228 202 Z',
          fill: 'var(--slate-soft)',
          stroke: 'var(--slate)',
          strokeWidth: 2.8,
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
          React.createElement('text', { x: 288, y: 152, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15, fontWeight: 700, fill: 'var(--slate)' }, massLbl),
          React.createElement('text', { x: 288, y: 174, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13, fill: 'var(--ink)' }, '2 kg')
        ),
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
          d: 'M86 156 L210 156',
          fill: 'none',
          stroke: 'var(--red)',
          strokeWidth: 4.5,
          strokeLinecap: 'round',
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
          React.createElement('polygon', { points: '220,156 202,146 202,166', fill: 'var(--red)' }),
          React.createElement('text', { x: 146, y: 136, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 700, fill: 'var(--red)' }, forceLbl)
        ),
        React.createElement('line', {
          className: `wb-dashed-stroke ${curStep >= 4 ? 'drawn' : ''}`,
          x1: 364,
          y1: 156,
          x2: 500,
          y2: 156,
          stroke: 'var(--sage)',
          strokeWidth: 4,
          strokeLinecap: 'round',
          strokeDasharray: '8 6',
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
          React.createElement('polygon', { points: '512,156 494,146 494,166', fill: 'var(--sage)' }),
          React.createElement('text', { x: 436, y: 136, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 700, fill: 'var(--sage)' }, accelLbl),
          React.createElement('text', { x: 586, y: 161, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, fill: 'var(--ink)' }, 'F = m · a')
        )
      );
    },
  };
}

function createLinearFunctionLesson(isDe: boolean): WhiteboardLesson {
  return {
    id: 'linear-fn',
    subjectId: 'math',
    title: isDe ? 'Lineare Funktionen' : 'Linear Functions',
    steps: isDe
      ? [
          {
            label: '1. Koordinatensystem',
            text: 'Schritt eins: Wir zeichnen die x-Achse und die y-Achse mit Ursprung (0 | 0).',
          },
          {
            label: '2. Startwert (n)',
            text: 'Schritt zwei: Der y-Achsenabschnitt n = 1 liegt direkt auf der y-Achse beim Punkt (0 | 1).',
          },
          {
            label: '3. Steigungsdreieck (m)',
            text: 'Schritt drei: Für die Steigung m = 2 gehen wir 1 nach rechts und 2 nach oben.',
          },
          {
            label: '4. Gerade & Gleichung',
            text: 'Schritt vier: Beide Punkte verbinden ergibt die Gerade f(x) = 2 · x + 1.',
          },
        ]
      : [
          {
            label: '1. Axes',
            text: 'Step one: Draw the horizontal x-axis and vertical y-axis meeting at origin (0 | 0).',
          },
          {
            label: '2. y-Intercept (n)',
            text: 'Step two: Mark the starting point n = 1 directly on the y-axis at (0 | 1).',
          },
          {
            label: '3. Slope Triangle (m)',
            text: 'Step three: With slope m = 2, step 1 unit right and 2 units up.',
          },
          {
            label: '4. Line Equation',
            text: 'Step four: Connect the points to get the straight line f(x) = 2 · x + 1.',
          },
        ],
    renderSvg: (curStep, _subject, layout) => {
      const interceptLbl = isDe ? 'y-Achsenabschnitt n = 1' : 'y-intercept n = 1';
      const slopeLbl = isDe ? 'Steigung m = Δy / Δx = 2' : 'slope m = Δy / Δx = 2';
      const eqLbl = 'f(x) = 2 · x + 1';

      if (layout === 'portrait') {
        return React.createElement(
          React.Fragment,
          null,
          // Step 1: Coordinate grid box
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
            x: 18, y: 18, width: 284, height: 266, rx: 12,
            fill: 'var(--paper)', stroke: 'var(--border-strong)', strokeWidth: 2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
            React.createElement('line', { x1: 42, y1: 214, x2: 276, y2: 214, stroke: 'var(--ink)', strokeWidth: 2.2 }),
            React.createElement('line', { x1: 112, y1: 262, x2: 112, y2: 40, stroke: 'var(--ink)', strokeWidth: 2.2 }),
            React.createElement('text', { x: 282, y: 219, fontFamily: 'ui-monospace, monospace', fontSize: 14, fill: 'var(--ink)' }, 'x'),
            React.createElement('text', { x: 108, y: 34, textAnchor: 'end', fontFamily: 'ui-monospace, monospace', fontSize: 14, fill: 'var(--ink)' }, 'y'),
            React.createElement('text', { x: 104, y: 232, textAnchor: 'end', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, '0')
          ),
          // Step 2: Intercept point
          React.createElement('g', { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
            React.createElement('circle', { cx: 112, cy: 174, r: 6.5, fill: 'var(--red)' }),
            React.createElement('text', { x: 124, y: 179, fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fontWeight: 700, fill: 'var(--red)' }, '(0 | 1)')
          ),
          // Step 3: Slope triangle
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
            d: 'M112 174 L172 174 L172 94',
            fill: 'none',
            stroke: 'var(--sage)',
            strokeWidth: 2.8,
            strokeLinecap: 'round',
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
            React.createElement('text', { x: 142, y: 194, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--sage)' }, '+1'),
            React.createElement('text', { x: 184, y: 139, fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--sage)' }, '+2'),
            React.createElement('circle', { cx: 172, cy: 94, r: 5.5, fill: 'var(--sage)' })
          ),
          // Step 4: Full line
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
            d: 'M58 246 L216 36',
            fill: 'none',
            stroke: 'var(--slate)',
            strokeWidth: 3.2,
            strokeLinecap: 'round',
          }),
          // Summary step cards below
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
            x: 18, y: 306, width: 284, height: 64, rx: 10,
            fill: 'var(--red-soft)', fillOpacity: curStep >= 2 ? 1 : 0, stroke: 'var(--red)', strokeWidth: 2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 344, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15, fontWeight: 700, fill: 'var(--red)' }, interceptLbl)
          ),
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
            x: 18, y: 386, width: 284, height: 64, rx: 10,
            fill: 'var(--sage-soft)', fillOpacity: curStep >= 3 ? 1 : 0, stroke: 'var(--sage)', strokeWidth: 2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 424, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15, fontWeight: 700, fill: 'var(--sage)' }, slopeLbl)
          ),
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
            x: 18, y: 466, width: 284, height: 70, rx: 10,
            fill: 'var(--slate-soft)', fillOpacity: curStep >= 4 ? 1 : 0, stroke: 'var(--slate)', strokeWidth: 2.2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 507, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 16.5, fontWeight: 700, fill: 'var(--ink)' }, eqLbl)
          )
        );
      }

      // Landscape (680 x 300)
      return React.createElement(
        React.Fragment,
        null,
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
          d: 'M72 232 L320 232 M162 272 L162 38',
          fill: 'none',
          stroke: 'var(--ink)',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
          React.createElement('text', { x: 328, y: 237, fontFamily: 'ui-monospace, monospace', fontSize: 13, fill: 'var(--ink)' }, 'x'),
          React.createElement('text', { x: 154, y: 34, textAnchor: 'end', fontFamily: 'ui-monospace, monospace', fontSize: 13, fill: 'var(--ink)' }, 'y'),
          React.createElement('text', { x: 152, y: 250, textAnchor: 'end', fontFamily: 'ui-monospace, monospace', fontSize: 11.5, fill: 'var(--muted)' }, '0')
        ),
        // Step 2: Intercept point
        React.createElement('g', { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
          React.createElement('circle', { cx: 162, cy: 186, r: 6, fill: 'var(--red)' }),
          React.createElement('text', { x: 148, y: 183, textAnchor: 'end', fontFamily: 'ui-monospace, monospace', fontSize: 12, fontWeight: 700, fill: 'var(--red)' }, 'n = 1'),
          React.createElement('rect', { x: 372, y: 42, width: 278, height: 56, rx: 10, fill: 'var(--red-soft)', stroke: 'var(--red)', strokeWidth: 2 }),
          React.createElement('text', { x: 511, y: 75, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 700, fill: 'var(--red)' }, interceptLbl)
        ),
        // Step 3: Slope triangle
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
          d: 'M162 186 L222 186 L222 94',
          fill: 'none',
          stroke: 'var(--sage)',
          strokeWidth: 2.8,
          strokeLinecap: 'round',
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
          React.createElement('text', { x: 192, y: 204, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 12, fill: 'var(--sage)' }, 'Δx = 1'),
          React.createElement('text', { x: 232, y: 144, fontFamily: 'ui-monospace, monospace', fontSize: 12, fill: 'var(--sage)' }, 'Δy = 2'),
          React.createElement('circle', { cx: 222, cy: 94, r: 5.5, fill: 'var(--sage)' }),
          React.createElement('rect', { x: 372, y: 118, width: 278, height: 56, rx: 10, fill: 'var(--sage-soft)', stroke: 'var(--sage)', strokeWidth: 2 }),
          React.createElement('text', { x: 511, y: 151, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 700, fill: 'var(--sage)' }, slopeLbl)
        ),
        // Step 4: Full line
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
          d: 'M116 256 L262 34',
          fill: 'none',
          stroke: 'var(--slate)',
          strokeWidth: 3.2,
          strokeLinecap: 'round',
        }),
        React.createElement('rect', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
          x: 372, y: 194, width: 278, height: 64, rx: 10,
          fill: 'var(--slate-soft)', stroke: 'var(--slate)', strokeWidth: 2.2,
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
          React.createElement('text', { x: 511, y: 232, textAnchor: 'middle', fontFamily: 'ui-monospace, monospace', fontSize: 16.5, fontWeight: 700, fill: 'var(--ink)' }, eqLbl)
        )
      );
    },
  };
}

function createSubjectNotesLesson(subject: SubjectHub, isDe: boolean): WhiteboardLesson {
  const displayName = isDe ? subject.germanName : subject.name;
  const formula =
    subject.sources[0]?.pages[0]?.formulas?.[0] ||
    (isDe ? 'Kernregel + exakte Einheiten' : 'Core rule + exact units');
  const term = subject.flashcards[0]?.fachbegriffe?.[0] || subject.unitName;
  const trap = isDe
    ? subject.trapAlerts[0]?.counterMoveDe ||
      'Einheiten prüfen und einen vollständigen Antwortsatz schreiben.'
    : subject.trapAlerts[0]?.counterMoveEn ||
      'Check units and write one complete concluding sentence.';

  const box1Title = isDe ? '1. Gegeben & Ziel' : '1. Given / Goal';
  const box2Title = isDe ? '2. Kernregel' : '2. Core Rule';
  const box3Title = isDe ? '3. Fachbegriff' : '3. Key Term';
  const box4Title = isDe ? '4. Prüfungs-Check' : '4. Exam Check';

  return {
    id: `subject-${subject.id}`,
    subjectId: subject.id,
    title: isDe ? `${subject.germanName}-Notizen` : `${subject.name} Notes`,
    steps: isDe
      ? [
          {
            label: '1. Gegeben & Ziel',
            text: `Schritt eins: Schreibe auf, was für ${displayName} (${subject.unitName}) gegeben und gesucht ist.`,
          },
          {
            label: '2. Kernregel',
            text: `Schritt zwei: Notiere die zentrale Formel oder Regel: ${formula}.`,
          },
          {
            label: '3. Fachbegriff',
            text: `Schritt drei: Verankere deine Antwort mit dem Fachbegriff ${term}.`,
          },
          {
            label: '4. Prüfungs-Check',
            text: `Schritt vier: Vermeide typische Punktverluste. ${trap}`,
          },
        ]
      : [
          {
            label: '1. Given & Goal',
            text: `Step one: Write what is given and wanted for ${displayName} (${subject.unitName}).`,
          },
          {
            label: '2. Core Rule',
            text: `Step two: Note the grounded formula or rule: ${formula}.`,
          },
          {
            label: '3. Key Term',
            text: `Step three: Anchor the explanation with the class term ${term}.`,
          },
          {
            label: '4. Exam Check',
            text: `Step four: Avoid losing half points. ${trap}`,
          },
        ],
    renderSvg: (curStep, _subject, layout) => {
      if (layout === 'portrait') {
        const p1Lines = wrapSvgText(displayName, 24, 2);
        const p2Lines = wrapSvgText(formula, 26, 3);
        const p3Lines = wrapSvgText(term, 24, 3);
        const p4Lines = wrapSvgText(trap, 28, 4);

        return React.createElement(
          React.Fragment,
          null,
          // Card 1
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
            x: 16, y: 14, width: 288, height: 102, rx: 10,
            fill: 'var(--paper)', stroke: 'var(--ink)', strokeWidth: 2.2,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 40, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15.5, fontWeight: 700, fill: 'var(--ink)' }, box1Title),
            React.createElement('text', { fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--muted)' }, renderLines(p1Lines, 160, 68, 18))
          ),
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
            d: 'M160 118 L160 138 M154 132 L160 139 L166 132',
            fill: 'none', stroke: 'var(--slate)', strokeWidth: 2, strokeLinecap: 'round',
          }),
          // Card 2
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
            x: 16, y: 142, width: 288, height: 118, rx: 10,
            fill: 'var(--paper)', stroke: 'var(--slate)', strokeWidth: 2.4,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 168, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15.5, fontWeight: 700, fill: 'var(--slate)' }, box2Title),
            React.createElement('text', { fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--ink)' }, renderLines(p2Lines, 160, 196, 18))
          ),
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
            d: 'M160 262 L160 282 M154 276 L160 283 L166 276',
            fill: 'none', stroke: 'var(--sage)', strokeWidth: 2, strokeLinecap: 'round',
          }),
          // Card 3
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
            x: 16, y: 286, width: 288, height: 106, rx: 10,
            fill: 'var(--sage-soft)', stroke: 'var(--sage)', strokeWidth: 2.4,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 312, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15.5, fontWeight: 700, fill: 'var(--sage)' }, box3Title),
            React.createElement('text', { fontFamily: 'ui-monospace, monospace', fontSize: 13.5, fill: 'var(--ink)' }, renderLines(p3Lines, 160, 340, 18))
          ),
          React.createElement('path', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
            d: 'M160 394 L160 414 M154 408 L160 415 L166 408',
            fill: 'none', stroke: 'var(--red)', strokeWidth: 2, strokeLinecap: 'round',
          }),
          // Card 4 (red border completely drawn via pathLength=1)
          React.createElement('rect', {
            pathLength: 1,
            className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
            x: 16, y: 418, width: 288, height: 128, rx: 10,
            fill: 'var(--red-soft)', stroke: 'var(--red)', strokeWidth: 2.4,
          }),
          React.createElement('g', { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
            React.createElement('text', { x: 160, y: 444, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 15.5, fontWeight: 700, fill: 'var(--red)' }, box4Title),
            React.createElement('text', { fontFamily: 'Georgia, serif', fontSize: 13.5, fill: 'var(--ink)' }, renderLines(p4Lines, 160, 470, 18))
          )
        );
      }

      // Landscape (680 x 300) — generous boxes with word-wrapped multi-line text, zero clipping
      const l1Lines = wrapSvgText(displayName, 20, 2);
      const l2Lines = wrapSvgText(formula, 24, 4);
      const l3Lines = wrapSvgText(term, 20, 4);
      const l4Lines = wrapSvgText(trap, 74, 3);

      return React.createElement(
        React.Fragment,
        null,
        // Box 1
        React.createElement('rect', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 1 ? 'drawn' : ''}`,
          x: 20, y: 26, width: 184, height: 130, rx: 10,
          fill: 'var(--paper)', stroke: 'var(--ink)', strokeWidth: 2.2,
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 1 ? 'drawn' : ''}` },
          React.createElement('text', { x: 112, y: 54, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 700, fill: 'var(--ink)' }, box1Title),
          React.createElement('text', { fontFamily: 'ui-monospace, monospace', fontSize: 11.5, fill: 'var(--muted)' }, renderLines(l1Lines, 112, 86, 17))
        ),
        // Connector 1 -> 2
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
          d: 'M208 91 L232 91 M226 86 L233 91 L226 96',
          fill: 'none', stroke: 'var(--slate)', strokeWidth: 2.1, strokeLinecap: 'round',
        }),
        // Box 2
        React.createElement('rect', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 2 ? 'drawn' : ''}`,
          x: 236, y: 26, width: 208, height: 130, rx: 10,
          fill: 'var(--paper)', stroke: 'var(--slate)', strokeWidth: 2.4,
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 2 ? 'drawn' : ''}` },
          React.createElement('text', { x: 340, y: 54, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 700, fill: 'var(--slate)' }, box2Title),
          React.createElement('text', { fontFamily: 'ui-monospace, monospace', fontSize: 11, fill: 'var(--ink)' }, renderLines(l2Lines, 340, 80, 16))
        ),
        // Connector 2 -> 3
        React.createElement('path', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
          d: 'M448 91 L472 91 M466 86 L473 91 L466 96',
          fill: 'none', stroke: 'var(--sage)', strokeWidth: 2.1, strokeLinecap: 'round',
        }),
        // Box 3
        React.createElement('rect', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 3 ? 'drawn' : ''}`,
          x: 476, y: 26, width: 184, height: 130, rx: 10,
          fill: 'var(--sage-soft)', stroke: 'var(--sage)', strokeWidth: 2.4,
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 3 ? 'drawn' : ''}` },
          React.createElement('text', { x: 568, y: 54, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 700, fill: 'var(--sage)' }, box3Title),
          React.createElement('text', { fontFamily: 'ui-monospace, monospace', fontSize: 11, fill: 'var(--ink)' }, renderLines(l3Lines, 568, 82, 16))
        ),
        // Box 4 — full stroke guaranteed via pathLength={1}
        React.createElement('rect', {
          pathLength: 1,
          className: `wb-stroke ${curStep >= 4 ? 'drawn' : ''}`,
          x: 20, y: 180, width: 640, height: 98, rx: 10,
          fill: 'var(--red-soft)', stroke: 'var(--red)', strokeWidth: 2.2,
        }),
        React.createElement('g', { className: `wb-lbl ${curStep >= 4 ? 'drawn' : ''}` },
          React.createElement('text', { x: 340, y: 206, textAnchor: 'middle', fontFamily: 'Georgia, serif', fontSize: 13.5, fontWeight: 700, fill: 'var(--red)' }, box4Title),
          React.createElement('text', { fontFamily: 'Georgia, serif', fontSize: 12.5, fill: 'var(--ink)' }, renderLines(l4Lines, 340, 229, 17))
        )
      );
    },
  };
}

/**
 * Strictly subject-isolated Whiteboard lessons:
 * - Biology: Photosynthesis + Biology Notes
 * - Physics: Forces (F = m · a) + Physics Notes
 * - Math: Linear Functions (f(x) = m · x + n) + Math Notes
 * - All other subjects: dedicated Subject Notes board only (zero cross-subject leakage)
 */
export function getLessonsForSubject(subject: SubjectHub, isDe: boolean): WhiteboardLesson[] {
  const notesLesson = createSubjectNotesLesson(subject, isDe);
  switch (subject.id) {
    case 'biology':
      return [createPhotosynthesisLesson(isDe), notesLesson];
    case 'physics':
      return [createForcesLesson(isDe), notesLesson];
    case 'math':
      return [createLinearFunctionLesson(isDe), notesLesson];
    default:
      return [notesLesson];
  }
}
