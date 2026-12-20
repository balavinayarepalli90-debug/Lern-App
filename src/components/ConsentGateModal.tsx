import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, UserCheck, X } from 'lucide-react';
import type { LanguageMode } from '../types/study';

export type ConsentMode = 'guest_local' | 'age_16_plus' | 'under_16_parent_consented';

export interface DsgvoConsentState {
  mode: ConsentMode;
  decidedAt: string;
  parentalConsentConfirmed: boolean;
  allowCloudAi: boolean;
}

const CONSENT_STORAGE_KEY = 'lernheft_dsgvo_consent_v1';

export function readDsgvoConsent(): DsgvoConsentState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DsgvoConsentState>;
    if (
      parsed.mode === 'guest_local' ||
      parsed.mode === 'age_16_plus' ||
      parsed.mode === 'under_16_parent_consented'
    ) {
      return {
        mode: parsed.mode,
        decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : new Date().toISOString(),
        parentalConsentConfirmed: Boolean(parsed.parentalConsentConfirmed),
        allowCloudAi: Boolean(parsed.allowCloudAi),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDsgvoConsent(state: DsgvoConsentState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore private-browsing quota errors
  }
}

interface ConsentGateModalProps {
  open: boolean;
  languageMode: LanguageMode;
  currentConsent: DsgvoConsentState | null;
  onSaveConsent: (next: DsgvoConsentState) => void;
  onOpenLegal: (page: 'impressum' | 'datenschutz') => void;
  onClose: () => void;
}

export const ConsentGateModal: React.FC<ConsentGateModalProps> = ({
  open,
  languageMode,
  currentConsent,
  onSaveConsent,
  onOpenLegal,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';
  const [selected, setSelected] = useState<ConsentMode>(currentConsent?.mode ?? 'guest_local');
  const [parentChecked, setParentChecked] = useState<boolean>(
    currentConsent?.parentalConsentConfirmed ?? false
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleConfirm = () => {
    if (selected === 'under_16_parent_consented' && !parentChecked) return;
    const next: DsgvoConsentState = {
      mode: selected,
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: selected === 'under_16_parent_consented' && parentChecked,
      allowCloudAi: selected !== 'guest_local',
    };
    saveDsgvoConsent(next);
    onSaveConsent(next);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161513]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsgvo-consent-title"
    >
      <div className="w-full max-w-lg rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#C62828] dark:text-[#E05252]" />
            <h2 id="dsgvo-consent-title" className="font-serif text-base font-semibold">
              {isDe
                ? 'Datenschutz & Altersabfrage (Art. 8 DSGVO)'
                : 'Privacy & Age Gate (Art. 8 GDPR / DSGVO)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isDe ? 'Dialog schließen' : 'Close dialog'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[6px] text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-sm">
          <p className="text-[#57534C] dark:text-[#A39E93] leading-relaxed">
            {isDe
              ? 'Lernheft funktioniert sofort im anonymen Gast-Modus ohne Konto und ohne Datenübertragung. Für optionale KI-Tutor-Anfragen gelten in Deutschland die Anforderungen des Art. 8 DSGVO (ab 16 Jahren oder mit Einwilligung der Erziehungsberechtigten).'
              : 'Lernheft works immediately in anonymous local-only guest mode with zero account creation. Under German Art. 8 DSGVO, optional cloud AI requests require age 16+ or verifiable parental/guardian consent.'}
          </p>

          <div className="space-y-2">
            <label
              className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer ${
                selected === 'guest_local'
                  ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513]'
                  : 'border-[#E6E3DC] dark:border-[#33302A]'
              }`}
            >
              <input
                type="radio"
                name="dsgvo-mode"
                checked={selected === 'guest_local'}
                onChange={() => setSelected('guest_local')}
                className="mt-1 accent-[#1C1B19] dark:accent-[#F0EDE6]"
              />
              <div className="min-w-0">
                <div className="font-medium flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {isDe
                      ? 'Anonymer Gast-Modus (Nur lokal — Empfohlen)'
                      : 'Anonymous Guest Mode (Local-Only — Recommended)'}
                  </span>
                </div>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                  {isDe
                    ? 'Kein Konto, keine Tracking-Cookies, alle Notizen bleiben im Browser. Für jedes Alter sofort nutzbar.'
                    : 'Zero account, zero tracking, all notes stay in your browser. Instant access for all ages.'}
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer ${
                selected === 'age_16_plus'
                  ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513]'
                  : 'border-[#E6E3DC] dark:border-[#33302A]'
              }`}
            >
              <input
                type="radio"
                name="dsgvo-mode"
                checked={selected === 'age_16_plus'}
                onChange={() => setSelected('age_16_plus')}
                className="mt-1 accent-[#1C1B19] dark:accent-[#F0EDE6]"
              />
              <div className="min-w-0">
                <div className="font-medium flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    {isDe
                      ? 'Ich bin mindestens 16 Jahre alt'
                      : 'I am 16 years old or older'}
                  </span>
                </div>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                  {isDe
                    ? 'Aktiviert optionale KI-Tutor-Antworten ohne personenbezogene Schülerdaten.'
                    : 'Enables optional cloud AI Tutor responses with anonymized prompts (no personal PII).'}
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer ${
                selected === 'under_16_parent_consented'
                  ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513]'
                  : 'border-[#E6E3DC] dark:border-[#33302A]'
              }`}
            >
              <input
                type="radio"
                name="dsgvo-mode"
                checked={selected === 'under_16_parent_consented'}
                onChange={() => setSelected('under_16_parent_consented')}
                className="mt-1 accent-[#1C1B19] dark:accent-[#F0EDE6]"
              />
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  {isDe
                    ? 'Unter 16 Jahre (mit Einwilligung der Eltern / Art. 8 DSGVO)'
                    : 'Under 16 (with parental/guardian consent — Art. 8 DSGVO)'}
                </div>
                {selected === 'under_16_parent_consented' && (
                  <label className="mt-2 flex items-start gap-2 text-xs text-[#1C1B19] dark:text-[#F0EDE6] bg-[#FFFFFF] dark:bg-[#1F1E1B] border border-[#E6E3DC] dark:border-[#33302A] rounded-[6px] p-2.5">
                    <input
                      type="checkbox"
                      checked={parentChecked}
                      onChange={(e) => setParentChecked(e.target.checked)}
                      aria-label={
                        isDe
                          ? 'Einwilligung der Erziehungsberechtigten gemäß Art. 8 DSGVO bestätigen'
                          : 'Confirm parental or guardian consent under Art. 8 DSGVO'
                      }
                      className="mt-0.5 accent-[#1C1B19] dark:accent-[#F0EDE6]"
                    />
                    <span>
                      {isDe
                        ? 'Ich bestätige als Erziehungsberechtigte/r meine Einwilligung zur Nutzung der optionalen KI-Lernhilfe ohne Speicherung von Klarnamen.'
                        : 'As parent/legal guardian, I consent to optional AI study assistance with anonymized prompts (no real names stored).'}
                    </span>
                  </label>
                )}
              </div>
            </label>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs text-[#57534C] dark:text-[#A39E93]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('impressum');
              }}
              className="underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              Impressum (§ 5 DDG)
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('datenschutz');
              }}
              className="underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              Datenschutz
            </button>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={selected === 'under_16_parent_consented' && !parentChecked}
            className="min-h-[44px] px-4 rounded-[6px] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513] text-xs font-semibold disabled:opacity-40"
          >
            {isDe ? 'Auswahl speichern' : 'Save & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
