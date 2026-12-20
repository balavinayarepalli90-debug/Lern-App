import React, { useEffect } from 'react';
import { X, Camera, Calendar, HelpCircle, FileText, PenTool, FolderPlus } from 'lucide-react';
import type { LanguageMode } from '../types/study';

export type CreateAction =
  | 'scan'
  | 'study_plan'
  | 'quiz'
  | 'probe_lek'
  | 'whiteboard'
  | 'new_subject';

interface CreateLauncherModalProps {
  open: boolean;
  languageMode: LanguageMode;
  onSelect: (action: CreateAction) => void;
  onClose: () => void;
}

export const CreateLauncherModal: React.FC<CreateLauncherModalProps> = ({
  open,
  languageMode,
  onSelect,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const items: { id: CreateAction; labelDe: string; labelEn: string; descDe: string; descEn: string; icon: React.ReactNode }[] = [
    {
      id: 'scan',
      labelDe: 'Arbeitsblatt / Foto scannen',
      labelEn: 'Scan Worksheet or Photo',
      descDe: 'PDF oder Foto lokal prüfen & einordnen',
      descEn: 'Preview locally in IndexedDB & file into Sources',
      icon: <Camera className="w-4 h-4" />,
    },
    {
      id: 'study_plan',
      labelDe: 'Lernplan erstellen',
      labelEn: 'Guided Study Plan',
      descDe: '6 kurze Fragen → persönlicher Lernpfad',
      descEn: '6 quick questions → vertical session path',
      icon: <Calendar className="w-4 h-4" />,
    },
    {
      id: 'quiz',
      labelDe: 'Fokus-Quiz mit Fehler-Schleife',
      labelEn: 'Focused Quiz + Mistake Replay',
      descDe: '1 Frage pro Bildschirm + Warum-Erklärung',
      descEn: '1 question/screen + instant Why? drawer',
      icon: <HelpCircle className="w-4 h-4" />,
    },
    {
      id: 'probe_lek',
      labelDe: 'Probe-LEK (A4 Rotstift)',
      labelEn: 'Probe-LEK (A4 Red-Pen)',
      descDe: 'Druckbares Prüfungsblatt & Punkterechner',
      descEn: 'Printable exam sheet & deterministic grading',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      id: 'whiteboard',
      labelDe: 'Animiertes Whiteboard',
      labelEn: 'Animated Whiteboard',
      descDe: 'Schritt-für-Schritt Skizze auf Punktraster',
      descEn: 'Step-by-step SVG diagram on dotted paper',
      icon: <PenTool className="w-4 h-4" />,
    },
    {
      id: 'new_subject',
      labelDe: 'Neues Fach anlegen',
      labelEn: 'New Subject Hub',
      descDe: 'Inkl. Starter-Übungen & Quellen-Vorlage',
      descEn: 'Includes starter drills & clean Teacher DNA',
      icon: <FolderPlus className="w-4 h-4" />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isDe ? 'Neu erstellen' : 'Create new study item'}
      className="fixed inset-0 z-50 bg-[#161513]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between">
          <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
            {isDe ? '+ Neu erstellen' : '+ Create'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isDe ? 'Schließen' : 'Close'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[6px] text-[#57534C] dark:text-[#A39E93]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3 space-y-1.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onClose();
                onSelect(item.id);
              }}
              className="w-full min-h-[48px] flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-left hover:bg-[#F7F6F2] dark:hover:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]"
            >
              <span className="w-8 h-8 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] flex items-center justify-center shrink-0 text-[#57534C] dark:text-[#A39E93]">
                {item.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold">
                  {isDe ? item.labelDe : item.labelEn}
                </span>
                <span className="block text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  {isDe ? item.descDe : item.descEn}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
