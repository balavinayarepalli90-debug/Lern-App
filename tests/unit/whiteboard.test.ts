import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '@/data/seedData';
import { WB_COPY, getLessonsForSubject, wrapSvgText } from '@/lib/whiteboardLessons';

describe('Whiteboard subject isolation, text wrapping, and DE localization', () => {
  const seed = createInitialAppState();
  const byId = (id: string) => seed.subjects.find((s) => s.id === id)!;

  it('isolates lessons strictly per subject', () => {
    const mathLessons = getLessonsForSubject(byId('math'), false);
    expect(mathLessons.map((l) => l.id)).not.toContain('photo');
    expect(mathLessons[0].id).toBe('linear-fn');
    expect(mathLessons[1].id).toBe('subject-math');

    const bioLessons = getLessonsForSubject(byId('biology'), false);
    expect(bioLessons[0].id).toBe('photo');
    expect(bioLessons[1].id).toBe('subject-biology');

    const phyLessons = getLessonsForSubject(byId('physics'), false);
    expect(phyLessons[0].id).toBe('force');
    expect(phyLessons[1].id).toBe('subject-physics');

    const gerLessons = getLessonsForSubject(byId('german'), true);
    expect(gerLessons).toHaveLength(1);
    expect(gerLessons[0].id).toBe('subject-german');
  });

  it('wraps Biology formula and key term cleanly without cutting mid-word', () => {
    const formula = 'Fettnachweis: Fett füllt Lücken zwischen Papierfasern';
    const lines = wrapSvgText(formula, 24, 4);
    expect(lines.join(' ')).toBe(formula);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(24);
    }

    const term = 'Skizze (Lineal/Bleistift)';
    const termLines = wrapSvgText(term, 20, 4);
    expect(termLines.join('').replace(/\s+/g, '')).toBe(term.replace(/\s+/g, ''));
    expect(termLines.join(' ')).not.toContain('Bleis ');
  });

  it('provides natural German copy for Whiteboard chrome and all lessons', () => {
    expect(WB_COPY.de.play).not.toBe(WB_COPY.en.play);
    expect(WB_COPY.de.next).not.toBe(WB_COPY.en.next);
    expect(WB_COPY.de.reset).not.toBe(WB_COPY.en.reset);
    expect(WB_COPY.de.voiceOn).not.toBe(WB_COPY.en.voiceOn);
    expect(WB_COPY.de.heading).not.toBe(WB_COPY.en.heading);
    expect(WB_COPY.de.pause).toBe('Pause');
    expect(WB_COPY.de.resume).toBe('Fortsetzen');

    for (const subj of seed.subjects) {
      const deLessons = getLessonsForSubject(subj, true);
      const enLessons = getLessonsForSubject(subj, false);
      expect(deLessons.length).toBe(enLessons.length);
      deLessons.forEach((lesson, idx) => {
        expect(lesson.title.length).toBeGreaterThan(2);
        expect(lesson.steps.length).toBe(4);
        lesson.steps.forEach((step, sIdx) => {
          expect(step.label.length).toBeGreaterThan(2);
          expect(step.text.length).toBeGreaterThan(10);
          expect(step.text).not.toBe(enLessons[idx].steps[sIdx].text);
        });
      });
    }
  });

  it('keeps phone Photosynthesis Light labels comfortably inside the Light ellipse (RL-R3-P1-03)', () => {
    const bio = byId('biology');
    for (const isDe of [false, true]) {
      const photo = getLessonsForSubject(bio, isDe)[0];
      const tree = photo.renderSvg(1, bio, 'portrait') as { props: { children: Array<{ type: string; props: Record<string, any> }> } };
      const children = tree.props.children;
      const lightEllipse = children.find((el) => el?.type === 'ellipse');
      expect(lightEllipse).toBeDefined();
      const { cy, ry, rx } = lightEllipse!.props;
      const bottomY = cy + ry;
      const topY = cy - ry;

      const labelGroup = children.find((el) => el?.type === 'g');
      const texts = labelGroup!.props.children as Array<{ props: { y: number; fontSize: number; children: string } }>;
      expect(texts).toHaveLength(2);
      // Both labels must sit strictly inside the ellipse with generous padding
      expect(texts[0].props.y - texts[0].props.fontSize).toBeGreaterThanOrEqual(topY + 8);
      expect(texts[1].props.y + 4).toBeLessThanOrEqual(bottomY - 12);
      expect(rx).toBeGreaterThanOrEqual(68);
    }
  });
});
