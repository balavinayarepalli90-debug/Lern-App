import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, UserCheck, X } from 'lucide-react';
import type { LanguageMode } from '../types/study';
import {
  type ConsentMode,
  type DsgvoConsentState,
  readDsgvoConsent,
  saveDsgvoConsent,
  isCloudAiPermitted,
} from '../lib/consentGate';

export type { ConsentMode, DsgvoConsentState };
export { readDsgvoConsent, saveDsgvoConsent, isCloudAiPermitted };

type ModalChoice = 'guest_local' | 'age_16_plus' | 'under_16';

interface ConsentGateModalProps {
  open: boolean;
  languageMode: LanguageMode;
  currentConsent: DsgvoConsentState | null;
  contextReason?: 'ai_action' | 'settings';
  onSaveConsent: (next: DsgvoConsentState) => void;
  onOpenLegal: (page: 'impressum' | 'datenschutz') => void;
  onClose: () => void;
}

export const ConsentGateModal: React.FC<ConsentGateModalProps> = ({
  open,
  languageMode,
  currentConsent,
  contextReason = 'settings',
  onSaveConsent,
  onOpenLegal,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';
  const [selected, setSelected] = useState<ModalChoice>('guest_local');

  useEffect(() => {
    if (!open) return;
    if (currentConsent?.mode === 'age_16_plus') {
      setSelected('age_16_plus');
    } else if (
      currentConsent?.mode === 'under_16_parent_consented' ||
      currentConsent?.mode === 'under_16_blocked'
    ) {
      setSelected('under_16');
    } else {
      setSelected('guest_local');
    }
  }, [open, currentConsent]);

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
    let next: DsgvoConsentState;
    if (selected === 'age_16_plus') {
      next = {
        mode: 'age_16_plus',
        decidedAt: new Date().toISOString(),
        parentalConsentConfirmed: false,
        allowCloudAi: true,
      };
    } else if (selected === 'under_16') {
      next = {
        mode: 'under_16_blocked',
        decidedAt: new Date().toISOString(),
        parentalConsentConfirmed: false,
        allowCloudAi: false,
      };
    } else {
      next = {
        mode: 'guest_local',
        decidedAt: new Date().toISOString(),
        parentalConsentConfirmed: false,
        allowCloudAi: false,
      };
    }

    const saved = saveDsgvoConsent(next);
    onSaveConsent(saved);
  };

  const confirmLabel =
    selected === 'under_16'
      ? isDe
        ? 'Lokal bleiben (Unter 16)'
        : 'Stay Local-Only (Under 16)'
      : selected === 'guest_local'
        ? isDe
          ? 'Lokal fortfahren'
          : 'Continue Local-Only'
        : isDe
          ? 'Auswahl speichern'
          : 'Save & Continue';

  return (
    <div
      className="fixed inset-0 z-[260] bg-[#161513]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsgvo-consent-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6]">
        <div className="px-5 py-4 border-b border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#C62828] dark:text-[#E05252]" />
            <h2 id="dsgvo-consent-title" className="font-serif text-base font-semibold m-0">
              {isDe
                ? 'Datenschutz & Altersabfrage (Art. 8 DSGVO)'
                : 'Privacy & Age Gate (Art. 8 GDPR / DSGVO)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isDe ? 'Dialog schließen' : 'Close dialog'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[6px] text-[#57534C] dark:text-[#B8B2A6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-sm">
          {contextReason === 'ai_action' && (
            <div className="rounded-[8px] border border-[#C62828]/25 dark:border-[#E05252]/35 bg-[#FDF2F2] dark:bg-[#2A1B1B] px-3 py-2 text-xs leading-relaxed text-[#7F1D1D] dark:text-[#F5B5B5]">
              {isDe
                ? 'Bevor eine optionale Cloud-KI-Anfrage gestartet wird, brauchen wir kurz deine Alters- und Datenschutzauswahl. Im Gast-Modus oder unter 16 Jahren beantworten wir deine Frage sofort lokal — ganz ohne Server-Anfrage.'
                : 'Before any optional cloud AI request is sent, please confirm your age and privacy choice. Local-Only Guest and Under-16 modes answer right inside your browser with zero cloud requests.'}
            </div>
          )}

          <p className="text-[#57534C] dark:text-[#B8B2A6] leading-relaxed m-0">
            {isDe
              ? 'Lernheft funktioniert sofort im anonymen Gast-Modus ohne Konto und ohne Datenübertragung. Nach Art. 8 DSGVO stehen optionale Cloud-KI-Anfragen nur ab 16 Jahren zur Verfügung; unter 16 Jahren bleibt Lernheft automatisch im lokalen Modus.'
              : 'Lernheft works immediately in anonymous local-only guest mode with zero account creation. Under German Art. 8 DSGVO, optional cloud AI is only enabled for learners aged 16+; under 16 stays strictly local-only.'}
          </p>

          <div className="space-y-2">
            <label
              className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer min-h-[44px] ${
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
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isDe
                      ? 'Anonymer Gast-Modus (Nur lokal — Empfohlen)'
                      : 'Anonymous Guest Mode (Local-Only — Recommended)'}
                  </span>
                </div>
                <p className="text-xs text-[#57534C] dark:text-[#B8B2A6] mt-0.5 mb-0">
                  {isDe
                    ? 'Kein Konto, keine Tracking-Cookies, keine Cloud-KI-Anfragen. Alle Notizen bleiben im Browser.'
                    : 'No account, zero tracking, zero cloud AI requests. All notes stay in your browser.'}
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer min-h-[44px] ${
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
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isDe ? 'Ich bin mindestens 16 Jahre alt' : 'I am 16 years old or older'}
                  </span>
                </div>
                <p className="text-xs text-[#57534C] dark:text-[#B8B2A6] mt-0.5 mb-0">
                  {isDe
                    ? 'Aktiviert optionale Cloud-KI-Antworten ohne Speicherung personenbezogener Schülerdaten.'
                    : 'Enables optional cloud AI responses with anonymized prompts (no personal PII).'}
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer min-h-[44px] ${
                selected === 'under_16'
                  ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513]'
                  : 'border-[#E6E3DC] dark:border-[#33302A]'
              }`}
            >
              <input
                type="radio"
                name="dsgvo-mode"
                checked={selected === 'under_16'}
                onChange={() => setSelected('under_16')}
                className="mt-1 accent-[#1C1B19] dark:accent-[#F0EDE6]"
              />
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  {isDe ? 'Ich bin unter 16 Jahre alt (Art. 8 DSGVO)' : 'I am under 16 years old (Art. 8 DSGVO)'}
                </div>
                <p className="text-xs text-[#57534C] dark:text-[#B8B2A6] mt-0.5 mb-0">
                  {isDe
                    ? 'Unter 16 Jahren bleibt Cloud-KI dauerhaft deaktiviert. Lokaler Tutor, Whiteboard und Fachquellen-Abgleich funktionieren vollständig im Browser.'
                    : 'Under 16 stays strictly local-only with cloud AI disabled. The local tutor, Whiteboard, and encyclopedia cross-check all work right in your browser.'}
                </p>
              </div>
            </label>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#57534C] dark:text-[#B8B2A6]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('impressum');
              }}
              className="inline-flex items-center px-2 underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] min-h-[44px]"
            >
              Impressum
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('datenschutz');
              }}
              className="inline-flex items-center px-2 underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] min-h-[44px]"
            >
              Datenschutz
            </button>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[44px] px-4 rounded-[6px] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513] text-xs font-semibold"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
