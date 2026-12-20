import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, StepForward, AlertTriangle, X, ArrowLeft } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';

interface WhiteboardStep {
  id: string;
  titleDe: string;
  titleEn: string;
  formula: string;
  trapDe: string;
  trapEn: string;
}

interface WhiteboardViewProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  onExit: () => void;
}

function buildStepsForSubject(subject: SubjectHub): WhiteboardStep[] {
  const topFormula = subject.sources[0]?.pages[0]?.formulas[0] || 'F = m · g (g = 10 N/kg)';
  const secondFormula = subject.sources[0]?.pages[0]?.formulas[1] || 'F_z = F_g / n · s_z = s_h · n';
  const topTrap = subject.trapAlerts[0];

  return [
    {
      id: 'step-1',
      titleDe: `1. Gegeben & Gesucht (${subject.germanName})`,
      titleEn: `1. Given & Wanted (${subject.name})`,
      formula: 'Geg.: Werte mit SI-Einheiten · Ges.: Zielgröße',
      trapDe: 'Immer zuerst alle Einheiten umrechnen (z. B. g → kg, cm → m), bevor du rechnest.',
      trapEn: 'Convert all units first (e.g. g → kg, cm → m) before substituting.',
    },
    {
      id: 'step-2',
      titleDe: '2. Grundformel & Kräfteskizze',
      titleEn: '2. Core Equation & Vector Diagram',
      formula: topFormula,
      trapDe: topTrap?.twistDe || 'Formel ohne Umstellung hinschreiben bringt bereits Teilpunkte.',
      trapEn: topTrap?.twistEn || 'Writing the base equation before rearranging secures partial credit.',
    },
    {
      id: 'step-3',
      titleDe: '3. Einsetzen & Weg-Kraft-Prüfung',
      titleEn: '3. Substitution & Sanity Check',
      formula: secondFormula,
      trapDe: 'Einheit am Endergebnis nicht vergessen (−0,5 P. bei fehlender Einheit).',
      trapEn: 'Never drop the final unit (−0.5 P. penalty for missing unit).',
    },
    {
      id: 'step-4',
      titleDe: '4. Antwortsatz & Prüfungsfalle',
      titleEn: '4. Final Sentence & Exam Trap Check',
      formula: 'Antwort: [Größe] beträgt [Wert] [Einheit], weil [Gesetz].',
      trapDe: topTrap?.counterMoveDe || 'Antwortsatz mit Fachbegriff sichert den letzten vollen Punkt.',
      trapEn: topTrap?.counterMoveEn || 'A concise closing sentence with Fachbegriff secures full marks.',
    },
  ];
}

export const WhiteboardView: React.FC<WhiteboardViewProps> = ({
  subject,
  languageMode,
  onExit,
}) => {
  const isDe = languageMode === 'de_only';
  const steps = buildStepsForSubject(subject);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [exitGuardOpen, setExitGuardOpen] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [playing, steps.length]);

  useEffect(() => {
    try {
      localStorage.setItem(
        `lernheft_whiteboard_last_${subject.id}`,
        JSON.stringify({ stepIndex, updatedAt: new Date().toISOString() })
      );
      setSavedNotice(true);
    } catch {
      // Ignore storage errors
    }
  }, [stepIndex, subject.id]);

  const activeStep = steps[stepIndex] ?? steps[0];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExitGuardOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isDe ? 'Beenden' : 'Exit'}</span>
          </button>
          <div>
            <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {isDe ? `Whiteboard · ${subject.germanName}` : `Animated Whiteboard · ${subject.name}`}
            </h1>
            <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
              {subject.unitName} {savedNotice ? '· Auto-saved' : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? (isDe ? 'Pause' : 'Pause') : isDe ? 'Abspielen' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStepIndex(0);
              setPlaying(true);
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isDe ? 'Neu' : 'Replay'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex((prev) => (prev + 1) % steps.length);
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[6px] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513] text-xs font-semibold"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>{isDe ? 'Schritt' : 'Step'}</span>
          </button>
        </div>
      </div>

      {/* Dotted Light-Paper Canvas (#F7F6F2) */}
      <div
        className="rounded-[10px] border border-[#E6E3DC] bg-[#F7F6F2] text-[#1C1B19] p-5 sm:p-7 space-y-5"
        style={{
          backgroundImage: 'radial-gradient(#D5D0C5 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <div className="flex items-center justify-between text-xs font-mono text-[#57534C]">
          <span>
            STEP {stepIndex + 1} / {steps.length}
          </span>
          <span>LIGHT PAPER · {subject.germanName.toUpperCase()}</span>
        </div>

        {/* Step-by-step SVG Diagram + Vector Arrows + Equations */}
        <svg
          viewBox="0 0 640 230"
          role="img"
          aria-label={`Animated study diagram for ${subject.name}`}
          className="w-full h-auto rounded-[8px] border border-[#E6E3DC] bg-[#FFFFFF]/90"
        >
          <defs>
            <marker id="wb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#1C1B19" />
            </marker>
            <marker id="wb-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#C62828" />
            </marker>
          </defs>

          {/* Step 1: Given box */}
          <g opacity={stepIndex >= 0 ? 1 : 0.2}>
            <rect x="24" y="28" width="170" height="72" rx="8" fill="#F7F6F2" stroke="#1C1B19" strokeWidth="1.5" />
            <text x="38" y="54" fontFamily="Source Serif 4, Georgia, serif" fontSize="14" fontWeight="600" fill="#1C1B19">
              1. Geg. / Ges.
            </text>
            <text x="38" y="78" fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#57534C">
              SI-Einheiten prüfen
            </text>
          </g>

          {/* Arrow 1 -> 2 */}
          {stepIndex >= 1 && (
            <line x1="194" y1="64" x2="232" y2="64" stroke="#1C1B19" strokeWidth="1.8" markerEnd="url(#wb-arrow)" />
          )}

          {/* Step 2: Equation */}
          <g opacity={stepIndex >= 1 ? 1 : 0.2}>
            <rect x="236" y="28" width="180" height="72" rx="8" fill="#FFFFFF" stroke="#1C1B19" strokeWidth="1.5" />
            <text x="250" y="54" fontFamily="Source Serif 4, Georgia, serif" fontSize="14" fontWeight="600" fill="#1C1B19">
              2. Gesetz / Formel
            </text>
            <text x="250" y="78" fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#1C1B19">
              {steps[1].formula.slice(0, 22)}
            </text>
          </g>

          {/* Arrow 2 -> 3 */}
          {stepIndex >= 2 && (
            <line x1="416" y1="64" x2="452" y2="64" stroke="#1C1B19" strokeWidth="1.8" markerEnd="url(#wb-arrow)" />
          )}

          {/* Step 3: Result + Unit */}
          <g opacity={stepIndex >= 2 ? 1 : 0.2}>
            <rect x="456" y="28" width="160" height="72" rx="8" fill="#FFFFFF" stroke="#3A5F4C" strokeWidth="1.5" />
            <text x="470" y="54" fontFamily="Source Serif 4, Georgia, serif" fontSize="14" fontWeight="600" fill="#3A5F4C">
              3. Ergebnis + Einheit
            </text>
            <text x="470" y="78" fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#57534C">
              Rechnung + Probe
            </text>
          </g>

          {/* Step 4: Red-pen exam trap callout */}
          {stepIndex >= 3 && (
            <g>
              <line x1="536" y1="100" x2="536" y2="132" stroke="#C62828" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#wb-arrow-red)" />
              <rect x="80" y="138" width="480" height="66" rx="8" fill="#FFF8F7" stroke="#C62828" strokeWidth="1.5" />
              <text x="98" y="164" fontFamily="IBM Plex Mono, monospace" fontSize="11" fontWeight="600" fill="#C62828">
                PRÜFUNGSFALLE / EXAM TRAP CHECK
              </text>
              <text x="98" y="186" fontFamily="Source Sans 3, sans-serif" fontSize="13" fill="#1C1B19">
                Antwortsatz + Fachbegriff + Einheit = volle Punktzahl
              </text>
            </g>
          )}
        </svg>

        {/* Active Step Explanation Card */}
        <div className="rounded-[8px] border border-[#E6E3DC] bg-[#FFFFFF] p-4 space-y-2">
          <div className="font-serif text-base font-semibold text-[#1C1B19]">
            {isDe ? activeStep.titleDe : activeStep.titleEn}
          </div>
          <div className="font-mono text-xs px-3 py-2 rounded-[6px] bg-[#F7F6F2] border border-[#E6E3DC] text-[#1C1B19]">
            {activeStep.formula}
          </div>
          <div className="flex items-start gap-2 text-xs text-[#C62828] pt-1">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{isDe ? activeStep.trapDe : activeStep.trapEn}</span>
          </div>
        </div>
      </div>

      {/* Auto-Saved Exit Guard Modal */}
      {exitGuardOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exit Whiteboard"
          className="fixed inset-0 z-50 bg-[#161513]/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Whiteboard gespeichert' : 'Whiteboard Auto-Saved'}
              </h2>
              <button
                type="button"
                onClick={() => setExitGuardOpen(false)}
                aria-label="Stay on whiteboard"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#57534C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#57534C] dark:text-[#A39E93] leading-relaxed">
              {isDe
                ? `Dein aktueller Schritt (${stepIndex + 1}/${steps.length}) wurde automatisch lokal gespeichert. Möchtest du zurück zum Lernheft?`
                : `Your current step (${stepIndex + 1}/${steps.length}) is auto-saved locally. Return to your study workspace?`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setExitGuardOpen(false)}
                className="min-h-[44px] px-3.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
              >
                {isDe ? 'Weiter ansehen' : 'Stay'}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[44px] px-4 rounded-[6px] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513] text-xs font-semibold"
              >
                {isDe ? 'Speichern & verlassen' : 'Save & Exit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
