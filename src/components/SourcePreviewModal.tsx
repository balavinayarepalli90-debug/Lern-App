import React, { useEffect, useState } from 'react';
import { X, FileText, Upload } from 'lucide-react';
import type { GroundedSource, LanguageMode } from '../types/study';
import { getSourceBlob, saveSourceBlob } from '../lib/sourceBlobStore';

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
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blobMime, setBlobMime] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let activeUrl: string | null = null;
    let cancelled = false;
    getSourceBlob(source.id).then((rec) => {
      if (cancelled || !rec) return;
      activeUrl = URL.createObjectURL(rec.blob);
      setBlobUrl(activeUrl);
      setBlobMime(rec.mimeType);
    });
    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [source.id]);

  const handleAttachLocalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await saveSourceBlob(source.id, file, file.name);
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      const nextUrl = URL.createObjectURL(file);
      setBlobUrl(nextUrl);
      setBlobMime(file.type || 'application/octet-stream');
      setUploadStatus(`Saved locally (${Math.round(file.size / 1024)} KB)`);
    } catch {
      setUploadStatus('Could not save local preview in this browser.');
    }
  };

  const activePage =
    source.pages.find((p) => p.pageNumber === pageNumber) ?? source.pages[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Grounded source preview: ${source.fileName}`}
      className="fixed inset-0 z-50 bg-[#292524]/45 dark:bg-black/70 flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div className="w-full max-w-2xl rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in">
        <div className="px-5 py-3.5 border-b border-[#EAE2D8] dark:border-[#443E3A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#6B655F] dark:text-[#C8BFB5] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0] truncate">
                {source.fileName}
              </h2>
              <div className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5] font-mono">
                Citation [{source.shortCitation}] · Uploaded {source.uploadedAt}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <label className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] text-[11px] font-medium text-[#292524] dark:text-[#FFF8F0] hover:bg-[#FFF8F0] dark:hover:bg-[#3D3835] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Attach local file</span>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={handleAttachLocalFile}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close source preview"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Page switcher when multi-page */}
        {source.pages.length > 1 && (
          <div className="px-5 py-2 border-b border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5] mr-1">Page:</span>
            {source.pages.map((p) => (
              <button
                key={p.pageNumber}
                type="button"
                onClick={() => setPageNumber(p.pageNumber)}
                className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                  p.pageNumber === pageNumber
                    ? 'bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524]'
                    : 'bg-white dark:bg-[#332F2D] border border-[#EAE2D8] dark:border-[#443E3A] text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]'
                }`}
              >
                S. {p.pageNumber}
              </button>
            ))}
          </div>
        )}

        {/* Academic sheet preview + real IndexedDB file/image preview */}
        {activePage && (
          <div className="p-6 exam-paper-surface text-[#292524] space-y-4 max-h-[75vh] overflow-y-auto">
            {uploadStatus && (
              <div className="text-xs font-mono text-[#3A5F4C] bg-[#FFF8F0] border border-[#EAE2D8] rounded-[6px] px-3 py-1.5">
                {uploadStatus}
              </div>
            )}

            {blobUrl && blobMime?.startsWith('image/') && (
              <img
                src={blobUrl}
                alt={`Local file preview of ${source.fileName}`}
                className="w-full max-h-72 object-contain rounded-[6px] border border-[#EAE2D8] bg-white"
              />
            )}

            {blobUrl && blobMime === 'application/pdf' && (
              <object
                data={blobUrl}
                type="application/pdf"
                aria-label={`PDF preview of ${source.fileName}`}
                className="w-full h-72 rounded-[6px] border border-[#EAE2D8] bg-white"
              >
                <a href={blobUrl} target="_blank" rel="noreferrer" className="underline text-xs">
                  Open local PDF preview
                </a>
              </object>
            )}

            {!blobUrl && source.previewImageDataUrl && (
              <img
                src={source.previewImageDataUrl}
                alt={`Scanned board preview of ${source.fileName}`}
                className="w-full max-h-56 object-contain rounded-[6px] border border-[#EAE2D8] bg-white"
              />
            )}

            <div className="flex items-center justify-between border-b border-[#EAE2D8] pb-2">
              <h3 className="font-serif text-lg font-semibold text-[#292524]">
                {activePage.heading}
              </h3>
              <span className="font-mono text-xs text-[#6B655F]">
                Seite {activePage.pageNumber}
              </span>
            </div>

            <p className="font-serif text-sm text-[#292524] leading-relaxed">
              {activePage.excerptDe}
            </p>

            {languageMode === 'en_de' && activePage.excerptEn !== activePage.excerptDe && (
              <p className="text-xs text-[#6B655F] leading-relaxed border-t border-[#EAE2D8] pt-3">
                <strong className="text-[#292524]">EN: </strong>
                {activePage.excerptEn}
              </p>
            )}

            {activePage.formulas.length > 0 && (
              <div className="rounded-[6px] border border-[#EAE2D8] bg-white px-3.5 py-2.5">
                <div className="text-[11px] font-semibold text-[#6B655F] uppercase mb-1">
                  Key Formulas
                </div>
                <div className="font-mono text-xs text-[#292524] flex flex-wrap gap-x-4 gap-y-1">
                  {activePage.formulas.map((f) => (
                    <span key={f}>{f}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="text-xs text-[#6B655F]">
              <span className="font-semibold text-[#292524]">Teacher Fachbegriffe: </span>
              {activePage.fachbegriffe.join(' · ')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
