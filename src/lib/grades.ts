import type { GradeBand } from '../types';

export function germanNoteFromPoints(awarded: number, table: GradeBand[]): number {
  const sorted = [...table].sort((a, b) => b.minPoints - a.minPoints);
  for (const band of sorted) {
    if (awarded + 1e-9 >= band.minPoints) return band.note;
  }
  return 6;
}

export function noteLabel(note: number): string {
  const labels: Record<number, string> = {
    1: 'Note 1',
    2: 'Note 2',
    3: 'Note 3',
    4: 'Note 4',
    5: 'Note 5',
    6: 'Note 6',
  };
  return labels[Math.round(note)] ?? `Note ${note}`;
}

export function percentOf(awarded: number, max: number): number {
  if (max <= 0) return 0;
  return Math.round((awarded / max) * 1000) / 10;
}
