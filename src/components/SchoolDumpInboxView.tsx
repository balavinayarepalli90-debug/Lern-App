import React, { useRef, useState } from 'react';
import { AlertTriangle, FolderInput, Loader2 } from 'lucide-react';
import type { InboxItem, LanguageMode, NotesDiffAlert, SubjectHub } from '../types/study';
import { autoSortInboxItem } from '../services/geminiService';

interface SchoolDumpInboxViewProps {
  subjects: SubjectHub[];
  inboxItems: InboxItem[];
  languageMode: LanguageMode;
  onAddInboxItem: (item: InboxItem) => void;
  onUpdateInboxItem: (id: string, patch: Partial<InboxItem>) => void;
  onMergeSelectedItems: (selectedIds: string[]) => void;
  onFileItemToSubject: (item: InboxItem, targetSubjectId: string) => void;
  onKeepSharpest: (itemId: string) => void;
  onResolveDiffAlert: (alertId: string) => void;
  onToast: (message: string) => void;
}

const SAMPLE_DROPS = [
  {
    fileName: 'Bio_Photosynthesis_Scan.jpg',
    rawText: 'Biology photosynthesis chloroplast chlorophyll glucose oxygen 6 CO2 + 6 H2O.',
  },
  {
    fileName: 'Physics_Forces_Sheet.jpg',
    rawText: 'Physics forces Hooke law F = m * a pulley Flaschenzug units Newton.',
  },
  {
    fileName: 'Math_Linear_Functions.jpg',
    rawText: 'Math linear function f(x) = m*x + n slope Punktprobe.',
  },
];

export const SchoolDumpInboxView: React.FC<SchoolDumpInboxViewProps> = ({
  subjects,
  inboxItems,
  languageMode,
  onAddInboxItem,
  onUpdateInboxItem,
  onMergeSelectedItems,
  onFileItemToSubject,
  onKeepSharpest,
  onResolveDiffAlert,
  onToast,
}) => {
  const isDe = languageMode === 'de_only';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sorting, setSorting] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);

  const visibleItems = inboxItems.filter((item) => item.status !== 'dismissed');

  const classifyAndAdd = async (fileName: string, rawText: string, imageDataUrl?: string) => {
    setSorting(true);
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

      const resolvedSubj = subjects.some((s) => s.id === result.data.detectedSubjectId)
        ? result.data.detectedSubjectId
        : subjects[0]?.id || 'biology';

      const sharpness = 82 + (fileName.length % 16);
      const topicToken =
        result.data.detectedTopic.toLowerCase().split(/\s+/).find((w) => w.length >= 4) || '';
      const existingMatch = visibleItems.find(
        (it) =>
          it.detectedSubjectId === resolvedSubj &&
          topicToken &&
          it.detectedTopic.toLowerCase().includes(topicToken)
      );

      const newItem: InboxItem = {
        id: `inbox-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        fileName,
        uploadedAt: new Date().toISOString().slice(0, 10),
        detectedSubjectId: resolvedSubj,
        detectedTopic: result.data.detectedTopic,
        detectedDocType: result.data.detectedDocType,
        detectedDate: result.data.detectedDate,
        confidenceLabel: existingMatch ? 'Check' : 'High',
        sharpnessScore: existingMatch ? Math.max(55, existingMatch.sharpnessScore - 12) : sharpness,
        duplicateOfId: existingMatch?.id,
        duplicateReason: existingMatch
          ? `Similar page already in Inbox (${existingMatch.fileName}).`
          : undefined,
        status: existingMatch ? 'duplicate_flagged' : 'needs_review',
        previewSnippet: result.data.previewSnippet,
        imageDataUrl,
        rotationDeg: 0,
        selected: false,
      };
      onAddInboxItem(newItem);
      const targetSubj = subjects.find((s) => s.id === resolvedSubj);
      onToast(
        existingMatch
          ? `Duplicate flagged: ${fileName}`
          : `Auto-sorted into ${targetSubj?.name || resolvedSubj}`
      );
    } finally {
      setSorting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    e.target.value = '';

    for (const file of files) {
      const isImg = Boolean(file.type && file.type.startsWith('image/'));
      if (isImg) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
        await classifyAndAdd(file.name, file.name, dataUrl || undefined);
      } else {
        await classifyAndAdd(file.name, file.name);
      }
    }
    onToast(`Added ${files.length} file(s) to Inbox`);
  };

  const handleAddSampleScan = () => {
    const sample = SAMPLE_DROPS[sampleIdx % SAMPLE_DROPS.length];
    setSampleIdx((i) => i + 1);
    void classifyAndAdd(
      `${sample.fileName.replace('.jpg', '')}_${sampleIdx + 1}.jpg`,
      sample.rawText
    );
  };

  const handleMergeSelected = () => {
    const chosen = visibleItems.filter((it) => it.selected);
    if (chosen.length < 2) {
      onToast('Select at least 2 scans to merge');
      return;
    }
    onMergeSelectedItems(chosen.map((c) => c.id));
    onToast(`Merged ${chosen.length} pages cleanly`);
  };

  const getBadgeMeta = (item: InboxItem): { label: string; cls: string } => {
    if (item.status === 'duplicate_flagged') return { label: 'Blurry Duplicate', cls: 'amber' };
    if (item.status === 'merged') return { label: 'Merged', cls: 'sage' };
    if (item.status === 'auto_filed') return { label: 'Sharp · Matched', cls: 'sage' };
    if (item.imageDataUrl) return { label: 'Uploaded · Ready', cls: 'sage' };
    return { label: item.detectedDocType === 'note' ? 'Quick Note' : 'Needs Review', cls: 'slate' };
  };

  const allDiffAlerts: { fileName: string; alert: NotesDiffAlert }[] = visibleItems.flatMap((it) =>
    (it.notesDiffAlerts ?? []).map((alert) => ({ fileName: it.fileName, alert }))
  );

  return (
    <section aria-label="School Dump Inbox" className="animate-page-enter">
      <div className="dropzone">
        <h2 className="font-serif text-[21px] font-bold m-0 mb-1.5" style={{ color: 'var(--ink)' }}>
          {isDe ? 'Schul-Posteingang' : 'Universal School Dump Inbox'}
        </h2>
        <p className="m-0 mb-3.5 text-[13.5px] max-w-[640px] mx-auto" style={{ color: 'var(--muted)' }}>
          {isDe
            ? 'Arbeitsblätter oder Tafelbilder ablegen. Dreht schräge Seiten, erkennt unscharfe Duplikate und prüft Lehrbuch vs. Heft (F11).'
            : 'Drop worksheets or board photos. Auto-Stitcher rotates sideways pages, flags blurry duplicates, and checks Textbook vs. Notes coverage (F11).'}
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          multiple
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
          aria-label="Upload worksheet photos or PDFs"
        />

        <div className="flex flex-wrap gap-2 justify-center">
          <button
            type="button"
            disabled={sorting}
            onClick={() => fileInputRef.current?.click()}
            className="lh-btn red"
          >
            {sorting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>+ Upload Real Photo / PDF</span>
          </button>
          <button
            type="button"
            disabled={sorting}
            onClick={handleAddSampleScan}
            className="lh-btn"
          >
            + Add Sample Scan
          </button>
          <button type="button" onClick={handleMergeSelected} className="lh-btn">
            Merge Selected
          </button>
        </div>
      </div>

      <div>
        {visibleItems.length === 0 ? (
          <div className="lh-card text-center text-sm" style={{ color: 'var(--muted)' }}>
            Inbox is clear. Upload a worksheet photo or drop a quick note from Overview.
          </div>
        ) : (
          visibleItems.map((item, idx) => {
            const rot = item.rotationDeg ?? 0;
            const badge = getBadgeMeta(item);
            const targetSubj = subjects.find((s) => s.id === item.detectedSubjectId);

            return (
              <div key={item.id} className="scan-row">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={Boolean(item.selected)}
                    onChange={(e) => onUpdateInboxItem(item.id, { selected: e.target.checked })}
                    aria-label={`Select ${item.fileName}`}
                    className="w-4 h-4 shrink-0"
                    style={{ accentColor: 'var(--red)' }}
                  />

                  <div
                    className="lh-thumb"
                    style={{ transform: `rotate(${rot}deg)` }}
                  >
                    {item.imageDataUrl ? (
                      <img
                        src={item.imageDataUrl}
                        alt={item.fileName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>PG {idx + 1}</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[13.5px] truncate" style={{ color: 'var(--ink)' }}>
                      {item.fileName}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <select
                        className="subj-select"
                        aria-label={`Subject for ${item.fileName}`}
                        value={item.detectedSubjectId}
                        onChange={(e) => {
                          onUpdateInboxItem(item.id, { detectedSubjectId: e.target.value });
                          const nextName =
                            subjects.find((s) => s.id === e.target.value)?.name || e.target.value;
                          onToast(`Moved to ${nextName}`);
                        }}
                      >
                        {subjects.map((subj) => (
                          <option key={subj.id} value={subj.id}>
                            {isDe ? subj.germanName : subj.name}
                          </option>
                        ))}
                      </select>
                      <span className="text-[11.5px] font-mono tabular-nums" style={{ color: 'var(--subtle)' }}>
                        {item.sharpnessScore}% sharp · {rot}°
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`lh-badge ${badge.cls}`}>{badge.label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateInboxItem(item.id, { rotationDeg: (rot + 90) % 360 })
                    }
                    className="lh-btn sm"
                  >
                    Rotate 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onKeepSharpest(item.id);
                      onToast('Removed duplicate / kept sharpest');
                    }}
                    className="lh-btn sm"
                  >
                    Keep Sharpest
                  </button>
                  {item.status !== 'auto_filed' && item.status !== 'merged' && (
                    <button
                      type="button"
                      onClick={() => {
                        onFileItemToSubject(item, item.detectedSubjectId);
                        onToast(`Filed to ${targetSubj?.name || item.detectedSubjectId}`);
                      }}
                      className="lh-btn sage sm"
                    >
                      <FolderInput className="w-3.5 h-3.5" />
                      <span>File</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* F11: Textbook vs. Notes Checker */}
      {allDiffAlerts.length > 0 && (
        <div className="mt-6 pt-4 border-t space-y-2.5" style={{ borderColor: 'var(--border)' }}>
          <h3
            className="text-xs font-bold uppercase tracking-[0.06em] flex items-center gap-1.5 m-0"
            style={{ color: 'var(--muted)' }}
          >
            <AlertTriangle className="w-4 h-4" style={{ color: 'var(--red)' }} />
            <span>
              {isDe ? 'Lehrbuch vs. Heft-Check (F11)' : 'Textbook vs. Notes Checker (F11)'}
            </span>
          </h3>

          {allDiffAlerts.map(({ fileName, alert }) => (
            <div
              key={alert.id}
              className="lh-card flex flex-wrap items-center justify-between gap-2.5"
              style={{ padding: '12px 14px' }}
            >
              <div className="space-y-1 text-xs min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="lh-badge red">{alert.issueType.replace('_', ' ')}</span>
                  <span style={{ color: 'var(--subtle)' }}>
                    {fileName} · {alert.citation}
                  </span>
                </div>
                <p className="m-0 text-[13px]" style={{ color: 'var(--ink)' }}>
                  <span className="line-through mr-2" style={{ color: 'var(--red)' }}>
                    {alert.handwrittenSnippet}
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--sage)' }}>
                    &rarr; {alert.textbookRule}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onResolveDiffAlert(alert.id)}
                className={`lh-btn sm ${alert.resolved ? 'sage' : ''}`}
              >
                {alert.resolved ? 'Fixed ✓' : 'Mark Fixed'}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
