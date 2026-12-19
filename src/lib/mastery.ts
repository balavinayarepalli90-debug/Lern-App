export type MasteryLevel = 'new' | 'shaky' | 'solid' | 'examReady';

export interface MasteryCounts {
  new: number;
  shaky: number;
  solid: number;
  examReady: number;
}

export function countMastery(levels: MasteryLevel[]): MasteryCounts {
  return {
    new: levels.filter((level) => level === 'new').length,
    shaky: levels.filter((level) => level === 'shaky').length,
    solid: levels.filter((level) => level === 'solid').length,
    examReady: levels.filter((level) => level === 'examReady').length,
  };
}

export function formatMastery(counts: MasteryCounts): string {
  return `${counts.new}/${counts.shaky}/${counts.solid}/${counts.examReady}`;
}

export function revealSolution(counts: MasteryCounts): MasteryCounts {
  return { ...counts };
}

export function rateCard(levels: MasteryLevel[], index: number, next: MasteryLevel): MasteryLevel[] {
  return levels.map((level, i) => (i === index ? next : level));
}
