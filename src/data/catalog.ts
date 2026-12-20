import type { SubjectId, SubjectMeta } from '../types';

export const SUBJECTS: SubjectMeta[] = [
  { id: 'physics', name: 'Physics', nameDe: 'Physik', accent: '#3B5B7A', category: 'stem_calc' },
  { id: 'math', name: 'Math', nameDe: 'Mathematik', accent: '#3A5F4C', category: 'stem_calc' },
  { id: 'german', name: 'German', nameDe: 'Deutsch', accent: '#8C5638', category: 'language' },
  { id: 'biology', name: 'Biology', nameDe: 'Biologie', accent: '#52663D', category: 'science_lab' },
  { id: 'politics', name: 'Politische Bildung', nameDe: 'Politische Bildung', accent: '#6B5344', category: 'humanities' },
  { id: 'wat', name: 'WAT', nameDe: 'WAT', accent: '#4A5A48', category: 'economy' },
  { id: 'english', name: 'English', nameDe: 'Englisch', accent: '#4D6660', category: 'language' },
  { id: 'history', name: 'History', nameDe: 'Geschichte', accent: '#8B6D38', category: 'humanities' },
];

export function subjectMeta(id: SubjectId): SubjectMeta {
  return SUBJECTS.find((item) => item.id === id) ?? SUBJECTS[0]!;
}

export async function loadHub(id: SubjectId) {
  switch (id) {
    case 'physics':
      return (await import('./physics')).physicsHub;
    case 'biology':
      return (await import('./biology')).biologyHub;
    case 'math':
      return (await import('./math')).mathHub;
    case 'german':
      return (await import('./german')).germanHub;
    case 'english':
      return (await import('./english')).englishHub;
    case 'history':
      return (await import('./history')).historyHub;
    case 'politics':
      return (await import('./politics')).politicsHub;
    case 'wat':
      return (await import('./wat')).watHub;
  }
}
