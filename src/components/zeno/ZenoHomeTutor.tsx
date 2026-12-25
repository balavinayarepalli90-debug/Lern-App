import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Send } from 'lucide-react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import { loadJSON, saveJSON, loadInt, saveString, zenoKeys } from '../../lib/zenoStorage';
import { buildLocalTutorReply, type LocalNoteSnippet } from '../../lib/localTutor';
import { StudyPal } from '../study-pal/StudyPal';
import { useStudyPal, useStudyPalPose } from '../../context/StudyPalContext';
import { STUDY_PAL_META, getHomeStudyNudge, getStudyPalLine } from '../../lib/studyPal';

export type TutorMode = 'Auto' | 'Step-by-Step' | 'Quick';

export interface WidgetsState {
  order: string[];
  enabled: Record<string, boolean>;
  values: {
    examTitle: string;
    examDate: string;
    noteText: string;
    subjectCode: string;
  };
}

export const DEFAULT_WIDGETS: WidgetsState = {
  order: ['exam', 'focus', 'recent', 'note', 'progress', 'subject'],
  enabled: { exam: true, focus: true, recent: true, note: true, progress: false, subject: false },
  values: {
    examTitle: '',
    examDate: '',
    noteText: '',
    subjectCode: '',
  },
};

const GREETING_POOL: Record<AppLang, string[]> = {
  en: [
    'What are you up to?',
    'What should we crack today?',
    'Stuck on something?',
    'Ready when you are.',
    'Got a note, question, or test?',
    "Let's make this quick.",
    'Pick a topic or just ask.',
    "What's on the desk today?",
    'Where should we start?',
    'Walk me through what you need.',
  ],
  de: [
    'Was steht heute an?',
    'Woran hängst du gerade?',
    'Bereit, wenn du es bist.',
    'Frage, Notiz oder Test?',
    'Lass uns kurz anfangen.',
    'Womit starten wir heute?',
    'Was liegt auf deinem Schreibtisch?',
    'Wirf einfach eine Frage rein.',
    'Nächstes Thema?',
    'Kurz erklärt oder Schritt für Schritt?',
  ],
};

const STARTER_KEYS = {
  en: ['Explain Ohm’s Law', 'Quiz me on French', 'Plan my week'],
  de: ['Erkläre das Ohmsche Gesetz', 'Französisch abfragen', 'Woche planen'],
};

const SOURCE_ITEMS: { id: string; en: string; de: string; dot: string }[] = [
  { id: 'notes', en: 'Notes', de: 'Notizen', dot: 'coral' },
  { id: 'pdf', en: 'PDF', de: 'PDF', dot: 'coral' },
  { id: 'photo', en: 'Photo', de: 'Foto', dot: 'sage' },
  { id: 'audio', en: 'Recording', de: 'Aufnahme', dot: 'amber' },
  { id: 'web', en: 'Web', de: 'Web', dot: 'slate' },
  { id: 'more', en: 'More', de: 'Mehr', dot: 'slate' },
];

export function sanitizeWidgets(raw: unknown): WidgetsState {
  const validIds = DEFAULT_WIDGETS.order;
  if (!raw || typeof raw !== 'object') return JSON.parse(JSON.stringify(DEFAULT_WIDGETS)) as WidgetsState;
  const r = raw as WidgetsState;
  const order = Array.isArray(r.order) ? [...new Set(r.order.filter((id) => validIds.includes(id)))] : [];
  validIds.forEach((id) => {
    if (!order.includes(id)) order.push(id);
  });
  const enabled: Record<string, boolean> = {};
  validIds.forEach((id) => {
    enabled[id] = r.enabled && typeof r.enabled[id] === 'boolean' ? r.enabled[id]! : DEFAULT_WIDGETS.enabled[id]!;
  });
  const v = r.values && typeof r.values === 'object' ? r.values : DEFAULT_WIDGETS.values;
  const values = {
    examTitle: typeof v.examTitle === 'string' ? v.examTitle.slice(0, 48) : '',
    examDate: typeof v.examDate === 'string' ? v.examDate.slice(0, 24) : '',
    noteText: typeof v.noteText === 'string' ? v.noteText.slice(0, 80) : '',
    subjectCode: typeof v.subjectCode === 'string' ? v.subjectCode.toUpperCase().slice(0, 6) : '',
  };
  return { order, enabled, values };
}

function pickGreeting(lang: AppLang): string {
  const pool = GREETING_POOL[lang];
  const prev = loadInt(zenoKeys.lastGreetingIdx, -1, -1, pool.length - 1);
  let next = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && next === prev) next = (next + 1) % pool.length;
  saveString(zenoKeys.lastGreetingIdx, String(next));
  return pool[next]!;
}

export function detectGradeLog(text: string): { subject?: string; value: number; scale: 'de' | 'points' } | null {
  const q = text.trim();
  const en = q.match(/\b(?:i\s+got|got)\s+(?:a\s+)?([1-6](?:[.,]\d)?)\s+(?:in|for)\s+([A-Za-zÄÖÜäöüß]+)/i);
  if (en) {
    const value = Number.parseFloat(en[1]!.replace(',', '.'));
    if (!Number.isNaN(value)) return { subject: en[2], value, scale: 'de' };
  }
  const de =
    q.match(/\bich\s+habe\s+eine\s+([1-6](?:[.,]\d)?)\s+in\s+([A-Za-zÄÖÜäöüß]+)/i) ||
    q.match(/\b(?:ich\s+habe\s+(?:eine|eine[nr]?)\s+)?([1-6](?:[.,]\d)?)\s+(?:in|bekommen(?:\s+in)?)\s+([A-Za-zÄÖÜäöüß]+)/i);
  if (de) {
    const value = Number.parseFloat(de[1]!.replace(',', '.'));
    if (!Number.isNaN(value)) return { subject: de[2], value, scale: 'de' };
  }
  const ptsMatch = q.match(/\b(\d{1,2})\s*(?:punkte|pts|points)\b/i);
  if (ptsMatch) {
    const value = Number.parseInt(ptsMatch[1]!, 10);
    if (!Number.isNaN(value) && value >= 0 && value <= 15) return { value, scale: 'points' };
  }
  return null;
}

export interface ZenoChatTurn {
  id: string;
  role: 'user' | 'zeno';
  text: string;
  mode?: TutorMode;
}

type ChatTurn = ZenoChatTurn;

export interface ZenoHomeTutorProps {
  lang: AppLang;
  chatActive?: boolean;
  globalSubject?: string;
  subjectLabel?: string;
  onAsk?: (prompt: string, mode: TutorMode) => void | string | Promise<void | string>;
  onGradeLogged?: (payload: { subject?: string; value: number; scale: 'de' | 'points' }) => void | string;
  onOpenSource?: (source: string) => void;
  widgetsState?: WidgetsState;
  onWidgetsChange?: (state: WidgetsState) => void;
  chatResetKey?: number;
  /** When set (e.g. reopening a sidebar chat), restore full turns. */
  initialTurns?: ChatTurn[];
  localNotes?: LocalNoteSnippet[];
  onTurnsChange?: (turns: ChatTurn[]) => void;
  /** When false, skip remote onAsk and teach locally (guest). */
  allowLiveAi?: boolean;
}

export function ZenoHomeTutor({
  lang,
  chatActive = false,
  globalSubject = 'ALL',
  subjectLabel,
  onAsk,
  onGradeLogged,
  onOpenSource,
  widgetsState: widgetsProp,
  onWidgetsChange,
  chatResetKey = 0,
  initialTurns,
  localNotes = [],
  onTurnsChange,
  allowLiveAi = true,
}: ZenoHomeTutorProps) {
  const { pal } = useStudyPal();
  const { pose: homePose } = useStudyPalPose('waving', 'peeking');
  const [internalWidgets, setInternalWidgets] = useState<WidgetsState>(() =>
    sanitizeWidgets(loadJSON(zenoKeys.widgets, DEFAULT_WIDGETS))
  );
  const widgets = widgetsProp ?? internalWidgets;
  const setWidgets = useCallback(
    (next: WidgetsState) => {
      const clean = sanitizeWidgets(next);
      if (onWidgetsChange) onWidgetsChange(clean);
      else setInternalWidgets(clean);
      saveJSON(zenoKeys.widgets, clean);
    },
    [onWidgetsChange]
  );

  const [greeting, setGreeting] = useState(() => pickGreeting(lang));
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<TutorMode>('Auto');
  const [plusOpen, setPlusOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>(() => initialTurns ?? []);
  const [busy, setBusy] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [editingWidget, setEditingWidget] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const commitTurns = useCallback(
    (next: ChatTurn[] | ((prev: ChatTurn[]) => ChatTurn[])) => {
      setTurns((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        onTurnsChange?.(resolved);
        return resolved;
      });
    },
    [onTurnsChange]
  );

  useEffect(() => {
    if (!chatActive && turns.length === 0) setGreeting(pickGreeting(lang));
  }, [lang, chatActive, turns.length]);

  useEffect(() => {
    if (initialTurns && initialTurns.length > 0) {
      setTurns(initialTurns);
    } else {
      setTurns([]);
    }
    setPrompt('');
    setPlusOpen(false);
  }, [chatResetKey]); // eslint-disable-line react-hooks/exhaustive-deps -- reset only on key change

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [prompt]);

  const dateLabel = useMemo(() => {
    const loc = lang === 'de' ? 'de-DE' : 'en-US';
    return new Intl.DateTimeFormat(loc, { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date());
  }, [lang]);

  const starters = lang === 'de' ? STARTER_KEYS.de : STARTER_KEYS.en;
  const multiline = prompt.includes('\n') || prompt.length > 72;
  const inChat = chatActive || turns.length > 0;

  const submit = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const gradeHit = detectGradeLog(trimmed);
    commitTurns((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: trimmed, mode }]);
    setPrompt('');
    setPlusOpen(false);
    setBusy(true);
    try {
      if (gradeHit) {
        const logged = onGradeLogged?.(gradeHit);
        const reply =
          typeof logged === 'string' && logged.trim()
            ? logged
            : lang === 'de'
              ? `Note ${gradeHit.value} gespeichert.`
              : `Saved grade ${gradeHit.value}.`;
        commitTurns((prev) => [...prev, { id: `z-${Date.now()}`, role: 'zeno', text: reply, mode }]);
        return;
      }
      let reply = '';
      if (allowLiveAi && onAsk) {
        const remote = await onAsk(trimmed, mode);
        if (typeof remote === 'string') reply = remote;
      }
      if (!reply.trim()) {
        reply = buildLocalTutorReply({
          prompt: trimmed,
          mode,
          lang,
          subject: globalSubject,
          notes: localNotes,
        });
      }
      commitTurns((prev) => [...prev, { id: `z-${Date.now()}`, role: 'zeno', text: reply, mode }]);
    } finally {
      setBusy(false);
    }
  };

  const toggleWidget = (id: string) => {
    setWidgets({
      ...widgets,
      enabled: { ...widgets.enabled, [id]: !widgets.enabled[id] },
    });
  };

  const reorder = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const order = [...widgets.order];
    const from = order.indexOf(dragId);
    const to = order.indexOf(targetId);
    if (from < 0 || to < 0) return;
    order.splice(from, 1);
    order.splice(to, 0, dragId);
    setWidgets({ ...widgets, order });
    setDragId(null);
  };

  const visibleWidgets = widgets.order.filter((id) => widgets.enabled[id]);

  const homeNudge = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let upcomingTest: { title: string; daysUntil: number } | null = null;

    const rawPlans = [
      ...loadJSON<Array<{ type?: string; title?: string; date?: string }>>(zenoKeys.planGuest, []),
      ...loadJSON<Array<{ type?: string; title?: string; date?: string }>>(zenoKeys.planSignedIn, []),
    ];
    for (const item of rawPlans) {
      if (item?.type !== 'test' || !item.title || !item.date) continue;
      const d = new Date(`${item.date}T00:00:00`);
      if (Number.isNaN(d.getTime())) continue;
      const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
      if (diff >= 0 && (!upcomingTest || diff < upcomingTest.daysUntil)) {
        upcomingTest = { title: item.title, daysUntil: diff };
      }
    }

    if (!upcomingTest && widgets.values.examTitle.trim() && widgets.values.examDate.trim()) {
      const d = new Date(`${widgets.values.examDate.trim()}T00:00:00`);
      if (!Number.isNaN(d.getTime())) {
        const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
        if (diff >= 0) {
          upcomingTest = { title: widgets.values.examTitle.trim(), daysUntil: diff };
        }
      }
    }

    const savedQuizzes = loadJSON<unknown[]>('zeno-user-quizzes-v1', []);
    const dueCards = Array.isArray(savedQuizzes) ? savedQuizzes.length : 0;
    return getHomeStudyNudge(pal, lang, { upcomingTest, dueCards });
  }, [pal, lang, widgets.values.examTitle, widgets.values.examDate]);

  return (
    <div className="view active home-view">
      {visibleWidgets.length > 0 && (
        <div className={`widget-strip${inChat ? ' hidden' : ''}`}>
          {visibleWidgets.map((id) => (
            <div
              key={id}
              className="home-widget"
              draggable
              onDragStart={() => setDragId(id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => reorder(id)}
              onDragEnd={() => setDragId(null)}
            >
              <WidgetBody
                id={id}
                lang={lang}
                values={widgets.values}
                editing={editingWidget === id}
                onEdit={() => setEditingWidget(id)}
                onSave={(patch) => {
                  setWidgets({ ...widgets, values: { ...widgets.values, ...patch } });
                  setEditingWidget(null);
                }}
                onToggle={() => toggleWidget(id)}
              />
            </div>
          ))}
        </div>
      )}

      {!inChat && (
        <div className="home-hero-center">
          <p className="home-hero-date">{dateLabel}</p>
          <div className="home-greeting-row pal-home-greeting">
            <StudyPal
              pose={homePose}
              size={60}
              variant="svg"
              eyeTracking
              interactive
              decorative={false}
              ariaLabel={`${STUDY_PAL_META[pal].name}, ${homeNudge}`}
            />
            <div>
              <h1 className="home-hero-question">{greeting}</h1>
              <p className="pal-micro-bubble" style={{ marginTop: 6 }}>
                <strong style={{ marginRight: 6, color: 'var(--ink)' }}>{STUDY_PAL_META[pal].name}:</strong>
                <span>{homeNudge}</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {turns.length > 0 && (
        <div className="home-thread has-msgs" aria-live="polite">
          {turns.map((turn, idx) =>
            turn.role === 'user' ? (
              <p key={turn.id} className="home-user-turn">
                {turn.text}
              </p>
            ) : (
              <div key={turn.id} className="reply-block show">
                <div className="reply-pose-box">
                  <StudyPal
                    pose={busy && idx === turns.length - 1 ? 'thinking' : 'peeking'}
                    size={38}
                    variant="svg"
                    eyeTracking={!busy}
                    decorative
                  />
                </div>
                <div>
                  <div className="reply-meta">
                    <strong>{STUDY_PAL_META[pal].name}</strong>
                    <span className="mono-tag">
                      {turn.mode === 'Quick' ? t(lang, 'modeQuick') : turn.mode === 'Step-by-Step' ? t(lang, 'modeStep') : 'Auto'}
                    </span>
                  </div>
                  <p className="reply-copy">{turn.text}</p>
                </div>
              </div>
            )
          )}
          {busy && (
            <div className="reply-block show" role="status">
              <div className="reply-pose-box">
                <StudyPal pose="thinking" size={38} variant="svg" decorative />
              </div>
              <div>
                <div className="reply-meta">
                  <strong>{STUDY_PAL_META[pal].name}</strong>
                  <span className="mono-tag">{lang === 'de' ? 'Denkt nach' : 'Thinking'}</span>
                </div>
                <p className="reply-copy">{getStudyPalLine(pal, lang, 'loading')}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="home-composer-anchor">
        <div className="capsule-wrap">
          <form
            className={`composer capsule${multiline ? ' multiline' : ''}`}
            onSubmit={(e) => {
              e.preventDefault();
              void submit(prompt);
            }}
          >
            <button
              type="button"
              className="capsule-plus"
              id="capsulePlusBtn"
              aria-expanded={plusOpen}
              aria-label={lang === 'de' ? 'Quelle hinzufügen' : 'Add source'}
              onClick={() => setPlusOpen((v) => !v)}
            >
              <Plus size={18} />
            </button>
            <textarea
              ref={textareaRef}
              value={prompt}
              rows={1}
              placeholder={t(lang, 'composerPlaceholder')}
              aria-label={t(lang, 'composerPlaceholder')}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void submit(prompt);
                }
              }}
            />
            <button type="submit" className="capsule-send" aria-label={t(lang, 'askBtn')} disabled={busy}>
              <Send size={18} />
            </button>
            {plusOpen && (
              <div className="plus-popover open" id="plusPopover" role="menu">
                {SOURCE_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    className="plus-source-btn"
                    onClick={() => {
                      setPlusOpen(false);
                      onOpenSource?.(item.id);
                    }}
                  >
                    <span className={`sem-dot dot-${item.dot}`} aria-hidden />
                    {lang === 'de' ? item.de : item.en}
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>

        <div className="capsule-meta-row">
          <div className="mode-inline segmented tutor-modes" role="group" aria-label={lang === 'de' ? 'Antwortmodus' : 'Reply mode'}>
            {(['Auto', 'Step-by-Step', 'Quick'] as TutorMode[]).map((m) => (
              <button key={m} type="button" className={mode === m ? 'active' : ''} onClick={() => setMode(m)}>
                <span className={`sem-dot ${m === 'Auto' ? 'dot-amber' : m === 'Quick' ? 'dot-slate' : 'dot-coral'}`} aria-hidden />
                {m === 'Auto' ? 'Auto' : m === 'Quick' ? t(lang, 'modeQuick') : t(lang, 'modeStep')}
              </button>
            ))}
            {globalSubject !== 'ALL' && (
              <span className="subject-filter-pill">
                <span className="sem-dot dot-coral" aria-hidden />
                {subjectLabel || globalSubject}
              </span>
            )}
          </div>
        </div>

        <div className="starter-links pill-chips">
          {starters.map((s) => (
            <button key={s} type="button" className="starter-btn" onClick={() => void submit(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function WidgetBody({
  id,
  lang,
  values,
  editing,
  onEdit,
  onSave,
  onToggle,
}: {
  id: string;
  lang: AppLang;
  values: WidgetsState['values'];
  editing: boolean;
  onEdit: () => void;
  onSave: (patch: Partial<WidgetsState['values']>) => void;
  onToggle: () => void;
}) {
  const [draft, setDraft] = useState('');
  const title =
    id === 'exam'
      ? values.examTitle || (lang === 'de' ? 'Nächster Test' : 'Next test')
      : id === 'note'
        ? values.noteText || (lang === 'de' ? 'Kurze Notiz' : 'Quick note')
        : id === 'subject'
          ? values.subjectCode || (lang === 'de' ? 'Fach' : 'Subject')
          : id === 'focus'
            ? lang === 'de'
              ? 'Fokus'
              : 'Focus'
            : id === 'recent'
              ? lang === 'de'
                ? 'Zuletzt'
                : 'Recent'
              : id === 'progress'
                ? lang === 'de'
                  ? 'Fortschritt'
                  : 'Progress'
                : id;

  if (editing && (id === 'exam' || id === 'note' || id === 'subject')) {
    return (
      <form
        className="widget-pill"
        onSubmit={(e) => {
          e.preventDefault();
          if (id === 'exam') onSave({ examTitle: draft });
          else if (id === 'note') onSave({ noteText: draft });
          else onSave({ subjectCode: draft.toUpperCase() });
        }}
      >
        <input
          value={draft}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          aria-label={title}
        />
        <button type="submit" className="text-link">
          OK
        </button>
      </form>
    );
  }

  return (
    <button
      type="button"
      className="widget-pill"
      onClick={() => {
        if (id === 'exam' || id === 'note' || id === 'subject') {
          setDraft(id === 'exam' ? values.examTitle : id === 'note' ? values.noteText : values.subjectCode);
          onEdit();
        }
      }}
      onDoubleClick={onToggle}
      title={lang === 'de' ? 'Doppelklick blendet das Widget aus' : 'Double-click hides this widget'}
    >
      <span className="widget-pill-kicker">{title}</span>
      {id === 'exam' && values.examDate ? <span className="widget-pill-meta">{values.examDate}</span> : null}
    </button>
  );
}
