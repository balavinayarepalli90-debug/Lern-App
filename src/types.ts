export type SubjectId =
  | 'physics'
  | 'biology'
  | 'math'
  | 'german'
  | 'english'
  | 'history'
  | 'politics'
  | 'wat';

export type SubjectCategory = 'stem_calc' | 'science_lab' | 'language' | 'humanities' | 'economy';

export type ToolId =
  | 'home'
  | 'workspace'
  | 'tutor'
  | 'probe'
  | 'dna'
  | 'predictor'
  | 'active'
  | 'flow'
  | 'plan';

export type Mastery = 'new' | 'shaky' | 'solid' | 'examReady';

export type SourceOrigin = 'teacher' | 'classmate' | 'student' | 'student_note' | 'ai_added';

export interface FlashcardHint {
  title: string;
  body: string;
}

export interface Flashcard {
  id: string;
  prompt: string;
  promptDe: string;
  solution: string;
  solutionDe: string;
  hints: FlashcardHint[];
  keywords: string[];
  mastery: Mastery;
  citation: string;
}

export interface SourceDoc {
  id: string;
  filename: string;
  title: string;
  origin: SourceOrigin;
  pages: number;
  citation: string;
  excerpt: string;
}

export interface WeakSpot {
  id: string;
  title: string;
  open: boolean;
  reason: string;
}

export interface SillyErrorDrill {
  title: string;
  subtitle: string;
  durationLabel: string;
  items: string[];
}

export interface PenaltyRule {
  id: string;
  label: string;
  maxDeduction: number | null;
  description: string;
}

export interface PredictorItem {
  title: string;
  reason: string;
  citation: string;
}

export interface Trap {
  title: string;
  detail: string;
}

export interface ProbeWhatIf {
  label: string;
  description: string;
  pointsIfFixed: number;
}

export interface ProbeTask {
  id: string;
  number: string;
  prompt: string;
  maxPoints: number;
  proposedPoints: number;
  studentAnswer: string;
  solution: string;
  operator: string;
  marginMark?: string;
  whatIf?: ProbeWhatIf;
}

export interface GradeBand {
  note: number;
  minPoints: number;
}

export interface TopicWeight {
  topic: string;
  weight: string;
  reason: string;
}

export interface PredictorDrill {
  title: string;
  focus: string;
}

export interface ActiveExercise {
  id: string;
  title: string;
  prompt: string;
  worked: string;
  hint: string;
}

export interface SubjectHub {
  id: SubjectId;
  name: string;
  nameDe: string;
  accent: string;
  category: SubjectCategory;
  hasNumericGrade: boolean;
  unitTitle: string;
  unitSubtitle: string;
  lekDate: string;
  teacherRole: string;
  cards: Flashcard[];
  sources: SourceDoc[];
  weakSpots: WeakSpot[];
  sillyErrorDrill: SillyErrorDrill;
  teacherPenalties: PenaltyRule[];
  teacherHabits: string[];
  gradesSeen: string[];
  highLikelihood: PredictorItem[];
  mediumLikelihood: PredictorItem[];
  wildcard: PredictorItem[];
  traps: Trap[];
  drills: PredictorDrill[];
  topicWeights: TopicWeight[];
  probeTasks: ProbeTask[];
  strictnessTable: GradeBand[];
  activeLearning: Record<string, ActiveExercise>;
  notebooklmPrompt: string;
  qualitativeNote?: string;
}

export interface LocalProfile {
  displayName: string;
  initials: string;
  gradeLabel: string;
}

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  nameDe: string;
  accent: string;
  category: SubjectCategory;
}
