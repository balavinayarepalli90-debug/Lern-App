import type { SubjectHub } from '../types';

export const politicsHub: SubjectHub = {
  id: 'politics',
  name: 'Politische Bildung',
  nameDe: 'Politische Bildung',
  accent: '#6B5344',
  category: 'humanities',
  hasNumericGrade: true,
  unitTitle: 'Rechte & Fälle',
  unitSubtitle: 'Nenne, erkläre am Fall, zwei Folgen',
  lekDate: '2026-12-17',
  teacherRole: 'Politics Teacher',
  cards: [
    {
      id: 'pb-1',
      prompt: 'A task asks for a right, the case, and two Folgen. What is still missing if you only list rights?',
      promptDe: 'Die Aufgabe verlangt Recht, Fall und zwei Folgen. Was fehlt, wenn du nur Rechte auflistest?',
      solution: 'The case link and the second Folge. A complete other part can still be 8/8.',
      solutionDe: 'Der Fallbezug und die zweite Folge. Ein anderer Teil kann trotzdem 8/8 sein.',
      hints: [
        { title: 'Hint 1 · Rule', body: 'Finish every required piece. The last part is its own job.' },
        { title: 'Hint 2 · Setup', body: 'Right → case → Folge 1 → Folge 2.' },
      ],
      keywords: ['Recht', 'Fall', 'zwei Folgen'],
      mastery: 'shaky',
      citation: '[LEK Rechte]',
    },
  ],
  sources: [
    { id: 'pb-s1', filename: 'LEK_Rechte_Faelle.pdf', title: 'Returned LEK Rechte', origin: 'teacher', pages: 2, citation: '[LEK Rechte]', excerpt: '25,5/30, Note 2. Inhalt 23/27, Sprache 2,5/3.' },
  ],
  weakSpots: [{ id: 'pb-ws-1', title: 'Last part hidden in a clause', open: true, reason: 'Second Folge packed into a half sentence.' }],
  sillyErrorDrill: {
    title: 'Claim & Argument Drill',
    subtitle: '2 min claim + weil + institutional rule',
    durationLabel: '2 min',
    items: [
      'State the right with its lesson name.',
      'Add weil + the rule that applies to the case.',
      'Write two Folgen as two sentences.',
    ],
  },
  teacherPenalties: [
    { id: 'case', label: 'Rights without the case', maxDeduction: 1, description: 'List instead of application.' },
    { id: 'everyday', label: 'Everyday word instead of legal name', maxDeduction: 0.5, description: 'Lesson definition required.' },
    { id: 'last', label: 'Last part missing', maxDeduction: 1, description: 'Second Folge dropped.' },
  ],
  teacherHabits: [
    'A fully answered part can be 8/8 even when another part is thin.',
    'Sprache was only −0,5 on this sheet — content holes cost more.',
    'The model question in red sits above the gap; the student’s line stays.',
  ],
  gradesSeen: ['23/27 Inhalt', 'Sprache 2,5/3', 'gesamt 25,5/30, Note 2'],
  highLikelihood: [
    { title: 'Recht, Fall, zwei Folgen', reason: 'The returned LEK used this four-beat task.', citation: '[LEK Rechte]' },
  ],
  mediumLikelihood: [
    { title: 'Grenze: rules vs human rights', reason: 'The sheet trained the sentence that cultural rules give way when they violate rights.', citation: '[LEK Rechte]' },
  ],
  wildcard: [
    { title: 'Two rights collide', reason: 'Say which one yields — not on every paper, but the operator is already taught.', citation: '[LEK Rechte]' },
  ],
  traps: [
    { title: 'Last part missing', detail: 'Two Folgen means two.' },
    { title: 'Everyday wording', detail: 'Legal name from the lesson.' },
  ],
  drills: [
    { title: 'weil + rule', focus: 'Claim tied to an institutional sentence.' },
    { title: 'Two sentences, two Folgen', focus: 'No hidden half-clause.' },
  ],
  topicWeights: [
    { topic: 'Grundrechte am Fall', weight: 'High', reason: 'Whole LEK.' },
    { topic: 'Sprache', weight: 'Low', reason: 'Mild −0,5 this time.' },
  ],
  probeTasks: [
    {
      id: 'pb-t1',
      number: '1',
      prompt: 'Nenne das Recht, erkläre es am Fall und beschreibe zwei Folgen.',
      maxPoints: 8,
      proposedPoints: 7,
      studentAnswer: 'Recht auf Bildung. Am Fall der Schulpflicht: weil die Schulpflicht gilt, muss der Staat Zugang sichern. Folge 1: Unterricht. Folge 2: Abschlussoption.',
      solution: 'Name, case, two Folgen.',
      operator: 'Nenne / Erkläre / Beschreibe',
    },
  ],
  strictnessTable: [
    { note: 1, minPoints: 27 },
    { note: 2, minPoints: 22 },
    { note: 3, minPoints: 17 },
    { note: 4, minPoints: 12 },
    { note: 5, minPoints: 6 },
    { note: 6, minPoints: 0 },
  ],
  activeLearning: {
    playTeacher: { id: 'pb-play', title: 'Play the Teacher', prompt: 'Highlight the missing second Folge.', worked: 'Add a full sentence, not a clause.', hint: 'Last required part.' },
    podcast: { id: 'pb-pod', title: 'Mistake Podcast', prompt: 'Everyday word vs legal name.', worked: 'Use the lesson term.', hint: 'Humanities, not units.' },
    feynman: { id: 'pb-fey', title: 'Feynman Box', prompt: 'Explain one right with weil + rule.', worked: 'Claim, because, institution.', hint: 'No empty opinion.' },
    diagrams: { id: 'pb-drag', title: 'Drag Diagrams', prompt: 'Place Recht / Fall / Folge / Folge.', worked: 'Four boxes filled.', hint: 'Empty box = missing part.' },
    formula: { id: 'pb-lab', title: 'Argument Lab', prompt: 'Swap the because-clause for a different article.', worked: 'Same case, new rule, check if it still fits.', hint: 'Definition from the lesson.' },
    voice: { id: 'pb-voice', title: 'Voice Dump', prompt: 'Speak two Folgen as two sentences.', worked: 'Full stops between them.', hint: 'Mic after Record.' },
    oral: { id: 'pb-oral', title: 'Oral Mitarbeit', prompt: 'Explain to the class how a complete part can be full marks while another is not.', worked: '8/8 on one task does not hide a hole next door.', hint: 'No student name.' },
    boss: { id: 'pb-boss', title: 'Mistake Boss', prompt: 'New case, same four beats.', worked: 'Recht, Fall, zwei Folgen.', hint: 'Do not stop at the list.' },
    silly: { id: 'pb-silly', title: 'Claim & Argument Drill', prompt: 'Rapid weil + rule.', worked: 'Politics schema only.', hint: 'Not formula rearrangements.' },
    why: { id: 'pb-why', title: 'Why Should I Care?', prompt: 'Why write two Folgen as two sentences?', worked: 'Hidden last parts were marked missing.', hint: 'From the returned LEK.' },
    timeline: { id: 'pb-time', title: 'Operator Timeline', prompt: 'Nenne → Erkläre → zwei Folgen.', worked: 'Printed order.', hint: 'Do not reverse.' },
    recall: { id: 'pb-rec', title: 'Retrieval Burst', prompt: 'Write the Grenze sentence from memory.', worked: 'Cultural rules yield when they violate human rights.', hint: 'Lesson wording.' },
  },
  notebooklmPrompt: `Politische Bildung. Use lesson legal names. Apply the right to the case. Write two Folgen as two sentences.`,
};
