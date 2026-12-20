export function daysUntil(iso: string): number {
  const target = new Date(`${iso}T12:00:00`);
  const now = new Date();
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

export function formatLekDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}
