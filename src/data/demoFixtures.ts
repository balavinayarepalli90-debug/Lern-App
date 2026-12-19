import type { ChatMessage, ChatThread, SourceCitation, SubjectCode, UnderlineSpan } from '../types/chat';
import type { ClassTask, TimetableSlot } from '../types/timetable';

function cite(sourceId: string, label: string, page?: number): SourceCitation {
  return { sourceId, label, kind: 'teacher_source', page, verified: true };
}

function mark(
  beatId: string,
  haystack: string,
  needle: string,
  kind: UnderlineSpan['kind'],
  reason: string,
  extra?: Partial<UnderlineSpan>,
): UnderlineSpan {
  const start = haystack.indexOf(needle);
  return {
    id: `${beatId}-${needle}`,
    target: extra?.target ?? 'tutor',
    beatId,
    start: Math.max(0, start),
    end: Math.max(0, start) + needle.length,
    text: needle,
    kind,
    reason,
    flashcardReady: true,
    ...extra,
  };
}

interface FixtureInput {
  subject: SubjectCode;
  title: string;
  prompt: string;
  intro: string;
  defTitle: string;
  defBody: string;
  wordEquation?: string;
  latex?: string;
  wrap: string;
  citation: SourceCitation;
  needles: Array<{ beat: 'intro' | 'definition_card' | 'wrap_up'; text: string; kind: UnderlineSpan['kind']; reason: string }>;
  echo?: ChatMessage['echo'];
}

function buildThread(input: FixtureInput): ChatThread {
  const threadId = `demo-${input.subject}`;
  const user: ChatMessage = {
    id: `${threadId}-u1`,
    threadId,
    role: 'user',
    createdAt: '2026-12-18T16:10:00.000Z',
    rawText: input.prompt,
    spans: [],
    citations: [],
    suggestSpickzettel: false,
    status: 'complete',
  };

  const introId = `${threadId}-intro`;
  const defId = `${threadId}-def`;
  const eqId = `${threadId}-eq`;
  const wrapId = `${threadId}-wrap`;
  const beats: ChatMessage['beats'] = [
    { id: introId, type: 'intro', text: input.intro },
    { id: defId, type: 'definition_card', title: input.defTitle, body: input.defBody, copyText: `${input.defTitle}: ${input.defBody}` },
  ];
  if (input.latex) {
    beats.push({ id: eqId, type: 'equation_block', wordEquation: input.wordEquation, latex: input.latex });
  }
  beats.push({ id: wrapId, type: 'wrap_up', text: input.wrap });

  const hay: Record<string, string> = {
    intro: input.intro,
    definition_card: input.defBody,
    wrap_up: input.wrap,
  };
  const beatIds = { intro: introId, definition_card: defId, wrap_up: wrapId };
  const spans = input.needles.map((item) =>
    mark(beatIds[item.beat], hay[item.beat] ?? '', item.text, item.kind, item.reason),
  );

  const tutor: ChatMessage = {
    id: `${threadId}-t1`,
    threadId,
    role: 'tutor',
    createdAt: '2026-12-18T16:10:08.000Z',
    rawText: [input.intro, input.defBody, input.wordEquation, input.wrap].filter(Boolean).join('\n'),
    beats,
    spans,
    echo: input.echo,
    citations: [input.citation],
    suggestSpickzettel: true,
    status: 'complete',
  };

  return {
    id: threadId,
    title: input.title,
    subject: input.subject,
    updatedAt: tutor.createdAt,
    messages: [user, tutor],
    languageMode: 'BILINGUAL',
  };
}

export const DEMO_THREADS: Record<string, ChatThread> = {
  Bio: buildThread({
    subject: 'Bio',
    title: 'Cellular Respiration',
    prompt: 'Explain the Zellatmung',
    intro: 'Zellatmung is how cells release usable energy from glucose. It mainly happens in the mitochondria and requires oxygen.',
    defTitle: 'Zellatmung (Cellular Respiration)',
    defBody: 'Cells break down glucose using oxygen. This releases energy stored in ATP, the cell’s usable energy-carrying molecule.',
    wordEquation: 'glucose + oxygen → carbon dioxide + water + energy',
    latex: 'C_6H_{12}O_6 + 6O_2 \\rightarrow 6CO_2 + 6H_2O + \\text{energy}',
    wrap: 'Breakdown starts in the cytoplasm, then continues in the mitochondria with oxygen. A common trap is treating oxygen as optional for aerobic respiration.',
    citation: cite('bio-p42', 'Bio Textbook · p. 42', 42),
    needles: [
      { beat: 'intro', text: 'Zellatmung', kind: 'key_term', reason: 'Core unit vocabulary for cellular respiration.' },
      { beat: 'intro', text: 'mitochondria', kind: 'must_know', reason: 'Exam answers must name the organelle where most ATP is made.' },
      { beat: 'definition_card', text: 'ATP', kind: 'must_know', reason: 'ATP is the usable energy store the definition must include.' },
      { beat: 'wrap_up', text: 'cytoplasm', kind: 'correct', reason: 'Glycolysis correctly starts in the cytoplasm.' },
      { beat: 'wrap_up', text: 'oxygen as optional', kind: 'mistake', reason: 'Aerobic respiration requires oxygen; without it cells switch to fermentation.' },
    ],
    echo: {
      quotedExcerpt: 'It starts in the cytoplasm and makes ATP.',
      correctCount: 1,
      mistakeCount: 0,
      missingNote: '1 missing detail (O₂)',
    },
  }),
  Ph: buildThread({
    subject: 'Ph',
    title: 'Newton’s second law',
    prompt: 'Why is Newton’s 2nd law F=m·a?',
    intro: 'Newton’s second law says acceleration rises with net force and drops with mass. Speed and acceleration are not the same quantity.',
    defTitle: 'Newton’s second law',
    defBody: 'The acceleration of an object is proportional to the net force and inversely proportional to its mass.',
    wordEquation: 'force = mass × acceleration',
    latex: 'F = m \\cdot a \\quad (1\\,\\mathrm{N} = 1\\,\\mathrm{kg\\cdot m/s^2})',
    wrap: 'If the net force doubles and mass stays the same, acceleration doubles. Keep units consistent before substituting numbers.',
    citation: cite('ph-p18', 'Physics notes · p. 18', 18),
    needles: [
      { beat: 'intro', text: 'net force', kind: 'key_term', reason: 'Only the net force, not a single push, belongs in F = m·a.' },
      { beat: 'intro', text: 'Speed and acceleration', kind: 'mistake', reason: 'Speed is not acceleration; the law uses the change of velocity.' },
      { beat: 'definition_card', text: 'inversely proportional', kind: 'must_know', reason: 'Mass in the denominator is the exam rule students drop.' },
    ],
  }),
  Ma: buildThread({
    subject: 'Ma',
    title: 'Linear equation',
    prompt: 'Solve 2x + 5 = 17 step by step',
    intro: 'Isolate x by applying the same inverse operation to both sides. Keep the equals sign balanced after every line.',
    defTitle: 'Inverse operations',
    defBody: 'Whatever you subtract, add, multiply, or divide on one side, you must do on the other side so the equation stays true.',
    wordEquation: '2x + 5 = 17 → 2x = 12 → x = 6',
    latex: '2x + 5 = 17 \\;\\Rightarrow\\; 2x = 12 \\;\\Rightarrow\\; x = 6',
    wrap: 'Subtract 5 first, then divide by 2. A sign-flip trap is writing 2x = 17 + 5 instead of 17 − 5.',
    citation: cite('ma-p9', 'Math worksheet · p. 9', 9),
    needles: [
      { beat: 'intro', text: 'inverse operation', kind: 'key_term', reason: 'The method name the teacher expects in the working.' },
      { beat: 'definition_card', text: 'both sides', kind: 'must_know', reason: 'An operation on only one side breaks equality.' },
      { beat: 'wrap_up', text: 'sign-flip trap', kind: 'mistake', reason: 'Moving +5 across without changing the sign is a common error.' },
    ],
  }),
  Deu: buildThread({
    subject: 'Deu',
    title: 'Inhaltsangabe tense',
    prompt: 'Check my Inhaltsangabe tense',
    intro: 'An Inhaltsangabe stays in Präsens and reports events without personal opinion. Präteritum belongs in a different text type.',
    defTitle: 'Inhaltsangabe',
    defBody: 'A neutral summary of a text in present tense, using indirect speech and no evaluation.',
    wrap: 'Keep Konjunktiv I for reported speech. Do not switch into Präteritum halfway through the summary.',
    citation: cite('deu-p4', 'Deutsch Kriterien · p. 4', 4),
    needles: [
      { beat: 'intro', text: 'Präsens', kind: 'must_know', reason: 'Present tense is required for the whole Inhaltsangabe.' },
      { beat: 'intro', text: 'Präteritum', kind: 'mistake', reason: 'Past narrative tense is the usual tense trap in this task.' },
      { beat: 'definition_card', text: 'indirect speech', kind: 'key_term', reason: 'Reported speech keeps the summary in the narrator’s voice.' },
    ],
  }),
  Eng: buildThread({
    subject: 'Eng',
    title: 'Present perfect vs past simple',
    prompt: 'Present perfect vs past simple?',
    intro: 'Use present perfect for a link to now, and past simple for a finished past time. Time markers decide the tense.',
    defTitle: 'Present perfect',
    defBody: 'have/has + past participle connects a past action to the present, often with since or for.',
    wordEquation: 'have/has + V₃',
    latex: '\\text{have/has} + V_3',
    wrap: 'yesterday forces past simple. since 2024 usually takes present perfect because the period reaches now.',
    citation: cite('eng-p11', 'English grammar sheet · p. 11', 11),
    needles: [
      { beat: 'intro', text: 'Time markers', kind: 'key_term', reason: 'The marker in the sentence is the first check.' },
      { beat: 'definition_card', text: 'have/has + past participle', kind: 'must_know', reason: 'The form must be complete, not only the participle.' },
      { beat: 'wrap_up', text: 'yesterday', kind: 'mistake', reason: 'yesterday is a finished-time marker and rejects present perfect.' },
      { beat: 'wrap_up', text: 'since 2024', kind: 'correct', reason: 'since plus a start date is a present-perfect signal.' },
    ],
  }),
  Ges: buildThread({
    subject: 'Ges',
    title: '1848 revolution',
    prompt: 'Causes of 1848 revolution?',
    intro: 'The 1848 revolution grew from economic hardship and a demand for rights and a constitution. Check every primary source for date and bias.',
    defTitle: 'Vormärz',
    defBody: 'The years before March 1848, marked by censorship, social tension, and growing liberal and national demands.',
    wrap: 'The Paulskirche assembly tried to write a constitution. A source without a date or author cannot carry the argument alone.',
    citation: cite('ges-p27', 'History source pack · p. 27', 27),
    needles: [
      { beat: 'intro', text: 'constitution', kind: 'must_know', reason: 'The political demand for a constitution is a core cause.' },
      { beat: 'definition_card', text: 'Vormärz', kind: 'key_term', reason: 'The period name used in class notes.' },
      { beat: 'wrap_up', text: 'Paulskirche', kind: 'key_term', reason: 'The assembly is the standard follow-up fact after the causes.' },
      { beat: 'wrap_up', text: 'date or author', kind: 'mistake', reason: 'Using an undated source as proof is a source-check trap.' },
    ],
  }),
};

export const DEMO_SUBJECT_ORDER: SubjectCode[] = ['Bio', 'Ph', 'Ma', 'Deu', 'Eng', 'Ges'];

export function fixtureForPrompt(prompt: string, subject: SubjectCode): ChatThread {
  const lower = prompt.toLowerCase();
  if (lower.includes('zellatmung') || lower.includes('respiration')) return DEMO_THREADS.Bio!;
  if (lower.includes('newton') || lower.includes('f=m')) return DEMO_THREADS.Ph!;
  if (lower.includes('2x') || lower.includes('17')) return DEMO_THREADS.Ma!;
  if (lower.includes('inhaltsangabe') || lower.includes('präsens')) return DEMO_THREADS.Deu!;
  if (lower.includes('present perfect') || lower.includes('past simple')) return DEMO_THREADS.Eng!;
  if (lower.includes('1848') || lower.includes('vormärz')) return DEMO_THREADS.Ges!;
  return DEMO_THREADS[subject] ?? DEMO_THREADS.Bio!;
}

export const DEMO_SLOTS: TimetableSlot[] = [
  { id: 'mon-ma', subject: 'Ma', dayOfWeek: 1, startMin: 8 * 60, endMin: 9 * 60 + 30, room: 'R. 222', teacherCode: 'T-MATH' },
  { id: 'mon-deu', subject: 'Deu', dayOfWeek: 1, startMin: 9 * 60 + 45, endMin: 11 * 60 + 15, room: 'R. 107', teacherCode: 'T-DEU' },
  { id: 'mon-frz', subject: 'FRZ', dayOfWeek: 1, startMin: 11 * 60 + 30, endMin: 13 * 60, room: 'R. 107', teacherCode: 'T-FRZ' },
  { id: 'tue-deu', subject: 'Deu', dayOfWeek: 2, startMin: 8 * 60, endMin: 9 * 60 + 30, room: 'R. 107', teacherCode: 'T-DEU' },
  { id: 'tue-pb', subject: 'PB', dayOfWeek: 2, startMin: 9 * 60 + 45, endMin: 11 * 60 + 15, room: 'R. 26', teacherCode: 'T-PB' },
  { id: 'tue-ges', subject: 'Ges', dayOfWeek: 2, startMin: 11 * 60 + 30, endMin: 13 * 60, room: 'R. 26', teacherCode: 'T-HIS' },
  { id: 'wed-sp', subject: 'Sp', dayOfWeek: 3, startMin: 8 * 60, endMin: 9 * 60 + 30, room: 'TH / Feld 3', teacherCode: 'T-SP' },
  { id: 'wed-ph', subject: 'Ph', dayOfWeek: 3, startMin: 9 * 60 + 45, endMin: 11 * 60 + 15, room: 'R. 138', teacherCode: 'T-PHY' },
  { id: 'wed-eng', subject: 'Eng', dayOfWeek: 3, startMin: 11 * 60 + 30, endMin: 13 * 60, room: 'R. 123', teacherCode: 'T-ENG' },
  { id: 'thu-sp', subject: 'Sp', dayOfWeek: 4, startMin: 8 * 60, endMin: 9 * 60 + 30, room: 'TH / Feld 3', teacherCode: 'T-SP' },
  { id: 'thu-frz', subject: 'FRZ', dayOfWeek: 4, startMin: 9 * 60 + 45, endMin: 11 * 60 + 15, room: 'R. 134', teacherCode: 'T-FRZ' },
  { id: 'thu-ler', subject: 'LER', dayOfWeek: 4, startMin: 11 * 60 + 30, endMin: 13 * 60, room: 'R. 230', teacherCode: 'T-LER', splitGroupId: 'thu-split', cohortLabel: 'LER' },
  { id: 'thu-rel', subject: 'Rel', dayOfWeek: 4, startMin: 11 * 60 + 30, endMin: 13 * 60, room: 'R. 22', teacherCode: 'T-REL', splitGroupId: 'thu-split', cohortLabel: 'Rel' },
  { id: 'fri-ma', subject: 'Ma', dayOfWeek: 5, startMin: 8 * 60, endMin: 9 * 60 + 30, room: 'R. 219', teacherCode: 'T-MATH' },
  { id: 'fri-bio', subject: 'Bio', dayOfWeek: 5, startMin: 9 * 60 + 45, endMin: 11 * 60 + 15, room: 'R. 135', teacherCode: 'T-BIO' },
  { id: 'fri-geo', subject: 'Geo', dayOfWeek: 5, startMin: 11 * 60 + 30, endMin: 13 * 60, room: 'R. 34', teacherCode: 'T-GEO' },
];

export const DEMO_TASKS: ClassTask[] = [
  {
    id: 'task-bio-1',
    subject: 'Bio',
    slotId: 'fri-bio',
    title: 'Finish Zellatmung comparison notes',
    dueDate: '2026-12-21',
    done: false,
    createdAt: '2026-12-18T15:00:00.000Z',
  },
  {
    id: 'task-bio-2',
    subject: 'Bio',
    slotId: 'fri-bio',
    title: 'Bring lab protocol sheet',
    dueDate: '2026-12-21',
    done: false,
    createdAt: '2026-12-18T15:05:00.000Z',
  },
];

export const SOURCE_GAPS: Partial<Record<SubjectCode, string>> = {
  Ph: '1 source gap detected before class (R. 138)',
  Bio: 'Zellatmung notes are thin before Friday',
};
