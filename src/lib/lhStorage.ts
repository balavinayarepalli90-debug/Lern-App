export const LH_KEYS = {
  theme: 'lh.v2.theme',
  slots: 'lh.v2.timetable.slots',
  tasks: 'lh.v2.timetable.tasks',
  setup: 'lh.v2.timetable.setup',
  threads: 'lh.v2.chat.threads',
  drafts: 'lh.v2.chat.drafts',
  flashcards: 'lh.v2.flashcards',
  holdHint: 'lh.v2.tt.holdHintDismissed',
  notes: 'lh.v2.notes',
  dyslexia: 'lh.v2.dyslexia',
  language: 'lh.v2.language',
  shares: 'lh.v2.chat.shares',
} as const;

export interface StorageEnvelope<T> {
  version: 2;
  data: T;
}

export function readVersioned<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as StorageEnvelope<T> | T;
    if (parsed && typeof parsed === 'object' && 'version' in parsed && 'data' in parsed) {
      return (parsed as StorageEnvelope<T>).data;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeVersioned<T>(key: string, data: T): boolean {
  try {
    const envelope: StorageEnvelope<T> = { version: 2, data };
    localStorage.setItem(key, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function exportBackup(payload: Record<string, unknown>): string {
  const safe = { ...payload };
  delete safe.apiKey;
  delete safe.geminiKey;
  return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), ...safe }, null, 2);
}
