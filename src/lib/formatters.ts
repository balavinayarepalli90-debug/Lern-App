export function formatOpenBossCards(count: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  const noun = safe === 1 ? 'card' : 'cards';
  return `${safe} Mistake Boss ${noun} open`;
}

export function formatProfileCountLabel(count: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  return `Alle ${safe} Profile`;
}
