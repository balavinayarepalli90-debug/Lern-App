import React, { useState } from 'react';
import {
  FileText,
  Camera,
  Copy,
  Check,
  AlertCircle,
  BookOpen,
  X,
  ArrowUpRight,
  Flag,
  Lock,
  FileWarning,
} from 'lucide-react';
import type {
  GroundedSource,
  LanguageMode,
  LernzettelLock,
  NotesDiffAlert,
  SubjectHub,
} from '../types/study';
import { buildNotebookLMPrompt, computeSourceDiff } from '../utils/gradingEngine';
import { safeArray } from '../lib/safeArray';
import { RevealLabel } from './common/RevealLabel';
import type { GapSuggestion } from '../types/sources';
import { currentGapCard } from '../lib/gapRules';
import { hubGroundedToSources, toF101Subject } from '../lib/hubSources';
import { subjectById } from '../types/subjects';
import { GapApprovalCard } from './sources/GapApprovalCard';
import { SourceBadge } from './sources/SourceBadge';
import { mapHubOrigin } from '../lib/hubSources';

interface SourcesDrawerProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  lernzettelLock?: LernzettelLock;
  notesDiffAlerts?: NotesDiffAlert[];
  onResolveDiffAlert?: (alertId: string) => void;
  onOpenScanner: () => void;
  onInspectSource: (source: GroundedSource, pageNumber?: number) => void;
  onMarkHomeworkStruggle: (sourceId: string, topicId: string) => void;
  onCloseMobile?: () => void;
  gaps?: GapSuggestion[];
  examLock?: boolean;
  grade?: number;
  onAddGap?: (gap: GapSuggestion) => void;
  onSkipGap?: (gap: GapSuggestion) => void;
}

export const SourcesDrawer: React.FC<SourcesDrawerProps> = ({
  subject,
  languageMode,
  lernzettelLock,
  notesDiffAlerts = [],
  onResolveDiffAlert,
  onOpenScanner,
  onInspectSource,
  onMarkHomeworkStruggle,
  onCloseMobile,
  gaps = [],
  examLock = false,
  grade = 8,
  onAddGap,
  onSkipGap,
}) => {
  const [copied, setCopied] = useState(false);
  const [showDiff, setShowDiff] = useState(false);

  const sources = safeArray(subject.sources);
  const sourceDiff = computeSourceDiff(subject);
  const coveredTopics = safeArray(sourceDiff.covered);
  const missingTopics = safeArray(sourceDiff.missing);
  const openDiffAlerts = safeArray(notesDiffAlerts).filter((a) => !a.resolved);
  const allowedPages = safeArray(lernzettelLock?.allowedPages);
  const f101Subject = toF101Subject(subject.id);
  const gapCard = currentGapCard({
    subject: f101Subject,
    unitId: subjectById(f101Subject).unitId,
    sources: hubGroundedToSources(sources, subject.id),
    gaps,
    examLock,
    grade,
  });
  const lang = languageMode === 'de_only' ? 'DE' : 'EN+DE';

  const handleCopyPrompt = async () => {
    const prompt = buildNotebookLMPrompt(subject, languageMode);
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = prompt;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <aside className="no-print h-full flex flex-col justify-between bg-[#F7F6F2] dark:bg-[#161513] border-l border-[#E6E3DC] dark:border-[#33302A] p-4 overflow-y-auto">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold tracking-wider text-[#57534C] dark:text-[#A39E93] uppercase">
            {languageMode === 'de_only'
              ? `Quellen (${sources.length})`
              : `Grounded Sources (${sources.length})`}
          </h2>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close grounded sources drawer"
              className="p-1 text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Lernzettel / Topic-List Lock Banner (F79) */}
        {lernzettelLock?.active && lernzettelLock.subjectId === subject.id && (
          <div className="rounded-md border border-[#3A5F4C]/35 dark:border-[#86C79C]/35 bg-white dark:bg-[#1F1E1B] p-2.5 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[#3A5F4C] dark:text-[#86C79C]">
              <Lock className="w-3.5 h-3.5" />
              <span>Lernzettel Lock Active</span>
            </div>
            <p className="text-[#57534C] dark:text-[#A39E93]">
              Studying locked to: {allowedPages.join(', ')}
            </p>
          </div>
        )}

        {gapCard && onAddGap && onSkipGap ? (
          <GapApprovalCard
            gap={gapCard.gap}
            index={gapCard.index}
            total={gapCard.total}
            lang={lang}
            onAdd={() => onAddGap(gapCard.gap)}
            onSkip={() => onSkipGap(gapCard.gap)}
          />
        ) : null}

        {/* Source Cards List */}
        <div className="space-y-2.5">
          {sources.length === 0 && (
            <div className="rounded-md border border-dashed border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-3 text-xs text-[#57534C] dark:text-[#A39E93]">
              {languageMode === 'de_only'
                ? 'Noch keine Quellen hinterlegt. Scanne ein Arbeitsblatt oder lade ein PDF hoch.'
                : 'No sources filed yet. Scan a worksheet or upload a PDF to unlock grounded citations.'}
            </div>
          )}
          {sources.map((src) => (
            <div
              key={src.id}
              className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-3 hover:border-[#1C1B19]/30 dark:hover:border-[#F0EDE6]/30"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-1.5 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-[#57534C] dark:text-[#A39E93] shrink-0 mt-0.5" />
                    <RevealLabel
                      text={src.fileName}
                      className="text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6] min-w-0 flex-1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectSource(src, 1)}
                    className="mt-1 w-full text-left text-[11px] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] flex flex-wrap items-center gap-1.5"
                  >
                    <SourceBadge origin={mapHubOrigin(src.origin)} lang={lang} />
                    <span className="font-mono">{src.shortCitation}</span>
                    <span aria-hidden="true">·</span>
                    <span>Cited in {src.citedCount} cards</span>
                    {src.deskewed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Deskewed</span>
                      </>
                    )}
                    {src.teacherDnaLinked && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#C62828] dark:text-[#E05252] font-medium">Teacher DNA</span>
                      </>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectSource(src, 1)}
                  aria-label={`Inspect ${src.fileName}`}
                  title={`Open ${src.fileName}`}
                  className="p-1 rounded text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {src.isHomework && src.homeworkTopicId && (
                <div className="mt-2 pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between gap-2 whitespace-nowrap">
                  <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                    HW struggles:{' '}
                    <strong className="font-mono text-[#1C1B19] dark:text-[#F0EDE6]">
                      {src.homeworkStruggleCount ?? 0}×
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onMarkHomeworkStruggle(src.id, src.homeworkTopicId!)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#C62828] dark:text-[#E05252] hover:underline shrink-0"
                  >
                    <Flag className="w-3 h-3" />
                    <span>+ Struggled</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* + Scan Board / PDF Action */}
        <button
          type="button"
          onClick={onOpenScanner}
          className="w-full py-2.5 px-3 rounded-md border border-dashed border-[#1C1B19]/35 dark:border-[#F0EDE6]/30 bg-white dark:bg-[#1F1E1B] text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]/60 hover:bg-[#FDFCF9] dark:hover:bg-[#262420] flex items-center justify-center gap-2"
        >
          <Camera className="w-4 h-4" />
          <span>+ Scan Board / Upload PDF</span>
        </button>

        {/* Textbook vs. Notes Checker Alerts (F11) */}
        {openDiffAlerts.length > 0 && (
          <div className="rounded-md border border-[#C62828]/30 dark:border-[#E05252]/35 bg-white dark:bg-[#1F1E1B] p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C62828] dark:text-[#E05252]">
              <FileWarning className="w-3.5 h-3.5" />
              <span>Textbook vs. Notes Check ({openDiffAlerts.length})</span>
            </div>
            {openDiffAlerts.map((alert) => (
              <div
                key={alert.id}
                className="text-[11px] space-y-1 pt-1.5 border-t border-[#E6E3DC] dark:border-[#33302A]"
              >
                <div className="font-mono text-[#C62828] dark:text-[#E05252]">
                  Notes: “{alert.handwrittenSnippet}”
                </div>
                <div className="text-[#57534C] dark:text-[#A39E93]">
                  Rule: {alert.textbookRule} <span className="font-mono">{alert.citation}</span>
                </div>
                {onResolveDiffAlert && (
                  <button
                    type="button"
                    onClick={() => onResolveDiffAlert(alert.id)}
                    className="text-[11px] font-medium text-[#3A5F4C] dark:text-[#86C79C] hover:underline"
                  >
                    Mark corrected in Heft
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Source-Diff "What's Missing?" Check */}
        <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-3">
          <button
            type="button"
            onClick={() => setShowDiff((v) => !v)}
            aria-expanded={showDiff}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              <AlertCircle className="w-3.5 h-3.5 text-[#8B6D38] dark:text-[#E2B866]" />
              <span>Source-Diff Check</span>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#57534C] dark:text-[#A39E93]">
              {missingTopics.length} missing
            </span>
          </button>

          <div className="accordion-grid" data-open={showDiff ? 'true' : 'false'}>
            <div className="accordion-inner">
              <div className="mt-2.5 pt-2.5 border-t border-[#E6E3DC] dark:border-[#33302A] space-y-2 text-xs">
                <div>
                  <div className="text-[11px] font-medium text-[#3A5F4C] dark:text-[#86C79C] mb-1">
                    Covered in your sources ({coveredTopics.length})
                  </div>
                  <ul className="space-y-1 text-[11px] text-[#57534C] dark:text-[#A39E93]">
                    {coveredTopics.map((t) => (
                      <li key={t} className="flex items-start gap-1.5">
                        <Check className="w-3 h-3 text-[#3A5F4C] dark:text-[#86C79C] mt-0.5 shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {missingTopics.length > 0 && (
                  <div>
                    <div className="text-[11px] font-medium text-[#C62828] dark:text-[#E05252] mb-1">
                      Missing from notes ({missingTopics.length})
                    </div>
                    <ul className="space-y-1 text-[11px] text-[#57534C] dark:text-[#A39E93]">
                      {missingTopics.map((t) => (
                        <li key={t} className="flex items-start gap-1.5">
                          <span className="font-mono text-[#C62828] dark:text-[#E05252] shrink-0">!</span>
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: One-Click NotebookLM Prompt Copier (kept inside Sources Drawer per Bug #5) */}
      <div className="mt-6 pt-4 border-t border-[#E6E3DC] dark:border-[#33302A]">
        <button
          type="button"
          onClick={handleCopyPrompt}
          className="w-full rounded-md bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] px-3.5 py-3 text-left hover:bg-[#312F2C] dark:hover:bg-[#E2DDD4]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              {copied ? <Check className="w-3.5 h-3.5 animate-quiet-check" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {copied
                  ? languageMode === 'de_only'
                    ? 'Prompt kopiert'
                    : 'Copied Study Prompt'
                  : languageMode === 'de_only'
                    ? 'Lern-Prompt kopieren'
                    : 'Copy Study Prompt'}
              </span>
            </span>
            <BookOpen className="w-3.5 h-3.5 opacity-70 shrink-0" />
          </div>
          <p className="mt-1 text-[11px] text-[#E6E3DC]/80 dark:text-[#57534C] leading-snug">
            Single continuous plain-text block locked to {subject.name} ({sources.length} sources)
          </p>
        </button>
      </div>
    </aside>
  );
};
