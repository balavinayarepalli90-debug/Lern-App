import { VALID_DOTS, type ZenoFolder } from './types';

export { type ZenoFolder, type ZenoView } from './types';

export function sanitizeFoldersFromStorage(raw: unknown): ZenoFolder[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((f) => f && typeof (f as ZenoFolder).code === 'string')
    .map((f) => {
      const row = f as ZenoFolder;
      return {
        code: row.code.trim().toUpperCase().slice(0, 6),
        name: row.name?.trim()?.slice(0, 32) || row.code,
        dot: VALID_DOTS.includes(row.dot) ? row.dot : 'coral',
      };
    });
}