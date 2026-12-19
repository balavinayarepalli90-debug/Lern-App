import type { AllowlistedProvider } from "../types/sources";

export const ALLOWLISTED_PROVIDERS: AllowlistedProvider[] = [
  {
    id: "rlp-berlin-brandenburg",
    name: "Rahmenlehrplan Berlin-Brandenburg",
    tier: 1,
    subjects: [
      "physics",
      "math",
      "german",
      "biology",
      "politische_bildung",
      "wat",
      "english",
      "history",
    ],
    gradeMin: 7,
    gradeMax: 10,
  },
  {
    id: "bpb-grade8",
    name: "bpb civic education",
    tier: 1,
    subjects: ["politische_bildung", "history"],
    gradeMin: 7,
    gradeMax: 10,
  },
  {
    id: "leifi-physik",
    name: "LEIFIphysik",
    tier: 2,
    subjects: ["physics"],
    gradeMin: 7,
    gradeMax: 10,
  },
  {
    id: "khan-academy-de",
    name: "Khan Academy",
    tier: 2,
    subjects: ["math", "biology", "physics"],
    gradeMin: 6,
    gradeMax: 10,
  },
  {
    id: "textbook-summary",
    name: "Citable textbook summary",
    tier: 3,
    subjects: [
      "physics",
      "math",
      "german",
      "biology",
      "politische_bildung",
      "wat",
      "english",
      "history",
    ],
    gradeMin: 7,
    gradeMax: 9,
  },
  {
    id: "lernheft-reference-card",
    name: "Lernheft reference card",
    tier: 4,
    subjects: [
      "physics",
      "math",
      "german",
      "biology",
      "politische_bildung",
      "wat",
      "english",
      "history",
    ],
    gradeMin: 8,
    gradeMax: 8,
  },
];

export const BLOCKED_PROVIDER_HINTS = [
  "forum",
  "blog",
  "reddit",
  "gutefrage",
  "hausaufgaben",
  "anonymous",
  "university",
  "oberstufe-only",
];

export function findProvider(id: string): AllowlistedProvider | undefined {
  return ALLOWLISTED_PROVIDERS.find((p) => p.id === id);
}

export function isAllowlistedProvider(
  id: string,
  subject: AllowlistedProvider["subjects"][number],
  grade: number,
): boolean {
  const provider = findProvider(id);
  if (!provider) return false;
  if (!provider.subjects.includes(subject)) return false;
  return grade >= provider.gradeMin && grade <= provider.gradeMax;
}
