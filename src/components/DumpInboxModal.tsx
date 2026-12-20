import { useState } from 'react';
import { Inbox, Upload, X } from 'lucide-react';

type DumpItem = {
  id: string;
  filename: string;
  kind: string;
  date: string;
  sharpness: string;
  status: 'Filed' | 'Duplicate / blurry';
  subject: string;
  excerpt: string;
  note?: string;
};

const INITIAL_ITEMS: DumpItem[] = [
  {
    id: 'dump-1',
    filename: 'IMG_4017_Geneigte_Ebene_Hebel.jpg',
    kind: 'board_scan',
    date: '2026-12-11',
    sharpness: '92% sharp',
    status: 'Filed',
    subject: 'Physik',
    excerpt: 'Geneigte Ebene & Hebelgesetz (LB 6/351)  F_zug = (h/l) · F_hub  Rollstuhlrampen h = 2 m, l = 10 m, m = 80 kg.',
  },
  {
    id: 'dump-2',
    filename: 'IMG_3982_Station3_Etiketten_copy.jpg',
    kind: 'worksheet',
    date: '2026-12-10',
    sharpness: '60% sharp',
    status: 'Duplicate / blurry',
    subject: 'Biologie',
    excerpt: 'Station 3: Etiketten-Detektive (Müsli-Riegel)  Muss-Riegel 27 g Zucker = 9 Würfel; Cola 10,6 g = 3,5 Würfel.',
    note: 'Near-duplicate of IMG_3982 (Biology binder with softer focus, 60% vs 94%).',
  },
  {
    id: 'dump-3',
    filename: 'IMG_3980_Fontane_Monolog_Abel.jpg',
    kind: 'note',
    date: '2026-12-10',
    sharpness: '91% sharp',
    status: 'Filed',
    subject: 'Deutsch',
    excerpt: 'Fontane „Unterm Birnbaum“: innerer Monolog von Abel. „Ich hoffe das mein Plan funktioniert…“ — deutliches Check & Ich-Form im Präsens.',
  },
];

const CHECKS = [
  {
    id: 'check-1',
    unit: 'DROPPED UNIT',
    detail: 'IMG_4017_Geneigte_Ebene_Hebel.jpg  IMG_3998_Kraft_Umrechnungen',
    notes: '2,58 kg = 25,8 N (überschrieben)  — Bei g = 10 N/kg gilt 2,58 kg · 10 N/kg = 25,8 N (nicht 35,8 N).',
  },
  {
    id: 'check-2',
    unit: 'CONCEPT MISMATCH',
    detail: 'IMG_3982_Station3_Etiketten_copy.jpg  LB 8/144  Enzyme',
    notes: 'Enzyme wirken nur in einem sauren Umgebung? (Bio LK)  — Nur Pepsin im Magen braucht Säure; Amylase im Mund arbeitet neutral.',
  },
];

export function DumpInboxModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [draft, setDraft] = useState('');
  const [fixed, setFixed] = useState<Record<string, boolean>>({});

  if (!open) return null;

  const addNote = () => {
    const text = draft.trim();
    if (!text) return;
    setItems((current) => [
      {
        id: `dump-${Date.now()}`,
        filename: 'typed-class-note.txt',
        kind: 'note',
        date: '2026-12-20',
        sharpness: 'typed',
        status: 'Filed',
        subject: /bio|stärke|amylase/i.test(text) ? 'Biologie' : /deutsch|fontane/i.test(text) ? 'Deutsch' : 'Physik',
        excerpt: text,
      },
      ...current,
    ]);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Universal School Dump Inbox">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border shadow-xl" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div className="flex items-start gap-2">
            <Inbox size={18} className="mt-0.5" />
            <div>
              <h2 className="text-base font-semibold">Universal “School Dump” Inbox</h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--secondary)' }}>
                Drop any photo, worksheet, or PDF — auto-detects Subject, Topic, Doc Type, duplicates & typos.
              </p>
            </div>
          </div>
          <button type="button" className="min-h-11 min-w-11" aria-label="Close dump inbox" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 overflow-auto p-4">
          <div className="rounded-lg border border-dashed p-3" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
            <p className="flex items-center gap-2 text-sm">
              <Upload size={16} />
              Upload any notebook photo, worksheet, or PDF
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
                Choose Photo / PDF
                <input type="file" accept="image/*,.pdf" className="sr-only" />
              </label>
              <button
                type="button"
                className="min-h-11 rounded border px-3 text-sm"
                style={{ borderColor: 'var(--hairline)' }}
                onClick={() =>
                  setItems((current) => [
                    {
                      id: `sim-${Date.now()}`,
                      filename: 'IMG_sample_photo_drop.jpg',
                      kind: 'photo',
                      date: '2026-12-20',
                      sharpness: '88% sharp',
                      status: 'Filed',
                      subject: 'Physik',
                      excerpt: 'Sample board photo: F = m · g with the factor 10.',
                    },
                    ...current,
                  ])
                }
              >
                Simulate Photo Drop
              </button>
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder='Or type/paste a quick class note (e.g., "Biology: Amylase breaks down starch")…'
                className="min-h-11 flex-1 rounded border px-3 text-sm"
                style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}
              />
              <button type="button" className="min-h-11 rounded border px-3 text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={addNote}>
                Auto-Sort
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
              Auto-sorted items · 1-tap review & move
            </p>
            <span className="text-[11px]" style={{ color: 'var(--secondary)' }}>
              {items.length} items
            </span>
          </div>

          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="rounded-lg border p-3" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
                <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--secondary)' }}>
                  <span className="font-medium" style={{ color: 'var(--ink)' }}>
                    {item.filename}
                  </span>
                  <span>{item.kind}</span>
                  <span>{item.date}</span>
                  <span>{item.sharpness}</span>
                  <span
                    className="rounded px-1.5 py-0.5"
                    style={{
                      background: item.status === 'Filed' ? 'color-mix(in srgb, var(--green-ok) 12%, transparent)' : 'color-mix(in srgb, var(--red-pen) 12%, transparent)',
                      color: item.status === 'Filed' ? 'var(--green-ok)' : 'var(--red-pen-text)',
                    }}
                  >
                    {item.status}
                  </span>
                  <span className="ml-auto rounded border px-2 py-0.5" style={{ borderColor: 'var(--hairline)' }}>
                    {item.subject}
                  </span>
                </div>
                <p className="mt-2 text-sm">{item.excerpt}</p>
                {item.note && (
                  <p className="mt-1 text-xs" style={{ color: 'var(--red-pen-text)' }}>
                    {item.note}
                  </p>
                )}
                {item.status === 'Duplicate / blurry' && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
                      Keep Sharpest
                    </button>
                    <button type="button" className="min-h-11 rounded border px-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
                      Merge
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <section className="rounded-lg border p-3" style={{ borderColor: 'color-mix(in srgb, var(--red-pen) 30%, var(--hairline))', background: 'var(--card)' }}>
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--red-pen-text)' }}>
              Textbook vs. Notes Checker ({CHECKS.length})
            </p>
            <ul className="mt-2 space-y-3">
              {CHECKS.map((check) => (
                <li key={check.id} className="border-t pt-2 text-xs" style={{ borderColor: 'var(--hairline)' }}>
                  <p className="font-semibold" style={{ color: 'var(--red-pen-text)' }}>
                    {check.unit} · {check.detail}
                  </p>
                  <p className="mt-1" style={{ color: 'var(--secondary)' }}>
                    {check.notes}
                  </p>
                  <button
                    type="button"
                    className="mt-2 min-h-11 rounded border px-3 text-sm"
                    style={{ borderColor: 'var(--hairline)' }}
                    onClick={() => setFixed((current) => ({ ...current, [check.id]: true }))}
                  >
                    {fixed[check.id] ? 'Marked Fixed' : 'Mark Fixed'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
