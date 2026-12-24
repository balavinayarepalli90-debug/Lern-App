import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { SubjectHub } from '../types/study';
import { EMPTY_SUBJECT_PLACEHOLDER } from '../data/seedData';
import type { AppLang } from '../lib/i18n/appDict';
import { buildSpickzettelSubjects, loadZenoFolders } from '../lib/spickzettelSubjects';

interface SpickzettelBuilderModalProps {
  open: boolean;
  lang: AppLang;
  subjects: SubjectHub[];
  activeSubjectId: string;
  isSignedIn?: boolean;
  onClose: () => void;
  onOpenFullA4Sheet: () => void;
  onToast: (message: string) => void;
}

const SPICK_STORAGE_KEY = 'lernheft_spickzettel_bullets_v1';
const FORMULA_STORAGE_KEY = 'lernheft_spickzettel_formulas_v1';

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

function loadBulletsMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(SPICK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Ignore storage errors
  }
  return {};
}

function loadFormulasMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(FORMULA_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Ignore storage errors
  }
  return {};
}

function subjectDisplayName(subject: SubjectHub, lang: AppLang): string {
  if (subject.id === EMPTY_SUBJECT_PLACEHOLDER.id) {
    return lang === 'de' ? 'Ohne Fach' : 'Unassigned';
  }
  if (lang === 'de' && subject.germanName) return subject.germanName;
  return subject.name;
}

const COPY = {
  en: {
    title: 'Spickzettel Builder (A4)',
    close: 'Close',
    selectSubject: 'Select Spickzettel subject',
    compactOn: 'Compact: ON',
    compactOff: 'Compact: OFF',
    print: 'Print A4',
    keyFormula: 'Key formula',
    formulaPlaceholder: 'e.g. F = D · s',
    formulaAria: 'Key formula for Spickzettel',
    save: 'Save',
    formulaPrefix: 'Key Formula:',
    formulaEmpty: 'Add your key formula above',
    blankHint:
      'Your sheet starts empty. Add formulas and bullets from your notes, or create subject folders first so they appear in the list above.',
    removeBullet: 'Remove bullet',
    bulletPlaceholder: 'Add your own note bullet...',
    bulletAria: 'Add note bullet to Spickzettel',
    add: 'Add',
    openFull: 'Open full 2-page A4 and night-before list',
    toastAdded: 'Added bullet to Spickzettel',
  },
  de: {
    title: 'Spickzettel-Baukasten (A4)',
    close: 'Schließen',
    selectSubject: 'Spickzettel-Fach wählen',
    compactOn: 'Kompakt: AN',
    compactOff: 'Kompakt: AUS',
    print: 'A4 drucken',
    keyFormula: 'Schlüsselformel',
    formulaPlaceholder: 'z. B. F = D · s',
    formulaAria: 'Schlüsselformel für den Spickzettel',
    save: 'Speichern',
    formulaPrefix: 'Schlüsselformel:',
    formulaEmpty: 'Trage oben deine Schlüsselformel ein',
    blankHint:
      'Dein Blatt startet leer. Ergänze Formeln und Stichpunkte aus deinen Notizen, oder lege zuerst Fachordner an, damit sie in der Liste oben erscheinen.',
    removeBullet: 'Stichpunkt entfernen',
    bulletPlaceholder: 'Eigenen Stichpunkt hinzufügen...',
    bulletAria: 'Stichpunkt zum Spickzettel hinzufügen',
    add: 'Hinzufügen',
    openFull: 'Volle 2-seitige A4-Liste und Nacht-davor-Liste öffnen',
    toastAdded: 'Stichpunkt zum Spickzettel hinzugefügt',
  },
} as const;

export const SpickzettelBuilderModal: React.FC<SpickzettelBuilderModalProps> = ({
  open,
  lang,
  subjects,
  activeSubjectId,
  isSignedIn = false,
  onClose,
  onOpenFullA4Sheet,
  onToast,
}) => {
  const copy = COPY[lang === 'de' ? 'de' : 'en'];
  const [folderTick, setFolderTick] = useState(0);

  useEffect(() => {
    const onFolders = () => setFolderTick((n) => n + 1);
    window.addEventListener('zeno-folders-changed', onFolders);
    return () => window.removeEventListener('zeno-folders-changed', onFolders);
  }, []);

  const subjectOptions = useMemo(() => {
    void folderTick;
    const folders = loadZenoFolders(isSignedIn);
    const built = buildSpickzettelSubjects(subjects, folders);
    return built.length > 0 ? built : [EMPTY_SUBJECT_PLACEHOLDER];
  }, [subjects, isSignedIn, folderTick]);

  const [selectedSubjId, setSelectedSubjId] = useState(
    () => subjectOptions.find((s) => s.id === activeSubjectId)?.id ?? subjectOptions[0]!.id
  );
  const [compact, setCompact] = useState(false);
  const [bulletInput, setBulletInput] = useState('');
  const [formulaDraft, setFormulaDraft] = useState('');
  const [bulletsBySubj, setBulletsBySubj] = useState<Record<string, string[]>>(() => loadBulletsMap());
  const [formulasBySubj, setFormulasBySubj] = useState<Record<string, string>>(() => loadFormulasMap());

  useEffect(() => {
    if (!open) return;
    const nextId =
      subjectOptions.find((s) => s.id === activeSubjectId)?.id ?? subjectOptions[0]!.id;
    setSelectedSubjId(nextId);
    setFormulaDraft(formulasBySubj[nextId] || DEFAULT_FORMULAS[nextId] || '');
    // formulasBySubj intentionally omitted: only seed when the dialog opens or subject changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeSubjectId, subjectOptions]);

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

  useEffect(() => {
    try {
      localStorage.setItem(FORMULA_STORAGE_KEY, JSON.stringify(formulasBySubj));
    } catch {
      // Ignore storage errors
    }
  }, [formulasBySubj]);

  const currentSubject = useMemo(
    () => subjectOptions.find((s) => s.id === selectedSubjId) ?? subjectOptions[0]!,
    [subjectOptions, selectedSubjId]
  );

  if (!open) return null;

  const keyFormula =
    formulasBySubj[currentSubject.id] ||
    DEFAULT_FORMULAS[currentSubject.id] ||
    formulaDraft ||
    (currentSubject.unitName
      ? `${subjectDisplayName(currentSubject, lang)}: ${currentSubject.unitName}`
      : copy.formulaEmpty);

  const currentBullets = bulletsBySubj[currentSubject.id] ?? [];

  const handleAddBullet = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = bulletInput.trim();
    if (!cleaned) return;
    setBulletsBySubj((prev) => ({
      ...prev,
      [currentSubject.id]: [...currentBullets, cleaned],
    }));
    setBulletInput('');
    onToast(copy.toastAdded);
  };

  const handleSaveFormula = () => {
    const cleaned = formulaDraft.trim();
    setFormulasBySubj((prev) => ({
      ...prev,
      [currentSubject.id]: cleaned,
    }));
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

  const blankHint =
    currentSubject.id === EMPTY_SUBJECT_PLACEHOLDER.id && currentBullets.length === 0;

  return (
    <div
      className="spick-print-root fixed inset-0 z-[220] flex items-center justify-center p-4 animate-backdrop-in"
      style={{ background: 'rgba(28, 27, 25, 0.45)' }}
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="spick-print-modal spick-print-sheet w-full max-w-[540px] max-h-[88vh] overflow-y-auto rounded-[14px] border p-5 animate-modal-in"
        style={{
          background: 'var(--paper, #FFFFFF)',
          borderColor: 'var(--border-strong, #EAE2D8)',
          boxShadow: 'var(--shadow-pop, 0 18px 40px rgba(41, 37, 36, 0.18))',
          color: 'var(--ink, #292524)',
        }}
      >
        <div className="no-print flex items-center justify-between mb-3 gap-2">
          <h3 className="m-0 font-serif text-[20px]" style={{ color: 'var(--ink, #292524)' }}>
            {copy.title}
          </h3>
          <button type="button" onClick={onClose} aria-label={copy.close} className="icon-btn">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="no-print flex flex-wrap gap-2 mb-3">
          <select
            aria-label={copy.selectSubject}
            className="subj-select flex-1 min-w-[160px]"
            style={{ minHeight: '44px' }}
            value={currentSubject.id}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedSubjId(id);
              setFormulaDraft(formulasBySubj[id] || DEFAULT_FORMULAS[id] || '');
            }}
          >
            {subjectOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {subjectDisplayName(s, lang)}
                {s.unitName ? ` · ${s.unitName.slice(0, 26)}` : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setCompact((v) => !v)}
            className="lh-btn sm"
            style={{ minHeight: '44px' }}
          >
            {compact ? copy.compactOn : copy.compactOff}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="lh-btn red sm"
            style={{ minHeight: '44px' }}
          >
            {copy.print}
          </button>
        </div>

        <div className={compact ? 'spick-compact' : ''}>
          <h4 className="hidden print:block font-serif text-xl font-bold mb-2">
            Spickzettel · {subjectDisplayName(currentSubject, lang)}
            {currentSubject.unitName ? ` (${currentSubject.unitName})` : ''}
          </h4>

          <label className="no-print block text-[12px] mb-1" style={{ color: 'var(--muted, #6B655F)' }}>
            {copy.keyFormula}
          </label>
          <div className="no-print flex gap-2 mb-3">
            <input
              type="text"
              value={formulaDraft}
              onChange={(e) => setFormulaDraft(e.target.value)}
              onBlur={handleSaveFormula}
              placeholder={copy.formulaPlaceholder}
              aria-label={copy.formulaAria}
              className="subj-select flex-1 min-w-0"
              style={{ minHeight: '44px', fontWeight: 400, background: 'var(--bg, #FFF8F0)' }}
            />
            <button
              type="button"
              onClick={handleSaveFormula}
              className="lh-btn sm"
              style={{ minHeight: '44px' }}
            >
              {copy.save}
            </button>
          </div>

          <div
            className="rounded-[8px] border border-l-[3.5px] px-3.5 py-2.5 text-[13.5px]"
            style={{
              background: 'var(--paper-subtle, #F7EFE4)',
              borderColor: 'var(--border-strong, #EAE2D8)',
              borderLeftColor: 'var(--sage, #3B7D6D)',
              color: 'var(--ink, #292524)',
            }}
          >
            <strong>{copy.formulaPrefix}</strong>{' '}
            <code className="font-mono text-[12.5px]">{keyFormula}</code>
          </div>

          {blankHint && (
            <p className="no-print text-[13px] mt-3 mb-0" style={{ color: 'var(--muted, #6B655F)' }}>
              {copy.blankHint}
            </p>
          )}

          <ul className="pl-5 my-3 space-y-1.5 text-[14px]" style={{ color: 'var(--ink, #292524)' }}>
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
                    style={{ color: 'var(--red, #F06449)' }}
                    aria-label={copy.removeBullet}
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
            placeholder={copy.bulletPlaceholder}
            aria-label={copy.bulletAria}
            className="subj-select flex-1 min-w-0"
            style={{ minHeight: '44px', fontWeight: 400, background: 'var(--bg, #FFF8F0)' }}
          />
          <button type="submit" className="lh-btn primary sm" style={{ minHeight: '44px' }}>
            {copy.add}
          </button>
        </form>

        <div
          className="no-print mt-3 pt-2.5 border-t flex justify-end"
          style={{ borderColor: 'var(--border, #EAE2D8)' }}
        >
          <button
            type="button"
            data-compact-target="true"
            onClick={() => {
              onClose();
              onOpenFullA4Sheet();
            }}
            className="mini-act"
          >
            {copy.openFull} →
          </button>
        </div>
      </div>
    </div>
  );
};
