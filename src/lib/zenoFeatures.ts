export type ZenoFeatureId =
  | 'router'
  | 'whiteboard'
  | 'quiz'
  | 'plan'
  | 'socratic'
  | 'spickzettel'
  | 'encyclopedia'
  | 'focus'
  | 'probelek'
  | 'teacherdna';

export interface ZenoFeature {
  id: ZenoFeatureId;
  name: string;
  desc: string;
  minGrade: number;
}

export const FEATURES: ZenoFeature[] = [
  { id: 'router', name: 'Smart Auto-Subject Router', desc: 'Detects subject automatically from your question without manual tags.', minGrade: 1 },
  { id: 'whiteboard', name: 'Whiteboard & Sketch Explainer', desc: 'Warm #FFF8F0 paper canvas that stays light even in dark mode.', minGrade: 1 },
  { id: 'quiz', name: 'Quizzes & Active-Recall Cards', desc: 'Short recall questions and flip flashcards with instant feedback.', minGrade: 3 },
  { id: 'plan', name: 'Study Plan & Daily Flow', desc: 'Calm upcoming exam timeline and daily checklist.', minGrade: 5 },
  { id: 'socratic', name: 'Socratic Step-by-Step Tutor Mode', desc: 'Guides you one hint at a time instead of jumping straight to the answer.', minGrade: 5 },
  { id: 'spickzettel', name: 'A4 Spickzettel Studio', desc: 'Printable one-page formula and summary sheet layout.', minGrade: 7 },
  { id: 'encyclopedia', name: '11-Subject Encyclopedia RAG Citations', desc: 'Cites exact page numbers from the 11 German school encyclopedias.', minGrade: 7 },
  { id: 'focus', name: 'Calm Focus / Pomodoro Timer', desc: 'Distraction-free 15, 25, or 45 minute study blocks.', minGrade: 7 },
  { id: 'probelek', name: 'Probe-LEK Exam Predictor & Rubric Grader', desc: 'Mock exam prompts with realistic German point rubrics.', minGrade: 8 },
  { id: 'teacherdna', name: 'Teacher DNA Pattern Tracker', desc: 'Logs recurring emphasis and deduction traps per class.', minGrade: 9 },
];

export type FeatureOverrides = Partial<Record<ZenoFeatureId, boolean>>;

export function isFeatureEnabled(
  id: ZenoFeatureId,
  grade: number,
  overrides: FeatureOverrides
): boolean {
  if (Object.prototype.hasOwnProperty.call(overrides, id)) {
    return Boolean(overrides[id]);
  }
  const f = FEATURES.find((x) => x.id === id);
  return f ? grade >= f.minGrade : false;
}

export function featureAutoLabel(id: ZenoFeatureId, lang: 'en' | 'de'): string {
  const f = FEATURES.find((x) => x.id === id);
  if (!f) return '';
  if (lang === 'de') {
    return f.minGrade === 1 ? 'Standard: alle Klassen' : `Standard ab Klasse ${f.minGrade}`;
  }
  return f.minGrade === 1 ? 'Default: all grades' : `Default from grade ${f.minGrade}`;
}