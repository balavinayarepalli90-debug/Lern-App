import { describe, expect, it } from 'vitest';
import { classifyCoverage, shouldOfferGapCard } from '@/lib/coverage';
import {
  addGap,
  autoAddSources,
  detectGaps,
  evaluateAllowlist,
  markStaleIfTeacherCovers,
  previewGap,
  skipGap,
} from '@/lib/gapRules';
import { canMutateTeacherDna, originWeight, preferredWording, rankSources } from '@/lib/sourceRank';
import { PHOTOSYNTHESE_NOTES, ZELLATMUNG, ZELLATMUNG_TEACHER_NOTES } from '@/data/conceptMaps';
import type { SourceRecord } from '@/types/sources';

const teacher: SourceRecord[] = [
  { id: 'bio-1', subject: 'Biology', title: 'Photosynthese', origin: 'teacher', excerpt: PHOTOSYNTHESE_NOTES },
];

const trusted = {
  sourceId: 'gap-bio-zellatmung-01',
  title: 'Zellatmung basics',
  url: 'https://www.khanacademy.org/science/biology/zellatmung',
  provider: 'Khan Academy',
  gradeBand: '8',
  whyItHelpsGrade: 'Vergleich tasks pair this with Photosynthese.',
  hasAuthor: true,
};

describe('F101 source-gap rules', () => {
  it('classifies the four coverage states', () => {
    expect(classifyCoverage('no matching topic here', ZELLATMUNG)).toBe('missing');
    expect(classifyCoverage('The heading Zellatmung appears once.', ZELLATMUNG)).toBe('mentioned');
    expect(classifyCoverage(ZELLATMUNG_TEACHER_NOTES, ZELLATMUNG)).toBe('explained');
    expect(classifyCoverage(ZELLATMUNG_TEACHER_NOTES, ZELLATMUNG, true)).toBe('practiced');
    expect(shouldOfferGapCard('explained')).toBe(false);
    expect(shouldOfferGapCard('missing')).toBe(true);
  });

  it('honors a locked Lernzettel list', () => {
    const result = detectGaps({
      teacherSources: teacher,
      notesText: PHOTOSYNTHESE_NOTES,
      concept: ZELLATMUNG,
      lockedTopics: ['Photosynthese', 'Chloroplast'],
      candidates: [trusted],
    });
    expect(result.outsideLockedList).toBe(true);
    expect(result.quietReason).toBe('not_on_teacher_list');
    expect(result.visibleCard).toBeNull();
  });

  it('rejects untrusted URLs on the 4-tier allowlist', () => {
    expect(evaluateAllowlist({ url: 'https://random-seo-blog.example/post', gradeBand: '8', hasAuthor: true }).allowed).toBe(false);
    expect(evaluateAllowlist({ url: 'https://forum.example/thread', gradeBand: '8' }).status).toBe('rejected_untrusted');
    expect(evaluateAllowlist({ url: 'https://www.khanacademy.org/science', gradeBand: 'university' }).reason).toBe('grade_band');
    expect(evaluateAllowlist({ url: 'https://bildungsserver.berlin-brandenburg.de/bio', gradeBand: '8', hasAuthor: true }).tier).toBe(1);
    expect(evaluateAllowlist({ url: 'https://www.leifiphysik.de/mechanik', gradeBand: '8', hasAuthor: true }).tier).toBe(2);
    expect(evaluateAllowlist({ url: 'https://www.klett.de/bio', gradeBand: '8', hasAuthor: true }).tier).toBe(3);
    expect(evaluateAllowlist({ url: 'https://lernheft.local/note', gradeBand: '8', hasAuthor: true }).tier).toBe(4);
  });

  it('shows at most 3 pending suggestions, one visible card, and never auto-adds', () => {
    const result = detectGaps({
      teacherSources: teacher,
      notesText: PHOTOSYNTHESE_NOTES,
      concept: ZELLATMUNG,
      candidates: [1, 2, 3, 4].map((n) => ({ ...trusted, sourceId: `gap-${n}` })),
    });
    expect(result.pending).toHaveLength(3);
    expect(result.visibleCard?.sourceId).toBe('gap-1');
    expect(autoAddSources(result.pending)).toEqual([]);
    const preview = previewGap(result.pending);
    expect(preview.sourceCountDelta).toBe(0);
  });

  it('marks a gap stale when a teacher upload covers it', () => {
    const detected = detectGaps({
      teacherSources: teacher,
      notesText: PHOTOSYNTHESE_NOTES,
      concept: ZELLATMUNG,
      candidates: [trusted],
    });
    const added = addGap(detected.pending, trusted.sourceId);
    const stale = markStaleIfTeacherCovers(added, ZELLATMUNG_TEACHER_NOTES, ZELLATMUNG);
    expect(stale[0].status).toBe('stale');
  });

  it('enforces origin weights and Teacher DNA guard', () => {
    expect(originWeight('teacher')).toBeGreaterThan(originWeight('classmate'));
    expect(originWeight('classmate')).toBeGreaterThan(originWeight('student_note'));
    expect(originWeight('student_note')).toBeGreaterThan(originWeight('ai_added'));
    expect(originWeight('teacher')).toBe(1);
    expect(originWeight('classmate')).toBe(0.6);
    expect(originWeight('student_note')).toBe(0.4);
    expect(originWeight('ai_added')).toBe(0.35);
    expect(canMutateTeacherDna('ai_added')).toBe(false);
    expect(canMutateTeacherDna('classmate')).toBe(false);
    expect(preferredWording('Mitochondrium', 'mitochondria')).toBe('Mitochondrium');
    const ranked = rankSources([
      { id: 'a', subject: 'Biology', title: 'AI', origin: 'ai_added', excerpt: '' },
      { id: 't', subject: 'Biology', title: 'Teacher', origin: 'teacher', excerpt: '' },
    ]);
    expect(ranked[0].origin).toBe('teacher');
  });

  it('stays quiet in Strict Exam Mode, empty notebooks, and after two skips', () => {
    expect(
      detectGaps({
        teacherSources: teacher,
        notesText: PHOTOSYNTHESE_NOTES,
        concept: ZELLATMUNG,
        examMode: true,
        candidates: [trusted],
      }).quietReason,
    ).toBe('strict_exam_mode');
    expect(
      detectGaps({
        teacherSources: [],
        notesText: '',
        concept: ZELLATMUNG,
        candidates: [trusted],
      }).quietReason,
    ).toBe('empty_notebook');
    expect(
      detectGaps({
        teacherSources: teacher,
        notesText: PHOTOSYNTHESE_NOTES,
        concept: ZELLATMUNG,
        skipCount: 2,
        candidates: [trusted],
      }).quietReason,
    ).toBe('double_skip');
    expect(skipGap(detectGaps({ teacherSources: teacher, notesText: PHOTOSYNTHESE_NOTES, concept: ZELLATMUNG, candidates: [trusted] }).pending, trusted.sourceId)[0].status).toBe('skipped');
  });
});
