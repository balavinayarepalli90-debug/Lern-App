export type SubjectId =
  | 'physics'
  | 'math'
  | 'german'
  | 'biology'
  | 'politische_bildung'
  | 'wat'
  | 'english'
  | 'history';

export type LanguageMode = 'en_de' | 'de_only';

export type MasteryLevel = 'new' | 'shaky' | 'solid' | 'exam_ready';

export type Korrekturzeichen =
  | '✓'
  | '~'
  | 'f'
  | 'F'
  | 'Einheit!'
  | 'AS!'
  | 'R'
  | 'G'
  | 'A'
  | 'welche?'
  | 'Rechenweg?'
  | 'Trennung 0';

export type OperatorVerb =
  | 'Nenne'
  | 'Beschreibe'
  | 'Erkläre'
  | 'Begründe'
  | 'Berechne'
  | 'Beurteile';

export type DeductionCategory = 'silly_mistake' | 'concept_gap' | 'correct' | 'folgefehler_credit';

export type LikelihoodTier = 'high' | 'medium' | 'wildcard';

export type ActiveModeId =
  | 'play_teacher'
  | 'podcast'
  | 'feynman'
  | 'flashcards'
  | 'diagrams'
  | 'weak_spots'
  | 'hint_ladder'
  | 'silly_bootcamp'
  | 'formula_playground'
  | 'voice_dump'
  | 'memory_hooks'
  | 'oral_exam';

export type MainView =
  | 'home'
  | 'overview'
  | 'inbox'
  | 'subjects'
  | 'settings'
  | 'workspace'
  | 'probe_lek'
  | 'teacher_dna'
  | 'lek_predictor'
  | 'active_learning'
  | 'daily_flow'
  | 'whiteboard'
  | 'quiz'
  | 'timetable'
  | 'login'
  | 'legal_impressum'
  | 'legal_datenschutz'
  | 'not_found';

export type CountryCode = 'DE' | 'US' | 'UK' | 'FR' | 'CH' | 'IN';

export interface GradeResult {
  label: string;
  numeric: number;
  percent: number;
  gapToNext: number;
  isTopGrade: boolean;
  passingLabel?: string;
  scaleNote?: string;
}

export type AdaptiveMode = 'explorer' | 'builder' | 'focus';
export type ComplexityOverride = 'simpler' | 'my_grade' | 'deeper';
export type EnergyLevel = 'fresh' | 'normal' | 'fried';
export type PlanTier = 'free' | 'plus' | 'pro' | 'ultra';
export type ConfidenceLevel = 'guess' | 'kind_of' | 'sure';
export type DifferentWayMode = 'story' | 'visual_steps' | 'table' | 'quick_formula' | 'example';

export interface UserProfile {
  name: string;
  age: number;
  classGrade: number; // 1..13
  school: string;
  country: CountryCode;
  useOberstufePoints?: boolean; // DE grades 11-13
  useUkALevel?: boolean; // UK A*-E option
  currentGrades: { subjectId: string; grade: string; targetGrade: string }[];
  parentQuietSnapshotEnabled: boolean;
  parentEmail?: string;
  onboardingCompleted: boolean;
}

export interface AccessibilityPrefs {
  dyslexiaSpacing: boolean;
  highContrastInk: boolean;
  reducedMotion: boolean;
  largeButtons: boolean;
  readingRulerActive: boolean;
  foreignBridgeLanguage?: string; // e.g., 'French', 'Spanish', 'Latin'
}

export interface NotesDiffAlert {
  id: string;
  issueType: 'typo' | 'wrong_sign' | 'dropped_unit' | 'concept_mismatch';
  handwrittenSnippet: string;
  textbookRule: string;
  citation: string;
  resolved?: boolean;
}

export interface InboxItem {
  id: string;
  fileName: string;
  uploadedAt: string;
  detectedSubjectId: string;
  detectedTopic: string;
  detectedDocType: 'board_scan' | 'worksheet' | 'graded_lek' | 'homework' | 'note';
  detectedDate: string;
  confidenceLabel: 'High' | 'Check';
  sharpnessScore: number; // 0..100
  duplicateOfId?: string;
  duplicateReason?: string;
  status: 'auto_filed' | 'needs_review' | 'duplicate_flagged' | 'merged' | 'dismissed';
  previewSnippet: string;
  notesDiffAlerts?: NotesDiffAlert[];
  imageDataUrl?: string;
  rotationDeg?: number;
  selected?: boolean;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  mode: 'guide_me' | 'quick_answer';
  citations: string[];
  timestamp: string;
  attachmentName?: string;
  diagramHint?: string;
  suggestedFlashcard?: { frontDe: string; frontEn: string; backDe: string; backEn: string };
  suggestedQuiz?: { question: string; options: string[]; correctIndex: number; explanation: string };
}

export interface LernzettelLock {
  active: boolean;
  subjectId: string;
  title: string;
  allowedPages: string[];
  allowedTopics: string[];
  lockedAt?: string;
}

export interface HomeworkEstimateItem {
  id: string;
  subjectId: string;
  title: string;
  estimatedMinutes: number;
  bucket: 'quick_win' | 'deep_focus';
  done: boolean;
}

export interface StudyRoom {
  id: string;
  name: string;
  subjectId: string;
  inviteCode: string;
  members: string[]; // max 4
  sharedCardsCount: number;
  sharedBlankLekTitle: string;
}

export interface CoherenceReport {
  passed: boolean;
  prerequisite: string;
  ruleApplied: string;
  applicationCheck: string;
  isVerbatimCopy: boolean;
  note: string;
}

export interface EquationStepResult {
  lineIndex: number;
  rawLine: string;
  status: 'ok' | 'sign_flip' | 'unit_missing' | 'arithmetic_check';
  message: string;
}

export interface SourcePage {
  pageNumber: number;
  heading: string;
  excerptDe: string;
  excerptEn: string;
  formulas: string[];
  fachbegriffe: string[];
}

export interface GroundedSource {
  id: string;
  fileName: string;
  shortCitation: string; // e.g., "AB S. 2"
  type: 'pdf' | 'board_scan' | 'graded_lek' | 'homework' | 'voice_note' | 'note' | 'notes' | 'worksheet';
  uploadedAt: string;
  pages: SourcePage[];
  citedCount: number;
  teacherDnaLinked?: boolean;
  isHomework?: boolean;
  homeworkTopicId?: string;
  homeworkStruggleCount?: number;
  previewImageDataUrl?: string;
  deskewed?: boolean;
  origin?: 'teacher' | 'classmate' | 'student_note' | 'ai_added';
}

export interface Flashcard {
  id: string;
  topicId: string;
  topicLabel: string;
  type: 'concept' | 'formula' | 'compare';
  frontDe: string;
  frontEn: string;
  backDe: string;
  backEn: string;
  fachbegriffe: string[];
  hint1De: string;
  hint1En: string;
  hint2De: string;
  hint2En: string;
  sourceId: string;
  sourceCitation: string; // e.g., "AB S. 2"
  mastery: MasteryLevel;
  reviewCount: number;
  lastReviewed?: string;
  whyCare?: string;
  lastConfidence?: ConfidenceLevel;
  blindSpotCount?: number;
}

export interface CompareTable {
  id: string;
  titleDe: string;
  titleEn: string;
  sourceCitation: string;
  columns: string[];
  rows: { criterion: string; values: string[] }[];
}

export interface GradingMark {
  id: string;
  korrekturzeichen: Korrekturzeichen;
  penalty: number; // Negative in 0.5 increments or 0 for ✓ / pure folgefehler credit
  category: DeductionCategory;
  folgefehler: boolean;
  targetSnippet?: string;
  whatWentWrong?: string;
  fullPointExample: string;
  ruleToRemember: string;
  simulatorLabel?: string;
  photoPin?: { xPct: number; yPct: number };
}

export interface ProbeLEKTask {
  aufgabeId: string;
  operator: OperatorVerb;
  promptDe: string;
  promptEn: string;
  maxPoints: number;
  awardedPoints: number;
  answerStyle: 'grid' | 'lined' | 'diagram';
  sourceCitation: string;
  studentAnswer: string;
  expectedSolution: string;
  marks: GradingMark[];
  estimatedMinutes: number;
  rawPhotoRegion?: { topPct: number; heightPct: number };
  toolsAllowed?: { calculator: boolean; formulaSheet: boolean };
  rubricChecklist?: string[];
  layoutWarnings?: string[];
}

export interface LanguageBucketBreakdown {
  mode: 'separate_points' | 'deutsch_teilnoten' | 'english_error_counts';
  contentLabel: string;
  contentPoints?: number;
  contentMax?: number;
  contentNoteLabel?: string;
  rows: {
    label: string;
    value: string;
    noteLabel?: string;
    highlightRed?: boolean;
  }[];
  overallOverrideNote?: string; // e.g., "3+" for Deutsch Teilnoten or "Keine Note schätzen" for Englisch
  explanation: string;
}

export interface ProbeLEKExam {
  id: string;
  title: string;
  date: string;
  klasse: string;
  studentName: string;
  durationMinutes: number;
  gradingMode: 'my_teacher' | 'standard';
  curveStrictness: number; // 80 (Mild 80%=1) to 98 (Strict printed mirrors e.g. Physics 19.5/20 = 97.5%)
  customCurveTable?: { note: number; minPercent: number; label: string }[];
  languageBucket?: LanguageBucketBreakdown;
  noOverallGradeEstimate?: boolean;
  status: 'graded' | 'in_progress' | 'blank';
  tasks: ProbeLEKTask[];
  stitchedPagesCount?: number;
}

export interface RealTeacherCardProfile {
  id: string;
  teacher: string | null; // Strict rule: null if not printed or signed on returned paper
  subject: string;
  nameOnPaper: boolean;
  context?: string;
  gradesSeen: string[];
  highLikelihood: string;
  medium: string;
  wildcard: string;
  traps: string[];
  freePoints: string[];
  operators: string[];
  curve: string;
  marginCodes?: string[];
  halfPointHabit: string;
  lastMandatoryPart: string;
  nightBeforeSummary: string;
  predictorDrills: string[];
}

export interface TeacherDnaProfile {
  teacherName: string; // Displays subject only if nameOnPaper === false
  nameOnPaper?: boolean;
  sourceProvenance?: string; // e.g. "Gymnasium · Grade 8 · 29 returned papers"
  pastPapersUploaded: string[];
  gradesSeen?: string[];
  halfPointHabitText?: string;
  printedCurveNote?: string;
  marginCodesSeen?: string[];
  freePointsChecklist?: string[];
  doNotWeight?: string[];
  subProfiles?: RealTeacherCardProfile[];
  activeSubProfileId?: string;
  favoredOperators: { operator: OperatorVerb; weight: 'high' | 'medium' | 'low' }[];
  typicalPointWeights: string;
  partialCreditHabit: 'generous_rechenweg' | 'balanced' | 'strict_result';
  rechenwegHalfPoint: boolean;
  folgefehlerFriendly: boolean;
  penalties: {
    missingUnit: number; // e.g. -0.5
    missingAntwortsatz: number; // e.g. -1.0
    unlabeledSketch: number; // e.g. -0.5
    vagueWording: number; // e.g. -0.5
    missingRechenweg: number; // e.g. -1.0
  };
  autoReadCurveStrictness: number; // 80..98
  autoReadTable: { note: number; minPercent: number; label: string }[];
  recurringPatterns: string[];
}

export interface PredictorTopic {
  id: string;
  titleDe: string;
  titleEn: string;
  tier: LikelihoodTier;
  whyDe: string;
  whyEn: string;
  sourceHits: number;
  teacherDnaMatch: boolean;
  curriculumCore: boolean;
  homeworkStruggles: number;
  mastery: MasteryLevel;
  postTestAppeared?: boolean | null;
  connectedTo: string[];
  mapPos: { x: number; y: number };
}

export interface TrapAlert {
  id: string;
  titleDe: string;
  titleEn: string;
  twistDe: string;
  twistEn: string;
  counterMoveDe: string;
  counterMoveEn: string;
  sourceCitation: string;
}

export interface WeakSpotItem {
  id: string;
  originExam: string;
  aufgabeId: string;
  korrekturzeichen: Korrekturzeichen;
  originalMistake: string;
  variationPromptDe: string;
  variationPromptEn: string;
  expectedAnswerKey: string;
  expectedUnit?: string;
  hint: string;
  cleared: boolean;
  attempts: number;
}

export interface PlayTeacherChallenge {
  id: string;
  titleDe: string;
  titleEn: string;
  promptDe: string;
  workedLines: {
    id: string;
    text: string;
    hasError: boolean;
    errorType?: Korrekturzeichen;
    correctFix?: string;
    explanation?: string;
  }[];
  sourceCitation: string;
}

export interface DiagramLabelExercise {
  id: string;
  titleDe: string;
  titleEn: string;
  diagramType: 'flaschenzug' | 'hebel';
  sourceCitation: string;
  slots: {
    id: string;
    correctLabel: string;
    x: number;
    y: number;
  }[];
  distractors?: string[];
}

export interface MemoryHook {
  id: string;
  term: string;
  hook: string;
  sourceCitation: string;
}

export interface OralQuestion {
  id: string;
  promptDe: string;
  promptEn: string;
  expectedKeywords: string[];
  modelAnswerDe: string;
  sourceCitation: string;
}

export interface ArchiveEntry {
  id: string;
  title: string;
  date: string;
  awardedPoints: number;
  maxPoints: number;
  note: number; // e.g., 2.0, 2.3, 1.7
  sillyPointsLost: number;
  examSnapshot?: ProbeLEKExam;
}

export interface PodcastLine {
  speaker: 'Lina' | 'Ben';
  text: string;
}

export interface CatchUpPack {
  id: string;
  title: string;
  date: string;
  missedSummary: string;
  workedExamples: { heading: string; steps: string }[];
  quickChecks: { question: string; answer: string }[];
}

export interface ReturnedTestAuditItem {
  aufgabeId: string;
  maxPoints: number;
  teacherAwarded: number;
  hasValidRechenweg: boolean;
  dependsOnPreviousWrongResult: boolean;
  methodCorrectAfterPreviousError: boolean;
  note: string;
}

export interface SubjectHub {
  id: string;
  name: string;
  germanName: string;
  unitName: string;
  klasse: string;
  accentColor: string;
  upcomingLekDate: string; // YYYY-MM-DD
  standardCurriculumTopics: string[];
  sources: GroundedSource[];
  flashcards: Flashcard[];
  compareTables: CompareTable[];
  activeExam: ProbeLEKExam;
  teacherDna: TeacherDnaProfile;
  returnedTestAudit: {
    paperTitle: string;
    teacherWrittenTotal: number;
    items: ReturnedTestAuditItem[];
  };
  predictorTopics: PredictorTopic[];
  trapAlerts: TrapAlert[];
  weakSpots: WeakSpotItem[];
  playTeacherChallenges: PlayTeacherChallenge[];
  diagramExercises: DiagramLabelExercise[];
  memoryHooks: MemoryHook[];
  oralQuestions: OralQuestion[];
  archive: ArchiveEntry[];
  lastPodcast?: {
    title: string;
    durationLabel: string;
    lines: PodcastLine[];
  };
  catchUpPacks: CatchUpPack[];
}

export interface DriveBackupState {
  connectedAccount: string | null;
  autoMirrorEnabled: boolean;
  lastSyncedAt: string | null;
  rootFolderName: string;
}

export interface AppState {
  activeSubjectId: string;
  activeView: MainView;
  languageMode: LanguageMode;
  streakDays: number;
  subjects: SubjectHub[];
  driveBackup: DriveBackupState;
  survivalModeOverride: boolean | null; // null = auto based on <= 3 days
  userProfile: UserProfile;
  accessibility: AccessibilityPrefs;
  energyLevel: EnergyLevel;
  complexityOverride: ComplexityOverride;
  planTier: PlanTier;
  showPowerTools: boolean;
  streakFreezeActive: boolean;
  inboxItems: InboxItem[];
  studyRooms: StudyRoom[];
  homeworkEstimates: HomeworkEstimateItem[];
  lernzettelLock: LernzettelLock;
  offlinePackCachedAt: string | null;
  tutorHistoryBySubject: Record<string, TutorMessage[]>;
}
