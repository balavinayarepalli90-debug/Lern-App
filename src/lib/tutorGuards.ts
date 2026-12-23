/**
 * Shared tutor guardrails: gibberish detection, subject isolation, cross-check hygiene.
 */

const GIBBERISH_RE =
  /^(?:asdf|qwer|qwerty|yxcv|dfgh|hjkl|aaa+|bbb+|zzz+|test123|lorem|ipsum|foo|bar)(?:\s+(?:asdf|qwer|qwerty|yxcv|dfgh|hjkl|aaa+|test|foo|bar))*$/i;

const PHYSICS_HINTS =
  /\b(newton|hooke|hooke's|kraft|force|feder|spring|flaschenzug|pulley|beschleunigung|acceleration|f\s*=\s*m|inertia|trägheit|mechanik)\b/i;

const BIO_HINTS =
  /\b(photosynthesis|photosynthese|chloroplast|chlorophyll|glukose|glucose|verdauung|enzym|amylase|pepsin)\b/i;

export function isGibberishQuestion(question: string): boolean {
  const cleaned = String(question || '')
    .trim()
    .toLowerCase()
    .replace(/[?!.,]+/g, '');
  if (!cleaned) return true;
  if (GIBBERISH_RE.test(cleaned)) return true;
  const tokens = cleaned.split(/[^a-zäöüß0-9]+/).filter((t) => t.length > 0);
  if (tokens.length === 0) return true;
  if (tokens.length <= 3 && tokens.every((t) => t.length <= 5 && !/[aeiouäöü]/i.test(t))) return true;
  const letters = cleaned.replace(/[^a-zäöüß]/gi, '');
  if (letters.length >= 6) {
    const unique = new Set(letters.split(''));
    if (unique.size <= 3) return true;
  }
  return false;
}

export function isBiologySubject(subjectId?: string, subjectName?: string): boolean {
  const id = String(subjectId || '').toLowerCase();
  const name = String(subjectName || '').toLowerCase();
  return id === 'biology' || name.includes('biologie') || name.includes('biology');
}

export function isCrossCheckPrompt(question: string): boolean {
  const q = String(question || '').toLowerCase();
  return (
    q.includes('cross-check') ||
    q.includes('cross check') ||
    (q.includes('notes') && (q.includes('check') || q.includes('vergleich'))) ||
    (q.includes('protokoll') && q.includes('check')) ||
    q.includes('notizen prüfen') ||
    q.includes('notizen checken') ||
    q.includes('encyclop')
  );
}

export function looksLikeProtokollDump(text: string): boolean {
  const t = String(text || '').trim();
  return /^protokoll\s*\d/i.test(t) || /protokoll\s*\d\s*:\s*\d/i.test(t);
}

export function clarifyReply(isDe: boolean): string {
  return isDe
    ? 'Das habe ich nicht verstanden. Formuliere bitte eine konkrete Fachfrage zu deinem aktuellen Thema.'
    : 'I did not catch that. Please ask a concrete subject question about your current unit.';
}

export function crossCheckReply(isDe: boolean): string {
  return isDe
    ? 'Ich prüfe deine Notizen gegen die Enzyklopädie. Details siehst du in der Vergleichskarte.'
    : 'Checking your notes against the encyclopedia. Details appear in the comparison card.';
}

export function physicsNewtonReply(isDe: boolean): string {
  return isDe
    ? 'Newtons erstes Gesetz (Trägheitsgesetz): Ein Körper bleibt in Ruhe oder bewegt sich gleichförmig geradlinig, wenn keine resultierende Kraft auf ihn wirkt. Fachbegriffe: Trägheit, resultierende Kraft, gleichförmige Bewegung.'
    : "Newton's first law (inertia): A body stays at rest or in uniform straight-line motion unless a net force acts on it. Key terms: inertia, net force, uniform motion.";
}

export function detectOffSubjectPhysicsQuestion(question: string, subjectId?: string): boolean {
  if (String(subjectId || '') === 'physics') return false;
  return PHYSICS_HINTS.test(question) && !BIO_HINTS.test(question);
}

export function shouldRenderPhotosynthesisCard(question: string, subjectId?: string, subjectName?: string): boolean {
  const q = String(question || '').toLowerCase();
  if (!(q.includes('photosynthesis') || q.includes('photosynthese'))) return false;
  return isBiologySubject(subjectId, subjectName);
}
