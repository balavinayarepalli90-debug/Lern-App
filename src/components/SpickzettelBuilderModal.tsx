import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { SubjectHub } from '../types/study';

interface SpickzettelBuilderModalProps {
  open: boolean;
  subjects: SubjectHub[];
  activeSubjectId: string;
  onClose: () => void;
  onOpenFullA4Sheet: () => void;
  onToast: (message: string) => void;
}

const SPICK_STORAGE_KEY = 'lernheft_spickzettel_bullets_v1';

const DEFAULT_FORMULAS: Record<string, string> = {
  biology: '6 CO₂ + 6 H₂O + Light → C₆H₁₂O₆ + 6 O₂',
  physics: 'F = m · a   |   F = D · s   |   F_Zug = F_G / n',
  math: 'f(x) = m · x + b   |   m = Δy / Δx   |   U = 2 · π · r',
  german: 'Einleitung → Hauptteil (These + Beleg) → Schluss',
  english: 'Topic Sentence → Evidence → Concluding Sentence',
  history: 'Quelle einordnen → Ursachen & Folgen → Sach-/Werturteil',
  politische_bildung: 'Recht → Fallbeispiel → Folge 1 → Folge 2',
  wat: 'Rechnung → ehrlich runden → „weil“-Antwortsatz',
};

const DEFAULT_BULLETS: Record<string, string[]> = {
  biology: [
    'Where: Chloroplasts in leaf cells.',
    'Pigment: Chlorophyll traps sunlight.',
    'Outputs: Glucose (food) + Oxygen (air).',
  ],
};

function loadBulletsMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(SPICK_STORAGE_KEY);
    if (!raw) return DEFAULT_BULLETS;
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_BULLETS;
}

export const SpickzettelBuilderModal: React.FC<SpickzettelBuilderModalProps> = ({
  open,
  subjects,
  activeSubjectId,
  onClose,
  onOpenFullA4Sheet,
  onToast,
}) => {
  const [selectedSubjId, setSelectedSubjId] = useState(activeSubjectId);
  const [compact, setCompact] = useState(false);
  const [bulletInput, setBulletInput] = useState('');
  const [bulletsBySubj, setBulletsBySubj] = useState<Record<string, string[]>>(() => loadBulletsMap());

  useEffect(() => {
    if (open) setSelectedSubjId(activeSubjectId);
  }, [open, activeSubjectId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    try {
      localStorage.setItem(SPICK_STORAGE_KEY, JSON.stringify(bulletsBySubj));
    } catch {
      // Ignore storage errors
    }
  }, [bulletsBySubj]);

  const currentSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjId) ?? subjects[0],
    [subjects, selectedSubjId]
  );

  if (!open || !currentSubject) return null;

  const keyFormula =
    DEFAULT_FORMULAS[currentSubject.id] ||
    currentSubject.sources[0]?.pages[0]?.formulas?.join('   |   ') ||
    `${currentSubject.name}: ${currentSubject.unitName}`;

  const currentBullets =
    bulletsBySubj[currentSubject.id] ??
    currentSubject.flashcards.slice(0, 3).map((c) => `${c.topicLabel}: ${c.backEn.slice(0, 88)}`);

  const handleAddBullet = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = bulletInput.trim();
    if (!cleaned) return;
    setBulletsBySubj((prev) => ({
      ...prev,
      [currentSubject.id]: [...currentBullets, cleaned],
    }));
    setBulletInput('');
    onToast('Added bullet to Spickzettel');
  };

  const handlePrint = () => {
    document.body.classList.add('printing-spickzettel');
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.body.classList.remove('printing-spickzettel');
      }, 250);
    }, 60);
  };

  return (
    <div
      className="spick-print-root fixed inset-0 z-[210] flex items-center justify-center p-4 animate-backdrop-in"
      style={{ background: 'rgba(28, 27, 25, 0.45)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Spickzettel Builder (A4)"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="spick-print-modal w-full max-w-[540px] max-h-[88vh] overflow-y-auto rounded-[14px] border p-5 animate-modal-in"
        style={{
          background: 'var(--paper)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-pop)',
        }}
      >
        <div className="no-print flex items-center justify-between mb-3 gap-2">
          <h3 className="m-0 font-serif text-[20px]" style={{ color: 'var(--ink)' }}>
            Spickzettel Builder (A4)
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="icon-btn">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="no-print flex flex-wrap gap-2 mb-3">
          <select
            aria-label="Select Spickzettel subject"
            className="subj-select flex-1 min-w-[160px]"
            style={{ minHeight: '38px' }}
            value={selectedSubjId}
            onChange={(e) => setSelectedSubjId(e.target.value)}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.unitName.slice(0, 26)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setCompact((v) => !v)}
            className="lh-btn sm"
            style={{ minHeight: '38px' }}
          >
            Compact: {compact ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="lh-btn red sm"
            style={{ minHeight: '38px' }}
          >
            Print A4
          </button>
        </div>

        <div className={compact ? 'spick-compact' : ''}>
          <h4 className="hidden print:block font-serif text-xl font-bold mb-2">
            Spickzettel · {currentSubject.name} ({currentSubject.unitName})
          </h4>
          <div
            className="rounded-[8px] border border-l-[3.5px] px-3.5 py-2.5 text-[13.5px]"
            style={{
              background: 'var(--paper-subtle)',
              borderColor: 'var(--border-strong)',
              borderLeftColor: 'var(--sage)',
              color: 'var(--ink)',
            }}
          >
            <strong>Key Formula:</strong>{' '}
            <code className="font-mono text-[12.5px]">{keyFormula}</code>
          </div>

          <ul className="pl-5 my-3 space-y-1.5 text-[14px]" style={{ color: 'var(--ink)' }}>
            {currentBullets.map((item, idx) => (
              <li key={`${idx}-${item.slice(0, 12)}`} className="group">
                <div className="flex items-start justify-between gap-2">
                  <span>{item}</span>
                  <button
                    type="button"
                    data-compact-target="true"
                    onClick={() =>
                      setBulletsBySubj((prev) => ({
                        ...prev,
                        [currentSubject.id]: currentBullets.filter((_, i) => i !== idx),
                      }))
                    }
                    className="no-print text-[11px] px-1.5 opacity-60 hover:opacity-100"
                    style={{ color: 'var(--red)' }}
                    aria-label="Remove bullet"
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleAddBullet} className="no-print flex gap-2 mt-3">
          <input
            type="text"
            value={bulletInput}
            onChange={(e) => setBulletInput(e.target.value)}
            placeholder="Add your own note bullet..."
            aria-label="Add note bullet to Spickzettel"
            className="subj-select flex-1 min-w-0"
            style={{ minHeight: '38px', fontWeight: 400, background: 'var(--bg)' }}
          />
          <button type="submit" className="lh-btn primary sm" style={{ minHeight: '38px' }}>
            Add
          </button>
        </form>

        <div className="no-print mt-3 pt-2.5 border-t flex justify-end" style={{ borderColor: 'var(--border)' }}>
          <button
            type="button"
            data-compact-target="true"
            onClick={() => {
              onClose();
              onOpenFullA4Sheet();
            }}
            className="mini-act"
          >
            Open Full 2-Page A4 &amp; Nacht-davor-Liste &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};
