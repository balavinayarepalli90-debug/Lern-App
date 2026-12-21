import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type {
  AccessibilityPrefs,
  ComplexityOverride,
  EnergyLevel,
  LanguageMode,
} from '../types/study';

interface AccessibilityModalProps {
  open: boolean;
  accessibility: AccessibilityPrefs;
  languageMode: LanguageMode;
  complexityOverride: ComplexityOverride;
  energyLevel: EnergyLevel;
  onUpdateAccessibility: (patch: Partial<AccessibilityPrefs>) => void;
  onToggleLanguage: (mode: LanguageMode) => void;
  onChangeComplexity: (val: ComplexityOverride) => void;
  onChangeEnergy: (val: EnergyLevel) => void;
  onClose: () => void;
  onToast: (message: string) => void;
}

export const AccessibilityModal: React.FC<AccessibilityModalProps> = ({
  open,
  accessibility,
  languageMode,
  complexityOverride,
  energyLevel,
  onUpdateAccessibility,
  onToggleLanguage,
  onChangeComplexity,
  onChangeEnergy,
  onClose,
  onToast,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggles: { key: keyof AccessibilityPrefs; label: string; shortName: string }[] = [
    { key: 'dyslexiaSpacing', label: 'Dyslexia Spacing', shortName: 'Dyslexia spacing' },
    { key: 'readingRulerActive', label: 'Reading Rule Spotlight', shortName: 'Reading rule' },
    { key: 'highContrastInk', label: 'High Contrast Borders', shortName: 'High contrast' },
    { key: 'largeButtons', label: 'Larger Tap Targets (50px)', shortName: 'Larger tap targets' },
    { key: 'reducedMotion', label: 'Reduced Motion', shortName: 'Reduced motion' },
  ];

  return (
    <div
      className="fixed inset-0 z-[210] flex items-center justify-center p-4 animate-backdrop-in"
      style={{ background: 'rgba(28, 27, 25, 0.45)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Reading and Accessibility"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-[460px] max-h-[88vh] overflow-y-auto rounded-[14px] border p-5 space-y-4 animate-modal-in"
        style={{
          background: 'var(--paper)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-pop)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="m-0 font-serif text-[20px]" style={{ color: 'var(--ink)' }}>
            Reading &amp; Accessibility
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="icon-btn">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {toggles.map((t) => {
            const isOn = Boolean(accessibility[t.key]);
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={isOn}
                onClick={() => {
                  const next = !isOn;
                  onUpdateAccessibility({ [t.key]: next });
                  onToast(`${t.shortName}: ${next ? 'ON' : 'OFF'}`);
                }}
                className={`lh-btn justify-between w-full ${isOn ? 'primary' : ''}`}
              >
                <span>{t.label}</span>
                <span className="font-mono text-[11px]">{isOn ? 'ON' : 'OFF'}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              Language
            </span>
            <div className="inline-flex rounded-full border p-0.5 text-[11px]" style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}>
              <button
                type="button"
                data-compact-target="true"
                onClick={() => onToggleLanguage('en_de')}
                className="px-3 py-1 rounded-full font-semibold"
                style={languageMode === 'en_de' ? { background: 'var(--ink)', color: 'var(--bg)' } : { color: 'var(--muted)' }}
              >
                EN+DE
              </button>
              <button
                type="button"
                data-compact-target="true"
                onClick={() => onToggleLanguage('de_only')}
                className="px-3 py-1 rounded-full font-semibold"
                style={languageMode === 'de_only' ? { background: 'var(--ink)', color: 'var(--bg)' } : { color: 'var(--muted)' }}
              >
                DE
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              Explanation Depth
            </span>
            <div className="flex gap-1">
              {(
                [
                  ['simpler', 'Simpler'],
                  ['my_grade', 'My Grade'],
                  ['deeper', 'Deeper'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  data-compact-target="true"
                  onClick={() => onChangeComplexity(val)}
                  className={`lh-chip ${complexityOverride === val ? 'active' : ''}`}
                  style={{ minHeight: '30px', padding: '2px 10px', fontSize: '11.5px' }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              Energy Level
            </span>
            <div className="flex gap-1">
              {(
                [
                  ['fresh', 'Fresh'],
                  ['normal', 'Normal'],
                  ['fried', 'Fried'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  data-compact-target="true"
                  onClick={() => onChangeEnergy(val)}
                  className={`lh-chip ${energyLevel === val ? 'active' : ''}`}
                  style={{ minHeight: '30px', padding: '2px 10px', fontSize: '11.5px' }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
