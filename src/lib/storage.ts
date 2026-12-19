export const STORAGE_KEY = 'lernheft.v2';

export interface PersistedState {
  version: 2;
  subjectId: string;
  toolId: string;
  language: 'bilingual' | 'de';
  theme: 'light' | 'dark';
  cardIndex: number;
  mastery: string[];
  strictness: number;
  sources: Array<{ id: string; origin: string; spans?: unknown[] }>;
}

export const DEMO_SEED: PersistedState = {
  version: 2,
  subjectId: 'physics',
  toolId: 'workspace',
  language: 'bilingual',
  theme: 'light',
  cardIndex: 0,
  mastery: ['new', 'new', 'shaky', 'shaky', 'solid', 'solid', 'examReady'],
  strictness: 97.5,
  sources: [{ id: 'ph-s1', origin: 'teacher', spans: [] }],
};

export function migrateState(raw: unknown): PersistedState {
  if (!raw || typeof raw !== 'object') return { ...DEMO_SEED };
  const value = raw as Partial<PersistedState> & { version?: number };
  const sources = Array.isArray(value.sources)
    ? value.sources.map((source) => ({
        id: source.id,
        origin: source.origin ?? 'teacher',
        spans: Array.isArray(source.spans) ? source.spans : [],
      }))
    : DEMO_SEED.sources;
  return {
    ...DEMO_SEED,
    ...value,
    version: 2,
    sources,
  };
}

export function loadState(storage: Pick<Storage, 'getItem'> = localStorage): PersistedState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEMO_SEED };
    return migrateState(JSON.parse(raw));
  } catch {
    return { ...DEMO_SEED };
  }
}

export function saveState(
  state: PersistedState,
  storage: Pick<Storage, 'setItem'> = localStorage,
): { ok: boolean; warning?: string } {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
    return { ok: false, warning: quota ? 'Storage full — progress kept in memory.' : 'Could not persist progress.' };
  }
}
