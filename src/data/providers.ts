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
      "politics",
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
    subjects: ["politics", "history"],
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
      "politics",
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
      "politics",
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

export interface HostAllowlistedProvider {
  id: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  hosts: string[];
  gradeMin: number;
  gradeMax: number;
}

export const ALLOWLIST: HostAllowlistedProvider[] = [
  {
    id: "curriculum-official",
    name: "Official curriculum",
    tier: 1,
    hosts: ["bildungsserver.berlin-brandenburg.de", "isb.bayern.de"],
    gradeMin: 7,
    gradeMax: 10,
  },
  {
    id: "leifi",
    name: "LEIFIphysik",
    tier: 2,
    hosts: ["leifiphysik.de", "www.leifiphysik.de"],
    gradeMin: 7,
    gradeMax: 10,
  },
  {
    id: "khan",
    name: "Khan Academy",
    tier: 2,
    hosts: ["khanacademy.org", "www.khanacademy.org", "de.khanacademy.org"],
    gradeMin: 6,
    gradeMax: 10,
  },
  {
    id: "publisher",
    name: "Publisher summary",
    tier: 3,
    hosts: ["klett.de", "www.klett.de", "cornelsen.de"],
    gradeMin: 5,
    gradeMax: 13,
  },
  {
    id: "lernheft-note",
    name: "Lernheft study note",
    tier: 4,
    hosts: ["lernheft.local"],
    gradeMin: 8,
    gradeMax: 8,
  },
];

export const UNTRUSTED_HOST_MARKERS = [
  "blogspot.",
  "wordpress.com",
  "forum.",
  "reddit.com",
  "gutefrage.net",
  "seo-blog",
  "homework-help",
];

