import type { SubjectCode } from '../types/chat';
import type { SubjectId } from '../types/study';

export interface SubjectPalette {
  code: SubjectCode;
  short: string;
  name: string;
  nameDe: string;
  teacherCode: string;
  hubId?: SubjectId;
  accentVar: string;
  tintVar: string;
}

export const SUBJECT_PALETTE: SubjectPalette[] = [
  { code: 'Ph', short: 'Ph', name: 'Physics', nameDe: 'Physik', teacherCode: 'T-PHY', hubId: 'physics', accentVar: '--subject-physics', tintVar: '--tint-physics' },
  { code: 'Ma', short: 'Ma', name: 'Math', nameDe: 'Mathematik', teacherCode: 'T-MATH', hubId: 'math', accentVar: '--subject-math', tintVar: '--tint-math' },
  { code: 'Deu', short: 'Deu', name: 'German', nameDe: 'Deutsch', teacherCode: 'T-DEU', hubId: 'german', accentVar: '--subject-german', tintVar: '--tint-german' },
  { code: 'Eng', short: 'Eng', name: 'English', nameDe: 'Englisch', teacherCode: 'T-ENG', hubId: 'english', accentVar: '--subject-english', tintVar: '--tint-english' },
  { code: 'Ges', short: 'Ges', name: 'History', nameDe: 'Geschichte', teacherCode: 'T-HIS', hubId: 'history', accentVar: '--subject-history', tintVar: '--tint-history' },
  { code: 'Bio', short: 'Bio', name: 'Biology', nameDe: 'Biologie', teacherCode: 'T-BIO', hubId: 'biology', accentVar: '--subject-biology', tintVar: '--tint-biology' },
  { code: 'Sp', short: 'Sp', name: 'Sport', nameDe: 'Sport', teacherCode: 'T-SP', accentVar: '--subject-sport', tintVar: '--tint-sport' },
  { code: 'FRZ', short: 'FRZ', name: 'French', nameDe: 'Französisch', teacherCode: 'T-FRZ', accentVar: '--subject-french', tintVar: '--tint-french' },
  { code: 'PB', short: 'PB', name: 'Political Education', nameDe: 'Politische Bildung', teacherCode: 'T-PB', hubId: 'politische_bildung', accentVar: '--subject-politics', tintVar: '--tint-politics' },
  { code: 'Geo', short: 'Geo', name: 'Geography', nameDe: 'Geografie', teacherCode: 'T-GEO', accentVar: '--subject-geography', tintVar: '--tint-geography' },
  { code: 'LER', short: 'LER', name: 'Ethics', nameDe: 'LER', teacherCode: 'T-LER', accentVar: '--subject-ethics', tintVar: '--tint-ethics' },
  { code: 'Rel', short: 'Rel', name: 'Religion', nameDe: 'Religion', teacherCode: 'T-REL', accentVar: '--subject-religion', tintVar: '--tint-religion' },
];

export function subjectByCode(code: SubjectCode): SubjectPalette {
  return SUBJECT_PALETTE.find((item) => item.code === code) ?? SUBJECT_PALETTE[0]!;
}

export const BUNDESLAND_NAMES: Record<string, string> = {
  BW: 'Baden-Württemberg',
  BY: 'Bayern',
  BE: 'Berlin',
  BB: 'Brandenburg',
  HB: 'Bremen',
  HH: 'Hamburg',
  HE: 'Hessen',
  MV: 'Mecklenburg-Vorpommern',
  NI: 'Niedersachsen',
  NW: 'Nordrhein-Westfalen',
  RP: 'Rheinland-Pfalz',
  SL: 'Saarland',
  SN: 'Sachsen',
  ST: 'Sachsen-Anhalt',
  SH: 'Schleswig-Holstein',
  TH: 'Thüringen',
};
