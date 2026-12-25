import React, { useEffect, useMemo, useState } from 'react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t, weekdaysShort } from '../../lib/i18n/appDict';
import {
  foldersStorageKey,
  gradesStorageKey,
  loadJSON,
  loadString,
  planStorageKey,
  saveJSON,
  zenoKeys,
} from '../../lib/zenoStorage';
import { sanitizeFoldersFromStorage } from './zenoAppShellUtils';
import { StudyPal } from '../study-pal/StudyPal';
import { useStudyPal } from '../../context/StudyPalContext';
import { STUDY_PAL_META, getStudyPalLine } from '../../lib/studyPal';

export interface PlanItem {
  id: string;
  type: 'event' | 'test';
  title: string;
  subject: string;
  date: string;
  notes?: string;
}

export interface GradeEntry {
  id: string;
  subject: string;
  title: string;
  category: 'exam' | 'oral' | 'quiz' | 'homework' | 'custom';
  weight: number;
  value: number;
  date: string;
}

const GRADE_WEIGHTS: Record<string, number> = {
  exam: 2.0,
  oral: 1.5,
  quiz: 1.0,
  homework: 0.5,
};

function isoLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizePlan(raw: unknown): PlanItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (x) => x && typeof x.id === 'string' && typeof x.date === 'string' && typeof x.title === 'string'
  ) as PlanItem[];
}

function sanitizeGrades(raw: unknown): GradeEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (g) => g && typeof g.id === 'string' && typeof g.value === 'number' && !Number.isNaN(g.value)
  ) as GradeEntry[];
}

function monthCells(year: number, month: number): { iso: string; day: number; outside: boolean }[] {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - startOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { iso: isoLocal(d), day: d.getDate(), outside: d.getMonth() !== month };
  });
}

function computeStats(entries: GradeEntry[]) {
  let sumW = 0;
  let sumVW = 0;
  let hasExam = false;
  entries.forEach((e) => {
    const w = e.weight > 0 ? e.weight : 1;
    sumW += w;
    sumVW += e.value * w;
    if (e.category === 'exam') hasExam = true;
  });
  const avg = sumW > 0 ? sumVW / sumW : 0;
  return { avg, credits: sumW, pred: avg > 0 ? avg : 0, hasExam };
}

function trendArrow(entries: GradeEntry[]): string {
  if (entries.length < 2) return '→';
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const mid = Math.floor(sorted.length / 2);
  const early = computeStats(sorted.slice(0, mid)).avg;
  const late = computeStats(sorted.slice(mid)).avg;
  if (late < early - 0.15) return '↑';
  if (late > early + 0.15) return '↓';
  return '→';
}

export interface ZenoStudyPlanProps {
  lang: AppLang;
  isSignedIn: boolean;
  globalSubject: string;
  gradingScale?: '1-6' | '0-15';
}

type Tab = 'calendar' | 'tests' | 'grades';

export function ZenoStudyPlan({ lang, isSignedIn, globalSubject, gradingScale = '1-6' }: ZenoStudyPlanProps) {
  const { pal } = useStudyPal();
  const [tab, setTab] = useState<Tab>('calendar');
  const [planItems, setPlanItems] = useState<PlanItem[]>(() => sanitizePlan(loadJSON(planStorageKey(isSignedIn), [])));
  const [grades, setGrades] = useState<GradeEntry[]>(() => sanitizeGrades(loadJSON(gradesStorageKey(isSignedIn), [])));
  const [folders, setFolders] = useState(() => sanitizeFoldersFromStorage(loadJSON(foldersStorageKey(isSignedIn), [])));
  const today = isoLocal(new Date());
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selectedDay, setSelectedDay] = useState(today);
  const [dayForm, setDayForm] = useState<'event' | 'test' | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [testModal, setTestModal] = useState(false);
  const [gradeModal, setGradeModal] = useState(false);
  const [testTitle, setTestTitle] = useState('');
  const [testSubject, setTestSubject] = useState('');
  const [testDate, setTestDate] = useState(today);
  const [gSubject, setGSubject] = useState('');
  const [gTitle, setGTitle] = useState('');
  const [gCategory, setGCategory] = useState<GradeEntry['category']>('quiz');
  const [gCustomWeight, setGCustomWeight] = useState('');
  const [gValue, setGValue] = useState('');
  const [gDate, setGDate] = useState(today);
  const [openSubject, setOpenSubject] = useState<string | null>(null);
  const scale = gradingScale || (loadString(zenoKeys.gradingScale, '1-6') === '0-15' ? '0-15' : '1-6');

  useEffect(() => {
    setPlanItems(sanitizePlan(loadJSON(planStorageKey(isSignedIn), [])));
    setGrades(sanitizeGrades(loadJSON(gradesStorageKey(isSignedIn), [])));
    setFolders(sanitizeFoldersFromStorage(loadJSON(foldersStorageKey(isSignedIn), [])));
  }, [isSignedIn]);

  useEffect(() => {
    const reload = () => {
      setGrades(sanitizeGrades(loadJSON(gradesStorageKey(isSignedIn), [])));
      setFolders(sanitizeFoldersFromStorage(loadJSON(foldersStorageKey(isSignedIn), [])));
      setPlanItems(sanitizePlan(loadJSON(planStorageKey(isSignedIn), [])));
    };
    window.addEventListener('zeno-grades-changed', reload);
    window.addEventListener('zeno-folders-changed', reload);
    return () => {
      window.removeEventListener('zeno-grades-changed', reload);
      window.removeEventListener('zeno-folders-changed', reload);
    };
  }, [isSignedIn]);

  const subjectOptions = folders.map((f) => f.code);
  const defaultSubject = globalSubject !== 'ALL' ? globalSubject : subjectOptions[0] || 'GEN';
  const subjectChoices = subjectOptions.length > 0 ? subjectOptions : [defaultSubject];

  const savePlan = (next: PlanItem[]) => {
    setPlanItems(next);
    saveJSON(planStorageKey(isSignedIn), next);
  };
  const saveGrades = (next: GradeEntry[]) => {
    setGrades(next);
    saveJSON(gradesStorageKey(isSignedIn), next);
    window.dispatchEvent(new Event('zeno-grades-changed'));
  };

  const cells = useMemo(() => monthCells(cursor.y, cursor.m), [cursor.y, cursor.m]);
  const monthLabel = new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(cursor.y, cursor.m, 1));

  const filterSubject = globalSubject !== 'ALL' ? globalSubject : null;
  const tests = planItems.filter((x) => x.type === 'test' && (!filterSubject || x.subject === filterSubject));
  const upcoming = tests.filter((x) => x.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = tests.filter((x) => x.date < today).sort((a, b) => b.date.localeCompare(a.date));
  const visibleGrades = filterSubject ? grades.filter((g) => g.subject === filterSubject) : grades;
  const stats = computeStats(visibleGrades);

  const subjectsWithGrades = useMemo(() => {
    const codes = [...new Set(visibleGrades.map((g) => g.subject))];
    return codes.map((code) => {
      const entries = visibleGrades.filter((g) => g.subject === code);
      const s = computeStats(entries);
      const rounded =
        scale === '0-15' ? Math.round(Math.min(15, Math.max(0, s.pred))) : Math.min(6, Math.max(1, Math.round(s.pred)));
      const conf =
        entries.length >= 4
          ? lang === 'de'
            ? 'hoch'
            : 'high'
          : entries.length >= 2
            ? lang === 'de'
              ? 'mittel'
              : 'medium'
            : lang === 'de'
              ? 'niedrig'
              : 'low';
      return { code, entries, stats: s, rounded, conf, trend: trendArrow(entries) };
    });
  }, [visibleGrades, scale, lang]);

  const addDayItem = () => {
    if (!formTitle.trim() || !dayForm) return;
    savePlan([
      ...planItems,
      {
        id: `${dayForm === 'test' ? 't' : 'e'}-${Date.now()}`,
        type: dayForm,
        title: formTitle.trim(),
        subject: formSubject || defaultSubject,
        date: selectedDay,
      },
    ]);
    setDayForm(null);
    setFormTitle('');
  };

  const addTest = () => {
    if (!testTitle.trim()) return;
    savePlan([
      ...planItems,
      {
        id: `t-${Date.now()}`,
        type: 'test',
        title: testTitle.trim(),
        subject: testSubject || defaultSubject,
        date: testDate,
      },
    ]);
    setTestModal(false);
    setTestTitle('');
  };

  const addGrade = () => {
    const value = Number.parseFloat(gValue.replace(',', '.'));
    if (Number.isNaN(value)) return;
    if (scale === '1-6' && (value < 1 || value > 6)) return;
    if (scale === '0-15' && (value < 0 || value > 15)) return;
    let weight = GRADE_WEIGHTS[gCategory] ?? 1;
    if (gCategory === 'custom') {
      const cw = Number.parseFloat(gCustomWeight.replace(',', '.'));
      if (!Number.isNaN(cw) && cw > 0) weight = cw;
    } else if (gCustomWeight.trim()) {
      const cw = Number.parseFloat(gCustomWeight.replace(',', '.'));
      if (!Number.isNaN(cw) && cw > 0) weight = cw;
    }
    saveGrades([
      ...grades,
      {
        id: `g-${Date.now()}`,
        subject: gSubject || defaultSubject,
        title: gTitle.trim() || (lang === 'de' ? 'Eintrag' : 'Entry'),
        category: gCategory,
        weight,
        value,
        date: gDate,
      },
    ]);
    setGradeModal(false);
    setGTitle('');
    setGValue('');
    setGCustomWeight('');
  };

  const dayItems = planItems.filter((x) => x.date === selectedDay);
  const selectedLabel = new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${selectedDay}T12:00:00`));

  return (
    <div className="view active">
      <div className="view-wrap">
        <header className="page-header">
          <div>
            <p className="page-kicker">{lang === 'de' ? 'Organisation' : 'Planning'}</p>
            <h1 className="editorial-title">{t(lang, 'navPlan')}</h1>
          </div>
        </header>

        <div className="segmented plan-tabs" style={{ marginBottom: 20 }}>
          {(
            [
              ['calendar', 'tabCalendar'],
              ['tests', 'tabTests'],
              ['grades', 'tabGrades'],
            ] as const
          ).map(([id, key]) => (
            <button key={id} type="button" className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
              {t(lang, key)}
            </button>
          ))}
        </div>

        {tab === 'calendar' && (
          <div className="cal-layout">
            <div className="cal-surface">
              <div className="cal-toolbar">
                <button
                  type="button"
                  className="cal-icon-btn"
                  aria-label={lang === 'de' ? 'Vorheriger Monat' : 'Previous month'}
                  onClick={() => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }))}
                >
                  ‹
                </button>
                <h2 className="cal-month-title">{monthLabel}</h2>
                <button
                  type="button"
                  className="cal-icon-btn"
                  aria-label={lang === 'de' ? 'Nächster Monat' : 'Next month'}
                  onClick={() => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }))}
                >
                  ›
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const d = new Date();
                    setCursor({ y: d.getFullYear(), m: d.getMonth() });
                    setSelectedDay(isoLocal(d));
                  }}
                >
                  {t(lang, 'calToday')}
                </button>
              </div>
              {filterSubject && <p className="page-desc">{t(lang, 'calAllShownHint')}</p>}
              <div className="cal-weekdays">
                {weekdaysShort(lang).map((d) => (
                  <span key={d} className="cal-weekday">
                    {d}
                  </span>
                ))}
              </div>
              <div className="cal-grid">
                {cells.map((cell) => {
                  const items = planItems.filter((x) => x.date === cell.iso);
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      className={`cal-cell${cell.outside ? ' outside' : ''}${cell.iso === today ? ' today' : ''}${
                        selectedDay === cell.iso ? ' selected' : ''
                      }`}
                      onClick={() => {
                        setSelectedDay(cell.iso);
                        setDayForm(null);
                      }}
                    >
                      <span className="cal-day-num">{cell.day}</span>
                      <span className="cal-dots">
                        {items.slice(0, 3).map((item) => (
                          <span key={item.id} className={`cal-dot ${item.type}`} />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cal-day-panel">
              <div className="cal-day-head">
                <h2 className="cal-day-title">{selectedLabel}</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setDayForm('event');
                      setFormSubject(defaultSubject);
                      setFormTitle('');
                    }}
                  >
                    {t(lang, 'typeEvent')}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setDayForm('test');
                      setFormSubject(defaultSubject);
                      setFormTitle('');
                    }}
                  >
                    {t(lang, 'calAdd')}
                  </button>
                </div>
              </div>
              {dayItems.length === 0 ? (
                <div className="pal-calendar-empty">
                  <StudyPal pose="peeking" size={48} variant="svg" decorative />
                  <div>
                    <div className="mono-tag" style={{ color: 'var(--accent)' }}>
                      {STUDY_PAL_META[pal].name} · {getStudyPalLine(pal, lang, 'emptyState')}
                    </div>
                    <p className="page-desc" style={{ margin: '2px 0 0' }}>
                      {t(lang, 'calEmptyDay')}
                    </p>
                  </div>
                </div>
              ) : (
                dayItems.map((x) => (
                  <div key={x.id} className="cal-item-row">
                    <div className="cal-item-main">
                      <div className="cal-item-meta">
                        <span className="mono-tag">{x.type === 'test' ? t(lang, 'typeTest') : t(lang, 'typeEvent')}</span>
                        <span className="mono-tag">{x.subject}</span>
                      </div>
                      <div className="cal-item-title">{x.title}</div>
                    </div>
                    <button
                      type="button"
                      className="del-btn"
                      aria-label={t(lang, 'deleteBtn')}
                      onClick={() => savePlan(planItems.filter((p) => p.id !== x.id))}
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
              {dayForm && (
                <div className="cal-inline-form">
                  <div className="cal-form-grid">
                    <label className="modal-field">
                      {t(lang, 'titleLabel')}
                      <input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
                    </label>
                    <label className="modal-field">
                      {t(lang, 'subjectLabel')}
                      <select
                        value={formSubject || defaultSubject}
                        onChange={(e) => setFormSubject(e.target.value)}
                      >
                        {subjectChoices.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button type="button" className="btn" onClick={() => setDayForm(null)}>
                      {t(lang, 'cancelBtn')}
                    </button>
                    <button type="button" className="btn btn-primary" onClick={addDayItem}>
                      {t(lang, 'calSaveBtn')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'tests' && (
          <>
            <div className="section-bar">
              <h2 className="section-title">{t(lang, 'testsUpcoming')}</h2>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setTestSubject(defaultSubject);
                  setTestDate(today);
                  setTestModal(true);
                }}
              >
                {t(lang, 'addTestBtn')}
              </button>
            </div>
            {upcoming.length === 0 && past.length === 0 ? (
              <div className="empty-state">{t(lang, 'testsEmpty')}</div>
            ) : (
              <>
                {upcoming.map((x) => (
                  <div key={x.id} className="ledger-row">
                    <span>
                      {x.title} · {x.subject}
                    </span>
                    <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className="mono-tag">{x.date}</span>
                      <button type="button" className="del-btn" onClick={() => savePlan(planItems.filter((p) => p.id !== x.id))}>
                        ×
                      </button>
                    </span>
                  </div>
                ))}
                <div className="section-bar" style={{ marginTop: 24 }}>
                  <h2 className="section-title">{t(lang, 'testsPast')}</h2>
                </div>
                {past.map((x) => (
                  <div key={x.id} className="ledger-row">
                    <span>
                      {x.title} · {x.subject}
                    </span>
                    <span className="mono-tag">{x.date}</span>
                  </div>
                ))}
              </>
            )}
          </>
        )}

        {tab === 'grades' && (
          <>
            <div className="section-bar">
              <h2 className="section-title">{t(lang, 'tabGrades')}</h2>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setGSubject(defaultSubject);
                  setGDate(today);
                  setGradeModal(true);
                }}
              >
                {t(lang, 'addGradeBtn')}
              </button>
            </div>
            {visibleGrades.length === 0 ? (
              <div className="empty-state">{t(lang, 'gradesEmpty')}</div>
            ) : (
              <>
                <div className="grades-summary-strip">
                  <div>
                    <div className="grades-stat-label">{t(lang, 'overallAvg')}</div>
                    <div className="grades-stat-val">{stats.avg.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="grades-stat-label">{t(lang, 'totalCredits')}</div>
                    <div className="grades-stat-val">{stats.credits.toFixed(1)}</div>
                  </div>
                  <div>
                    <div className="grades-stat-label">{t(lang, 'predicted')}</div>
                    <div className="grades-stat-val">
                      {scale === '0-15' ? `${Math.round(stats.pred)} pts` : `Note ${stats.pred.toFixed(1)}`}
                    </div>
                  </div>
                </div>
                {subjectsWithGrades.map((row) => (
                  <div key={row.code} className={`grade-subj-row${openSubject === row.code ? ' open' : ''}`}>
                    <button type="button" className="grade-subj-head" onClick={() => setOpenSubject((s) => (s === row.code ? null : row.code))}>
                      <span className="grade-subj-name">{row.code}</span>
                      <span className="grade-avg-cell">{row.stats.avg.toFixed(2)}</span>
                      <span className="grade-pred-cell">
                        <span className="grade-pred-badge">
                          {scale === '0-15' ? `${row.rounded} pts` : `Note ${row.rounded}`} {row.trend}
                        </span>
                        <span className="grade-pred-conf">{row.conf}</span>
                      </span>
                      <span className="grade-cr-cell">{row.stats.credits.toFixed(1)}</span>
                    </button>
                    {openSubject === row.code && (
                      <div className="grade-entries-panel">
                        {row.entries.map((g) => (
                          <div key={g.id} className="grade-entry-item">
                            <span>
                              {g.title} · {g.weight.toFixed(1)} · {g.date}
                            </span>
                            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <span className="mono-tag">{g.value}</span>
                              <button
                                type="button"
                                className="del-btn"
                                aria-label={t(lang, 'deleteBtn')}
                                onClick={() => saveGrades(grades.filter((x) => x.id !== g.id))}
                              >
                                ×
                              </button>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </div>

      {testModal && (
        <PlanModal lang={lang} title={t(lang, 'addTestTitle')} onClose={() => setTestModal(false)} onSave={addTest}>
          <Field label={t(lang, 'titleLabel')} value={testTitle} onChange={setTestTitle} />
          <label className="modal-field">
            {t(lang, 'subjectLabel')}
            <select value={testSubject} onChange={(e) => setTestSubject(e.target.value)}>
              <option value={defaultSubject}>{defaultSubject}</option>
              {subjectOptions
                .filter((s) => s !== defaultSubject)
                .map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
            </select>
          </label>
          <Field label={t(lang, 'dateLabel')} type="date" value={testDate} onChange={setTestDate} />
        </PlanModal>
      )}

      {gradeModal && (
        <PlanModal lang={lang} title={t(lang, 'addGradeTitle')} onClose={() => setGradeModal(false)} onSave={addGrade} saveLabel={t(lang, 'saveGradeBtn')}>
          <p className="page-desc">{t(lang, 'addGradeSub')}</p>
          <label className="modal-field">
            {t(lang, 'subjectLabel')}
            <select value={gSubject} onChange={(e) => setGSubject(e.target.value)}>
              <option value={defaultSubject}>{defaultSubject}</option>
              {subjectOptions
                .filter((s) => s !== defaultSubject)
                .map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
            </select>
          </label>
          <Field label={t(lang, 'titleLabel')} value={gTitle} onChange={setGTitle} />
          <label className="modal-field">
            {t(lang, 'categoryLabel')}
            <select value={gCategory} onChange={(e) => setGCategory(e.target.value as GradeEntry['category'])}>
              <option value="exam">{t(lang, 'gradeCatExam')}</option>
              <option value="oral">{t(lang, 'gradeCatOral')}</option>
              <option value="quiz">{t(lang, 'gradeCatQuiz')}</option>
              <option value="homework">{t(lang, 'gradeCatHomework')}</option>
              <option value="custom">{t(lang, 'gradeCatCustom')}</option>
            </select>
          </label>
          <Field label={t(lang, 'customWeightLabel')} value={gCustomWeight} onChange={setGCustomWeight} />
          <Field
            label={scale === '0-15' ? t(lang, 'gradeValue015') : t(lang, 'gradeValue16')}
            value={gValue}
            onChange={setGValue}
          />
          <Field label={t(lang, 'dateLabel')} type="date" value={gDate} onChange={setGDate} />
        </PlanModal>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="modal-field">
      {label}
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function PlanModal({
  lang,
  title,
  children,
  onClose,
  onSave,
  saveLabel,
}: {
  lang: AppLang;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  onSave: () => void;
  saveLabel?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal open" role="dialog" aria-modal aria-label={title}>
      <div className="modal-backdrop" onClick={onClose} aria-hidden />
      <div className="modal-card">
        <h2>{title}</h2>
        <div className="modal-body">{children}</div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <button type="button" className="btn" onClick={onClose}>
            {t(lang, 'cancelBtn')}
          </button>
          <button type="button" className="btn btn-primary" onClick={onSave}>
            {saveLabel || t(lang, 'saveBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
