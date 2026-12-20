import React, { useState } from 'react';
import { X, FileText } from 'lucide-react';
import type { GroundedSource, LanguageMode } from '../types/study';

interface SourcePreviewModalProps {
  source: GroundedSource;
  initialPage?: number;
  languageMode: LanguageMode;
  onClose: () => void;
}

export const SourcePreviewModal: React.FC<SourcePreviewModalProps> = ({
  source,
  initialPage = 1,
  languageMode,
  onClose,
}) => {
  const [pageNumber, setPageNumber] = useState(
    source.pages.some((p) => p.pageNumber === initialPage)
      ? initialPage
      : source.pages[0]?.pageNumber ?? 1
  );

  const activePage =
    source.pages.find((p) => p.pageNumber === pageNumber) ?? source.pages[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Grounded source preview: ${source.fileName}`}
      className="fixed inset-0 z-50 bg-[#1C1B19]/45 dark:bg-black/70 flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div className="w-full max-w-2xl rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in">
        <div className="px-5 py-3.5 border-b border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#57534C] dark:text-[#A39E93] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] truncate">
                {source.fileName}
              </h2>
              <div className="text-[11px] text-[#57534C] dark:text-[#A39E93] font-mono">
                Citation [{source.shortCitation}] · Uploaded {source.uploadedAt}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close source preview"
            className="p-1.5 rounded text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Page switcher when multi-page */}
        {source.pages.length > 1 && (
          <div className="px-5 py-2 border-b border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-[#57534C] dark:text-[#A39E93] mr-1">Page:</span>
            {source.pages.map((p) => (
              <button
                key={p.pageNumber}
                type="button"
                onClick={() => setPageNumber(p.pageNumber)}
                className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                  p.pageNumber === pageNumber
                    ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                    : 'bg-white dark:bg-[#1F1E1B] border border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                }`}
              >
                S. {p.pageNumber}
              </button>
            ))}
          </div>
        )}

        {/* Academic sheet preview of the cited page */}
        {activePage && (
          <div className="p-6 exam-paper-surface text-[#1C1B19] space-y-4 max-h-[75vh] overflow-y-auto">
            {source.previewImageDataUrl && (
              <img
                src={source.previewImageDataUrl}
                alt={`Scanned board preview of ${source.fileName}`}
                className="w-full max-h-56 object-contain rounded-[6px] border border-[#E6E3DC] bg-white"
              />
            )}

            <div className="flex items-center justify-between border-b border-[#E6E3DC] pb-2">
              <h3 className="font-serif text-lg font-semibold text-[#1C1B19]">
                {activePage.heading}
              </h3>
              <span className="font-mono text-xs text-[#57534C]">
                Seite {activePage.pageNumber}
              </span>
            </div>

            <p className="font-serif text-sm text-[#1C1B19] leading-relaxed">
              {activePage.excerptDe}
            </p>

            {languageMode === 'en_de' && activePage.excerptEn !== activePage.excerptDe && (
              <p className="text-xs text-[#57534C] leading-relaxed border-t border-[#E6E3DC] pt-3">
                <strong className="text-[#1C1B19]">EN: </strong>
                {activePage.excerptEn}
              </p>
            )}

            {activePage.formulas.length > 0 && (
              <div className="rounded-[6px] border border-[#E6E3DC] bg-white px-3.5 py-2.5">
                <div className="text-[11px] font-semibold text-[#57534C] uppercase mb-1">
                  Key Formulas
                </div>
                <div className="font-mono text-xs text-[#1C1B19] flex flex-wrap gap-x-4 gap-y-1">
                  {activePage.formulas.map((f) => (
                    <span key={f}>{f}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="text-xs text-[#57534C]">
              <span className="font-semibold text-[#1C1B19]">Teacher Fachbegriffe: </span>
              {activePage.fachbegriffe.join(' · ')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
