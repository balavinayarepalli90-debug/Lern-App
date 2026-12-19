export interface GradeItem {
  id: string;
  prompt: string;
  maxPoints: number;
  keywords: string[];
  requireUnit?: string;
  requireAnswerSentence?: boolean;
}

export interface GradeResult {
  itemId: string;
  earned: number;
  maxPoints: number;
  notes: string[];
}

export interface PaperGrade {
  items: GradeResult[];
  earned: number;
  maxPoints: number;
  note: string;
}

const EMPTY_MARKERS = ["", "(keine antwort eingetragen)", "keine antwort eingetragen"];

export function isEmptyAnswer(text: string): boolean {
  return EMPTY_MARKERS.includes(text.trim().toLowerCase());
}

export function gradeItem(item: GradeItem, answer: string): GradeResult {
  if (isEmptyAnswer(answer)) {
    return {
      itemId: item.id,
      earned: 0,
      maxPoints: item.maxPoints,
      notes: ["Empty answer scores 0 / max."],
    };
  }

  const lower = answer.toLowerCase();
  let earned = item.maxPoints;
  const notes: string[] = [];
  const hits = item.keywords.filter((k) => lower.includes(k.toLowerCase())).length;
  if (hits === 0) {
    earned = 0;
    notes.push("Required lesson wording is missing.");
  } else if (hits < item.keywords.length) {
    earned = Math.max(0, item.maxPoints - 0.5 * (item.keywords.length - hits));
    notes.push("Some required pieces are missing.");
  }

  if (item.requireUnit && !lower.includes(item.requireUnit.toLowerCase())) {
    earned = Math.max(0, earned - 0.5);
    notes.push(`Unit ${item.requireUnit} is missing.`);
  }
  if (item.requireAnswerSentence && !/(also|daher|somit|antwort)/i.test(answer)) {
    earned = Math.max(0, earned - 0.5);
    notes.push("Antwortsatz is missing.");
  }

  earned = Math.min(item.maxPoints, Math.round(earned * 2) / 2);
  return { itemId: item.id, earned, maxPoints: item.maxPoints, notes };
}

export function noteFromPoints(earned: number, maxPoints: number): string {
  if (maxPoints <= 0) return "6";
  const ratio = earned / maxPoints;
  if (earned === 0) return "6";
  if (ratio >= 0.96) return "1";
  if (ratio >= 0.8) return "2";
  if (ratio >= 0.65) return "3";
  if (ratio >= 0.5) return "4";
  if (ratio >= 0.2) return "5";
  return "6";
}

export function gradePaper(items: GradeItem[], answers: Record<string, string>): PaperGrade {
  const results = items.map((item) => gradeItem(item, answers[item.id] ?? ""));
  const earned = results.reduce((sum, r) => sum + r.earned, 0);
  const maxPoints = results.reduce((sum, r) => sum + r.maxPoints, 0);
  return {
    items: results,
    earned,
    maxPoints,
    note: noteFromPoints(earned, maxPoints),
  };
}

export function whatIf(
  paper: PaperGrade,
  itemId: string,
  nextEarned: number,
): PaperGrade {
  const items = paper.items.map((item) =>
    item.itemId === itemId
      ? { ...item, earned: Math.max(0, Math.min(item.maxPoints, nextEarned)) }
      : item,
  );
  const earned = items.reduce((sum, r) => sum + r.earned, 0);
  return { ...paper, items, earned, note: noteFromPoints(earned, paper.maxPoints) };
}
