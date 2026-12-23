export type ConsentMode =
  | 'guest_local'
  | 'under_16_blocked'
  | 'age_16_plus'
  | 'under_16_parent_consented';

export interface DsgvoConsentState {
  mode: ConsentMode;
  decidedAt: string;
  parentalConsentConfirmed: boolean;
  allowCloudAi: boolean;
}

export const CONSENT_STORAGE_KEY = 'lernheft_dsgvo_consent_v1';
export const CONSENT_CHANGED_EVENT = 'lernheft-consent-changed';

type ConsentRequester = () => Promise<DsgvoConsentState | null>;

let activeRequester: ConsentRequester | null = null;
let inflightPrompt: Promise<DsgvoConsentState | null> | null = null;

function isValidMode(mode: unknown): mode is ConsentMode {
  return (
    mode === 'guest_local' ||
    mode === 'under_16_blocked' ||
    mode === 'age_16_plus' ||
    mode === 'under_16_parent_consented'
  );
}

export function normalizeConsentState(
  raw: Partial<DsgvoConsentState> | null | undefined
): DsgvoConsentState | null {
  if (!raw || !isValidMode(raw.mode)) return null;
  const parentalConsentConfirmed =
    raw.mode === 'under_16_parent_consented' && Boolean(raw.parentalConsentConfirmed);
  const allowCloudAi =
    raw.mode === 'age_16_plus' ||
    (raw.mode === 'under_16_parent_consented' && parentalConsentConfirmed);

  return {
    mode: raw.mode,
    decidedAt: typeof raw.decidedAt === 'string' && raw.decidedAt ? raw.decidedAt : new Date().toISOString(),
    parentalConsentConfirmed,
    allowCloudAi,
  };
}

export function readDsgvoConsent(): DsgvoConsentState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DsgvoConsentState>;
    return normalizeConsentState(parsed);
  } catch {
    return null;
  }
}

export function saveDsgvoConsent(state: DsgvoConsentState): DsgvoConsentState {
  const normalized = normalizeConsentState(state) ?? {
    mode: 'guest_local',
    decidedAt: new Date().toISOString(),
    parentalConsentConfirmed: false,
    allowCloudAi: false,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore private-browsing quota errors
    }
    try {
      window.dispatchEvent(new CustomEvent<DsgvoConsentState>(CONSENT_CHANGED_EVENT, { detail: normalized }));
    } catch {
      // Ignore CustomEvent issues in restricted environments
    }
  }
  return normalized;
}

export function isCloudAiPermitted(consent: DsgvoConsentState | null = readDsgvoConsent()): boolean {
  if (!consent) return false;
  if (!consent.allowCloudAi) return false;
  if (consent.mode === 'age_16_plus') return true;
  if (consent.mode === 'under_16_parent_consented' && consent.parentalConsentConfirmed) return true;
  return false;
}

export function getConsentSummaryLabel(consent: DsgvoConsentState | null, isDe: boolean): string {
  if (!consent) {
    return isDe ? 'Noch nicht festgelegt (nur lokal)' : 'Not set yet (local-only)';
  }
  switch (consent.mode) {
    case 'age_16_plus':
      return isDe ? 'Ab 16 · Cloud-KI erlaubt' : '16+ · Cloud AI allowed';
    case 'under_16_parent_consented':
      return consent.parentalConsentConfirmed
        ? isDe
          ? 'Unter 16 · Eltern haben zugestimmt'
          : 'Under 16 · Parental consent confirmed'
        : isDe
          ? 'Unter 16 · Nur lokal (Elternzustimmung offen)'
          : 'Under 16 · Local-only (awaiting parental consent)';
    case 'under_16_blocked':
      return isDe ? 'Unter 16 · Cloud-KI blockiert (nur lokal)' : 'Under 16 · Cloud AI blocked (local-only)';
    case 'guest_local':
    default:
      return isDe ? 'Anonymer Gast · Nur lokal' : 'Anonymous guest · Local-only';
  }
}

export function registerConsentRequester(requester: ConsentRequester): () => void {
  activeRequester = requester;
  return () => {
    if (activeRequester === requester) {
      activeRequester = null;
    }
  };
}

/**
 * Ensures Art. 8 DSGVO consent is decided before ANY /api/gemini/* request.
 * - If a decision is already persisted, returns immediately without re-prompting.
 * - If no decision exists yet and the modal requester is mounted, opens it once
 *   (deduping concurrent calls) and awaits the user's choice.
 * - If no requester is mounted (e.g. headless unit tests), fails closed (false).
 */
export async function ensureCloudAiConsent(): Promise<boolean> {
  const existing = readDsgvoConsent();
  if (existing !== null) {
    return isCloudAiPermitted(existing);
  }
  if (!activeRequester) {
    return false;
  }
  if (!inflightPrompt) {
    const requester = activeRequester;
    inflightPrompt = Promise.resolve()
      .then(() => requester())
      .catch(() => null)
      .finally(() => {
        inflightPrompt = null;
      });
  }
  const decided = await inflightPrompt;
  return isCloudAiPermitted(decided);
}
