export function pluralizeCard(count: number): string {
  const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return n === 1 ? '1 Mistake Boss card open' : `${n} Mistake Boss cards open`;
}

export function weakSpotsLabel(count: number): string {
  return pluralizeCard(count);
}
