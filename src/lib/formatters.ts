export function formatOpenBossCards(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  const noun = safe === 1 ? 'card' : 'cards';
  return `${safe} Mistake Boss ${noun} open`;
}

export function formatProfileCountLabel(count: number): string {
  return `Alle ${Math.max(0, Math.floor(count))} Profile`;
}

export function formatPoints(value: number): string {
  return value.toFixed(1).replace('.', ',');
}
