import React, { useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Info } from 'lucide-react';
import type { LanguageMode } from '../types/study';
import type { EncyclopediaCrossCheckReport } from '../lib/encyclopediaCrossCheck';

interface EncyclopediaCrossCheckCardProps {
  report: EncyclopediaCrossCheckReport;
  languageMode: LanguageMode;
  compact?: boolean;
}

export const EncyclopediaCrossCheckCard: React.FC<EncyclopediaCrossCheckCardProps> = ({
  report,
  languageMode,
  compact = false,
}) => {
  const isDe = languageMode === 'de_only';
  const [expanded, setExpanded] = useState(report.discrepancies.length > 0);

  const hasDiscrepancy = report.verdict === 'discrepancy' || report.discrepancies.length > 0;
  const isVerified = !hasDiscrepancy && report.verdict === 'verified';

  const borderCls = hasDiscrepancy
    ? 'border-[#B4432E]/40 dark:border-[#E05252]/45'
    : isVerified
      ? 'border-[#2E6F4E]/35 dark:border-[#86C79C]/35'
      : 'border-[#EAE2D8] dark:border-[#443E3A]';

  const statusText = hasDiscrepancy
    ? isDe
      ? `${report.discrepancies.length} Abweichung(en)`
      : `${report.discrepancies.length} Discrepancy`
    : isVerified
      ? isDe
        ? 'Mit Fachquellen abgeglichen'
        : 'Verified vs. Encyclopedia'
      : isDe
        ? 'Notizen + Enzyklopädie'
        : 'Notes + Encyclopedia';

  const statusColorCls = hasDiscrepancy
    ? 'text-[#B4432E] dark:text-[#E05252]'
    : isVerified
      ? 'text-[#2E6F4E] dark:text-[#86C79C]'
      : 'text-[#8B6D38] dark:text-[#E2B866]';

  return (
    <div
      className={`rounded-[8px] border ${borderCls} bg-[#FFFFFF] dark:bg-[#332F2D] ${compact ? 'p-2.5' : 'p-3'} space-y-2`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${statusColorCls}`}>
            {hasDiscrepancy ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : isVerified ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Info className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isDe ? 'Notizen × Enzyklopädie' : 'Notes × Encyclopedia'} · {statusText}
            </span>
          </div>
          <p className="text-xs leading-snug text-[#6B655F] dark:text-[#C8BFB5] m-0">
            {report.summary}
          </p>
        </div>

        <button
          type="button"
          data-compact-target="true"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] px-2 py-1 text-[11px] font-medium text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0] shrink-0"
        >
          <span>{expanded ? (isDe ? 'Weniger' : 'Hide') : 'Details'}</span>
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {report.encyclopediaSources.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {report.encyclopediaSources.map((src, idx) =>
            src.url ? (
              <a
                key={`${src.title}-${idx}`}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] px-2 py-0.5 text-[11px] text-[#292524] dark:text-[#FFF8F0] hover:border-[#292524]/40 dark:hover:border-[#FFF8F0]/40 max-w-full"
              >
                <BookOpen className="w-3 h-3 text-[#6B655F] dark:text-[#C8BFB5] shrink-0" />
                <span className="font-medium shrink-0">{src.provider}:</span>
                <span className="truncate max-w-[160px]">{src.title}</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70 shrink-0" />
              </a>
            ) : (
              <span
                key={`${src.title}-${idx}`}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] px-2 py-0.5 text-[11px] text-[#6B655F] dark:text-[#C8BFB5]"
              >
                <BookOpen className="w-3 h-3 shrink-0" />
                <span>
                  {src.provider}: {src.title}
                </span>
              </span>
            )
          )}
        </div>
      )}

      {report.discrepancies.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-[#EAE2D8] dark:border-[#443E3A]">
          {report.discrepancies.map((item) => (
            <div
              key={item.id}
              className="rounded-[6px] border border-[#B4432E]/30 dark:border-[#E05252]/35 bg-[#FDF6F6] dark:bg-[#241818] p-2 text-[11px] space-y-1"
            >
              <div className="font-mono text-[#B4432E] dark:text-[#E05252]">
                {isDe ? 'Notiz' : 'Your note'} ({item.noteCitation}): “{item.noteSnippet}”
              </div>
              <div className="text-[#292524] dark:text-[#FFF8F0]">
                <strong>{item.encyclopediaSource}:</strong> {item.encyclopediaFact}
              </div>
              <div className="text-[#2E6F4E] dark:text-[#86C79C] font-medium">
                {isDe ? 'Korrektur:' : 'Fix:'} {item.fixSuggestion}
              </div>
            </div>
          ))}
        </div>
      )}

      {expanded && (report.verifiedMatches.length > 0 || report.missingFromNotes.length > 0) && (
        <div className="space-y-2 pt-1.5 border-t border-[#EAE2D8] dark:border-[#443E3A] text-[11px]">
          {report.verifiedMatches.length > 0 && (
            <div className="space-y-1">
              <div className="font-semibold text-[#2E6F4E] dark:text-[#86C79C]">
                {isDe
                  ? 'Bestätigte Fakten (Notizen = Fachquelle)'
                  : 'Confirmed facts (Notes = Encyclopedia)'}
              </div>
              {report.verifiedMatches.map((m, idx) => (
                <div
                  key={`${m.noteCitation}-${idx}`}
                  className="rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] px-2 py-1.5 space-y-0.5"
                >
                  <div className="text-[#292524] dark:text-[#FFF8F0]">{m.confirmation}</div>
                  <div className="font-mono text-[10px] text-[#6B655F] dark:text-[#C8BFB5]">
                    {m.noteCitation} ✓ {m.encyclopediaSource}
                  </div>
                </div>
              ))}
            </div>
          )}

          {report.missingFromNotes.length > 0 && (
            <div className="space-y-1">
              <div className="font-semibold text-[#8B6D38] dark:text-[#E2B866]">
                {isDe
                  ? 'Ergänzende Fakten aus Fachquellen'
                  : 'Helpful encyclopedia details missing from notes'}
              </div>
              {report.missingFromNotes.map((miss, idx) => (
                <div
                  key={`${miss.topic}-${idx}`}
                  className="rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] px-2 py-1.5"
                >
                  <span className="font-semibold text-[#292524] dark:text-[#FFF8F0]">
                    {miss.topic}:{' '}
                  </span>
                  <span className="text-[#6B655F] dark:text-[#C8BFB5]">{miss.encyclopediaFact}</span>
                  <span className="ml-1 font-mono text-[10px] text-[#6B655F] dark:text-[#C8BFB5]">
                    ({miss.encyclopediaSource})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
