export interface AllowlistedProvider {
  id: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  hosts: string[];
  gradeMin: number;
  gradeMax: number;
}

export const ALLOWLIST: AllowlistedProvider[] = [
  {
    id: 'curriculum-official',
    name: 'Official curriculum',
    tier: 1,
    hosts: ['bildungsserver.berlin-brandenburg.de', 'isb.bayern.de'],
    gradeMin: 7,
    gradeMax: 10,
  },
  {
    id: 'leifi',
    name: 'LEIFIphysik',
    tier: 2,
    hosts: ['leifiphysik.de', 'www.leifiphysik.de'],
    gradeMin: 7,
    gradeMax: 10,
  },
  {
    id: 'khan',
    name: 'Khan Academy',
    tier: 2,
    hosts: ['khanacademy.org', 'www.khanacademy.org', 'de.khanacademy.org'],
    gradeMin: 6,
    gradeMax: 10,
  },
  {
    id: 'publisher',
    name: 'Publisher summary',
    tier: 3,
    hosts: ['klett.de', 'www.klett.de', 'cornelsen.de'],
    gradeMin: 5,
    gradeMax: 13,
  },
  {
    id: 'lernheft-note',
    name: 'Lernheft study note',
    tier: 4,
    hosts: ['lernheft.local'],
    gradeMin: 8,
    gradeMax: 8,
  },
];

export const UNTRUSTED_HOST_MARKERS = [
  'blogspot.',
  'wordpress.com',
  'forum.',
  'reddit.com',
  'gutefrage.net',
  'seo-blog',
  'homework-help',
];
