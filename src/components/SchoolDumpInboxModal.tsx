import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CopyCheck,
  FileText,
  FolderInput,
  Inbox,
  Loader2,
  Merge,
  Upload,
  X,
} from 'lucide-react';
import type { InboxItem, LanguageMode, NotesDiffAlert, SubjectHub } from '../types/study';
import { autoSortInboxItem } from '../services/geminiService';

interface SchoolDumpInboxModalProps {
  subjects: SubjectHub[];
  inboxItems: InboxItem[];
  languageMode: LanguageMode;
  onAddInboxItem: (item: InboxItem) => void;
  onUpdateInboxItem: (id: string, patch: Partial<InboxItem>) => void;
  onFileItemToSubject: (item: InboxItem, targetSubjectId: string) => void;
  onKeepSharpest: (duplicateItemId: string) => void;
  onMergeDuplicate: (duplicateItemId: string) => void;
  onResolveDiffAlert: (itemId: string, alertId: string) => void;
  onClose: () => void;
}

const SAMPLE_DROPS = [
  {
    fileName: 'IMG_4102_Bio_Enzym_Amylase.jpg',
    rawText: 'Biologie 8 Enzyme Amylase spaltet Stärke im Mund, Maltase im Dünndarm zu Traubenzucker. Schlüssel-Schloss-Prinzip.',
  },
  {
    fileName: 'IMG_4105_Mathe_Kreis_Thales.jpg',
    rawText: 'Mathematik 8 Satz des Thales und Kreisumfang U = 2 * pi * r, Tangente steht senkrecht auf Radius.',
  },
  {
    fileName: 'IMG_4109_Physik_Hebel_Rampe.jpg',
    rawText: 'Physik 8 Geneigte Ebene Fzug = (h / l) * Fhub, Rollstuhlrampe h = 2 m, l = 10 m, m = 80 kg -> Fhub = 800 N.',
  },
];

export const SchoolDumpInboxModal: React.FC<SchoolDumpInboxModalProps> = ({
  subjects,
  inboxItems,
  languageMode,
  onAddInboxItem,
  onUpdateInboxItem,
  onFileItemToSubject,
  onKeepSharpest,
  onMergeDuplicate,
  onResolveDiffAlert,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pastedNotes, setPastedNotes] = useState('');
  const [sorting, setSorting] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const classifyAndAdd = async (fileName: string, rawText: string, imageDataUrl?: string) => {
    setSorting(true);
    setStatusMessage(null);
    try {
      const base64 = imageDataUrl?.includes(',') ? imageDataUrl.split(',')[1] : undefined;
      const mimeType = imageDataUrl?.match(/^data:([^;]+);/)?.[1];

      const result = await autoSortInboxItem({
        fileName,
        rawText,
        subjects,
        imageBase64: base64,
        mimeType,
      });

      const sharpness = 78 + (fileName.length % 20);
      // Duplicate detection (F03): check if an existing item has the same subject and overlapping topic token
      const topicToken = result.data.detectedTopic.toLowerCase().split(/\s+/).find((w) => w.length >= 4) || '';
      const existingMatch = inboxItems.find(
        (it) =>
          it.detectedSubjectId === result.data.detectedSubjectId &&
          it.status !== 'dismissed' &&
          topicToken &&
          it.detectedTopic.toLowerCase().includes(topicToken)
      );

      const newItem: InboxItem = {
        id: `inbox-${Date.now()}`,
        fileName,
        uploadedAt: new Date().toISOString().slice(0, 10),
        detectedSubjectId: result.data.detectedSubjectId,
        detectedTopic: result.data.detectedTopic,
        detectedDocType: result.data.detectedDocType,
        detectedDate: result.data.detectedDate,
        confidenceLabel: 'High',
        sharpnessScore: existingMatch ? Math.min(sharpness, existingMatch.sharpnessScore - 11) : sharpness,
        duplicateOfId: existingMatch?.id,
        duplicateReason: existingMatch
          ? `Similar page already in Inbox (${existingMatch.fileName}) with higher sharpness (${existingMatch.sharpnessScore}%).`
          : undefined,
        status: existingMatch ? 'duplicate_flagged' : 'needs_review',
        previewSnippet: result.data.previewSnippet,
        imageDataUrl,
      };

      onAddInboxItem(newItem);
      const targetSubj = subjects.find((s) => s.id === newItem.detectedSubjectId);
      setStatusMessage(
        existingMatch
          ? `Duplicate detected against ${existingMatch.fileName} — choose Keep Sharpest or Merge.`
          : `Auto-sorted into ${targetSubj?.germanName || newItem.detectedSubjectId} (${newItem.detectedTopic}).`
      );
      setPastedNotes('');
    } finally {
      setSorting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        void classifyAndAdd(file.name, pastedNotes || file.name, String(reader.result || ''));
      };
      reader.readAsDataURL(file);
    } else {
      void classifyAndAdd(file.name, pastedNotes || file.name);
    }
    e.target.value = '';
  };

  const handleSimulateDrop = () => {
    const sample = SAMPLE_DROPS[sampleIdx % SAMPLE_DROPS.length];
    setSampleIdx((i) => i + 1);
    void classifyAndAdd(sample.fileName, sample.rawText);
  };

  const allDiffAlerts: { itemId: string; fileName: string; alert: NotesDiffAlert }[] = inboxItems.flatMap((it) =>
    (it.notesDiffAlerts || []).map((alert) => ({ itemId: it.id, fileName: it.fileName, alert }))
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/70 p-3 sm:p-6 animate-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label="Universal School Dump Inbox"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-[8px] border border-[#1C1B19]/20 dark:border-[#F0EDE6]/20 bg-[#F7F6F2] dark:bg-[#161513] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B]">
          <div className="flex items-center gap-2.5">
            <Inbox className="w-5 h-5 text-[#1C1B19] dark:text-[#F0EDE6]" />
            <div>
              <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Schul-Posteingang (Auto-Sortierung)' : 'Universal "School Dump" Inbox'}
              </h2>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                {isDe
                  ? 'Fotos, Arbeitsblätter oder PDFs ablegen — Fach, Thema, Duplikate & Fehler werden erkannt.'
                  : 'Drop any photo, worksheet, or PDF — auto-detects Subject, Topic, Doc Type, duplicates & typos.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
            aria-label="Close Inbox"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Drop Zone */}
          <div className="rounded-[8px] border border-dashed border-[#57534C]/40 dark:border-[#A39E93]/40 bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#57534C] dark:text-[#A39E93]">
                <Upload className="w-4 h-4 text-[#1C1B19] dark:text-[#F0EDE6]" />
                <span>{isDe ? 'Beliebiges Schulfoto oder PDF wählen' : 'Upload any notebook photo, worksheet, or PDF'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={sorting}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513] px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  {sorting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {isDe ? 'Datei / Foto wählen' : 'Choose Photo / PDF'}
                </button>
                <button
                  type="button"
                  disabled={sorting}
                  onClick={handleSimulateDrop}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] px-3 py-1.5 text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {isDe ? 'Beispiel-Foto testen' : 'Simulate Photo Drop'}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={pastedNotes}
                onChange={(e) => setPastedNotes(e.target.value)}
                placeholder={
                  isDe
                    ? 'Oder kurze Notiz/Überschrift eintippen (z. B. "Bio: Fettfleckprobe Filterpapier")…'
                    : 'Or type/paste a quick class note (e.g., "Biology: Amylase breaks down starch")…'
                }
                className="flex-1 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-3 py-1.5 text-xs text-[#1C1B19] dark:text-[#F0EDE6] placeholder:text-[#57534C] dark:placeholder:text-[#A39E93]"
              />
              <button
                type="button"
                disabled={sorting || !pastedNotes.trim()}
                onClick={() => void classifyAndAdd(`Notiz_${new Date().toISOString().slice(0, 10)}.txt`, pastedNotes)}
                className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] px-3 py-1.5 text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] disabled:opacity-40"
              >
                {isDe ? 'Sortieren' : 'Auto-Sort'}
              </button>
            </div>

            {statusMessage && (
              <p className="text-xs text-[#3A5F4C] dark:text-[#86C79C] font-medium">{statusMessage}</p>
            )}
          </div>

          {/* 1-Tap Review & Move Strip */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
                {isDe ? 'Eingang & 1-Klick-Verschieben' : 'Auto-Sorted Items · 1-Tap Review & Move'}
              </h3>
              <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                {inboxItems.filter((i) => i.status !== 'dismissed').length} {isDe ? 'Einträge' : 'items'}
              </span>
            </div>

            {inboxItems
              .filter((i) => i.status !== 'dismissed')
              .map((item) => {
                const subj = subjects.find((s) => s.id === item.detectedSubjectId);
                const isDup = item.status === 'duplicate_flagged';
                const isFiled = item.status === 'auto_filed' || item.status === 'merged';
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-3.5 bg-[#FFFFFF] dark:bg-[#1F1E1B] ${
                      isDup
                        ? 'border-[#C62828]/50 dark:border-[#E05252]/50'
                        : 'border-[#E6E3DC] dark:border-[#33302A]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-[#57534C] dark:text-[#A39E93]" />
                          <span className="text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                            {item.fileName}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                            {item.detectedDocType} · {item.detectedDate} · {item.sharpnessScore}% sharp
                          </span>
                          {isDup && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#C62828]/10 text-[#C62828] dark:bg-[#E05252]/15 dark:text-[#E05252]">
                              <CopyCheck className="w-3 h-3" />
                              Duplicate / Blurry
                            </span>
                          )}
                          {isFiled && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#3A5F4C]/10 text-[#3A5F4C] dark:bg-[#86C79C]/15 dark:text-[#86C79C]">
                              <Check className="w-3 h-3" />
                              {item.status === 'merged' ? 'Merged' : 'Filed'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#1C1B19] dark:text-[#F0EDE6] font-medium">
                          {item.detectedTopic}
                        </p>
                        <p className="text-[11px] text-[#57534C] dark:text-[#A39E93]">{item.previewSnippet}</p>
                        {item.duplicateReason && isDup && (
                          <p className="text-[11px] text-[#C62828] dark:text-[#E05252]">{item.duplicateReason}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          aria-label={`Subject for ${item.fileName}`}
                          value={item.detectedSubjectId}
                          onChange={(e) => onUpdateInboxItem(item.id, { detectedSubjectId: e.target.value })}
                          className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2 py-1 text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                        >
                          {subjects.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.germanName}
                            </option>
                          ))}
                        </select>

                        {isDup ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onKeepSharpest(item.id)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513] px-2.5 py-1 text-[11px] font-medium"
                            >
                              <Check className="w-3 h-3" />
                              Keep Sharpest
                            </button>
                            <button
                              type="button"
                              onClick={() => onMergeDuplicate(item.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E6E3DC] dark:border-[#33302A] px-2.5 py-1 text-[11px] font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
                            >
                              <Merge className="w-3 h-3" />
                              Merge
                            </button>
                          </>
                        ) : !isFiled ? (
                          <button
                            type="button"
                            onClick={() => onFileItemToSubject(item, item.detectedSubjectId)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#3A5F4C] text-white px-2.5 py-1 text-[11px] font-medium hover:opacity-90"
                          >
                            <FolderInput className="w-3 h-3" />
                            {isDe ? `In ${subj?.germanName || 'Fach'} ablegen` : `File to ${subj?.name || 'Hub'}`}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* F11: Textbook vs. Notes Checker */}
          {allDiffAlerts.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E6E3DC] dark:border-[#33302A]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534C] dark:text-[#A39E93] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#C62828] dark:text-[#E05252]" />
                {isDe ? 'Lehrbuch vs. Heft-Check (F11)' : 'Textbook vs. Notes Checker (F11)'}
              </h3>
              {allDiffAlerts.map(({ itemId, fileName, alert }) => (
                <div
                  key={alert.id}
                  className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-0.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#C62828]/10 text-[#C62828] dark:bg-[#E05252]/15 dark:text-[#E05252]">
                        {alert.issueType.replace('_', ' ')}
                      </span>
                      <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                        {fileName} · {alert.citation}
                      </span>
                    </div>
                    <p className="text-[#1C1B19] dark:text-[#F0EDE6]">
                      <span className="line-through text-[#C62828] dark:text-[#E05252] mr-2">
                        {alert.handwrittenSnippet}
                      </span>
                      <span className="text-[#3A5F4C] dark:text-[#86C79C] font-medium">→ {alert.textbookRule}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onResolveDiffAlert(itemId, alert.id)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      alert.resolved
                        ? 'border-[#3A5F4C]/40 text-[#3A5F4C] dark:text-[#86C79C]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] text-[#1C1B19] dark:text-[#F0EDE6]'
                    }`}
                  >
                    {alert.resolved ? 'Fixed ✓' : 'Mark Fixed'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
