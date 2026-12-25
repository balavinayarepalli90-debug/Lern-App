import React, { useCallback, useMemo, useState } from 'react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import {
  foldersStorageKey,
  loadJSON,
  loadString,
  saveJSON,
  saveString,
  uploadsStorageKey,
  zenoKeys,
} from '../../lib/zenoStorage';
import type { ZenoFolder } from './types';
import { STARTER_QUIZ_BANK, quizzesFromNotes, type StarterQuizQ } from '../../lib/starterQuizBank';
import { StudyPal } from '../study-pal/StudyPal';
import { useStudyPal, useStudyPalPose } from '../../context/StudyPalContext';
import { STUDY_PAL_META, getQuizStreakNudge, getStudyPalLine, type StudyPalPose } from '../../lib/studyPal';

interface UserQuizQ {
  id: string;
  subj: string;
  q: Record<AppLang, string>;
  opts: Record<AppLang, string[]>;
  correct: number;
  hint: Record<AppLang, string>;
  explain: Record<AppLang, string>;
  source: 'user' | 'starter';
}

function ensurePlayablePool(isSignedIn: boolean, subject: string): UserQuizQ[] {
  const existing = loadUserQuizzes();
  if (existing.length > 0) return existing;
  const uploads = loadJSON<Array<{ id?: string; title?: string; detail?: string; subject?: string }>>(
    uploadsStorageKey(isSignedIn),
    []
  );
  const fromNotes = quizzesFromNotes(Array.isArray(uploads) ? uploads : []).map((q) => ({
    ...q,
    source: 'starter' as const,
  }));
  const bank: StarterQuizQ[] =
    fromNotes.length > 0
      ? fromNotes
      : STARTER_QUIZ_BANK.filter(
          (q) => subject === 'ALL' || q.subj === subject || q.subj.startsWith(subject.slice(0, 3))
        );
  const seeded = (bank.length > 0 ? bank : STARTER_QUIZ_BANK).map((q) => ({
    ...q,
    source: 'starter' as const,
  })) as UserQuizQ[];
  saveJSON('zeno-user-quizzes-v1', seeded);
  return seeded;
}

function fisherYates<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

type ShuffledQ = {
  subj: string;
  q: string;
  displayOpts: string[];
  displayCorrect: number;
  hint: string;
  explain: string;
};

function shuffleQuestion(q: UserQuizQ, lang: AppLang): ShuffledQ {
  const indexed = q.opts[lang].map((text, i) => ({ text, i }));
  const shuffled = fisherYates(indexed);
  return {
    subj: q.subj,
    q: q.q[lang],
    displayOpts: shuffled.map((x) => x.text),
    displayCorrect: shuffled.findIndex((x) => x.i === q.correct),
    hint: q.hint[lang],
    explain: q.explain[lang],
  };
}

function loadUserQuizzes(): UserQuizQ[] {
  const raw = loadJSON<UserQuizQ[]>('zeno-user-quizzes-v1', []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (q) =>
      q &&
      typeof q.id === 'string' &&
      typeof q.subj === 'string' &&
      q.q &&
      Array.isArray(q.opts?.en) &&
      Array.isArray(q.opts?.de) &&
      typeof q.correct === 'number'
  );
}

function hasStudyMaterial(isSignedIn: boolean): boolean {
  const folders = loadJSON<ZenoFolder[]>(foldersStorageKey(isSignedIn), []);
  const uploads = loadJSON<unknown[]>(uploadsStorageKey(isSignedIn), []);
  const quizzes = loadUserQuizzes();
  return (
    (Array.isArray(folders) && folders.length > 0) ||
    (Array.isArray(uploads) && uploads.length > 0) ||
    quizzes.length > 0
  );
}

export interface ZenoQuizzesProps {
  lang: AppLang;
  globalSubject?: string;
  isSignedIn?: boolean;
}

type Mode = 'practice' | 'prep';

export function ZenoQuizzes({ lang, globalSubject = 'ALL', isSignedIn = false }: ZenoQuizzesProps) {
  const { pal, calmMode } = useStudyPal();
  const [mode, setMode] = useState<Mode>('practice');
  const [index, setIndex] = useState(0);
  const [mastery, setMastery] = useState<Record<string, number>>({});
  const [answered, setAnswered] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showWhy, setShowWhy] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [pose, setPose] = useState<'idle' | 'thinking' | 'nailed' | 'hint'>('thinking');
  const desiredPalPose: StudyPalPose =
    pose === 'nailed' ? 'celebrating' : pose === 'hint' ? 'reading' : 'thinking';
  const { pose: palPose } = useStudyPalPose(desiredPalPose, 'thinking');
  const [userQuizzes, setUserQuizzes] = useState<UserQuizQ[]>(() => loadUserQuizzes());
  const [hasMaterial] = useState(() => hasStudyMaterial(isSignedIn));
  const [target, setTarget] = useState(() =>
    loadString('zeno-prep-target-v1', globalSubject === 'ALL' ? 'ALL' : globalSubject)
  );
  const [checklist, setChecklist] = useState<boolean[]>(() => {
    const raw = loadJSON<boolean[]>(
      `${zenoKeys.checklist}-${loadString('zeno-prep-target-v1', 'ALL')}`,
      [false, false, false, false]
    );
    return Array.isArray(raw) && raw.length === 4 ? raw : [false, false, false, false];
  });

  const folders = useMemo(
    () => loadJSON<ZenoFolder[]>(foldersStorageKey(isSignedIn), []),
    [isSignedIn]
  );

  const pool = useMemo(() => {
    return userQuizzes.filter(
      (q) => globalSubject === 'ALL' || q.subj === globalSubject || q.subj.startsWith(globalSubject.slice(0, 3))
    );
  }, [globalSubject, userQuizzes]);

  const current = useMemo(() => {
    if (pool.length === 0) return null;
    return shuffleQuestion(pool[index % pool.length]!, lang);
  }, [index, lang, pool]);

  const persistChecks = (next: boolean[], subj = target) => {
    setChecklist(next);
    saveJSON(`${zenoKeys.checklist}-${subj}`, next);
  };

  const changeTarget = (code: string) => {
    setTarget(code);
    saveString('zeno-prep-target-v1', code);
    const raw = loadJSON<boolean[]>(`${zenoKeys.checklist}-${code}`, [false, false, false, false]);
    setChecklist(Array.isArray(raw) && raw.length === 4 ? raw : [false, false, false, false]);
  };

  const togglePrep = (i: number) => {
    const next = [...checklist];
    next[i] = !next[i];
    persistChecks(next);
  };

  const startPrepQuiz = (stepIndex: number) => {
    const pool = ensurePlayablePool(isSignedIn, target === 'ALL' ? globalSubject : target);
    setUserQuizzes(pool);
    setSelected(null);
    setShowWhy(false);
    setPose('thinking');
    setIndex(stepIndex % Math.max(pool.length, 1));
    setMode('practice');
  };

  const pick = (optIdx: number) => {
    if (!current) return;
    setSelected(optIdx);
    setShowWhy(false);
    const ok = optIdx === current.displayCorrect;
    setPose(ok ? 'nailed' : 'hint');
    setAnswered((n) => n + 1);
    if (ok) {
      setStreak((s) => s + 1);
      const key = `${current.subj}-${index}`;
      setMastery((m) => ({ ...m, [key]: 1 }));
    } else {
      setStreak(0);
    }
  };

  const retryQuestion = () => {
    setSelected(null);
    setShowWhy(false);
    setPose('thinking');
  };

  const next = useCallback(() => {
    setSelected(null);
    setShowWhy(false);
    setPose('thinking');
    setIndex((i) => i + 1);
  }, []);

  const prepSteps = [
    { title: t(lang, 'prepStep1Title'), meta: t(lang, 'prepStep1Meta') },
    { title: t(lang, 'prepStep2Title'), meta: t(lang, 'prepStep2Meta') },
    { title: t(lang, 'prepStep3Title'), meta: t(lang, 'prepStep3Meta') },
    { title: t(lang, 'prepStep4Title'), meta: t(lang, 'prepStep4Meta') },
  ];
  const readyCount = checklist.filter(Boolean).length;
  const mastered = Object.keys(mastery).length;
  const showEmptyPractice = pool.length === 0;

  const emptyTitle =
    lang === 'de' ? 'Noch keine eigenen Quizfragen' : 'No quizzes from your material yet';
  const emptyBody = hasMaterial
    ? lang === 'de'
      ? 'Du hast Ordner oder Notizen, aber noch kein Quiz daraus. Lege Fragen an, die klar aus deinem Stoff kommen.'
      : 'You have folders or notes, but no quiz built from them yet. Add questions that clearly come from your own material.'
    : lang === 'de'
      ? 'Lege zuerst Notizen oder Ordner an, oder erstelle ein Quiz aus deinem eigenen Stoff. Fertige Demo-Fragen werden hier nicht als deine angezeigt.'
      : 'Add notes or folders first, or create a quiz from your own material. Built-in demo questions are not shown as yours.';

  return (
    <div className="view active">
      <div className="view-wrap">
        <header className="page-header">
          <div>
            <p className="page-kicker">{lang === 'de' ? 'Aktives Erinnern' : 'Active recall'}</p>
            <h1 className="editorial-title">{t(lang, 'navQuiz')}</h1>
          </div>
          <div className="segmented">
            <button type="button" className={mode === 'practice' ? 'active' : ''} onClick={() => setMode('practice')}>
              {t(lang, 'quizModePractice')}
            </button>
            <button type="button" className={mode === 'prep' ? 'active' : ''} onClick={() => setMode('prep')}>
              {t(lang, 'quizModePrep')}
            </button>
          </div>
        </header>

        {mode === 'practice' ? (
          showEmptyPractice ? (
            <div className="quiz-empty-card" data-testid="quiz-empty-state">
              <div className="react-frame quiz-pose-frame" aria-hidden="true">
                <StudyPal pose="peeking" size={78} variant="svg" eyeTracking decorative />
              </div>
              <p className="mono-tag" style={{ color: 'var(--accent)', marginTop: 8 }}>
                {STUDY_PAL_META[pal].name} · {getStudyPalLine(pal, lang, 'emptyState')}
              </p>
              <h2 className="editorial-title" style={{ fontSize: '1.25rem', marginTop: 8 }}>
                {emptyTitle}
              </h2>
              <p className="page-desc">{emptyBody}</p>
              <p className="mono-tag" style={{ marginTop: 10 }}>
                {lang === 'de'
                  ? 'Tipp: Nutze den Test-Lernplan rechts als ruhige Checkliste, bis Fragen bereit sind.'
                  : 'Tip: Use the Test Prep Plan as a quiet checklist until your questions are ready.'}
              </p>
              <button type="button" className="btn" style={{ marginTop: 14, minHeight: 44 }} onClick={() => setMode('prep')}>
                {t(lang, 'quizModePrep')}
              </button>
            </div>
          ) : (
            <div className="quiz-practice-layout">
              <div className="quiz-practice-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <p className="mono-tag">{current!.subj}</p>
                  <p className="mono-tag">
                    {(index % pool.length) + 1} / {pool.length}
                  </p>
                </div>
                <h2 className="quiz-prompt">{current!.q}</h2>
                <div className="quiz-options">
                  {current!.displayOpts.map((opt, i) => {
                    let cls = 'quiz-opt';
                    if (selected !== null) {
                      if (i === current!.displayCorrect) cls += ' correct';
                      else if (i === selected) cls += ' wrong';
                    }
                    return (
                      <button
                        key={`${opt}-${i}`}
                        type="button"
                        className={cls}
                        onClick={() => selected === null && pick(i)}
                        disabled={selected !== null}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {selected !== null && (
                  <div className="quiz-feedback">
                    <p>
                      {selected === current!.displayCorrect
                        ? current!.explain
                        : showWhy
                          ? current!.explain
                          : current!.hint}
                    </p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      {selected !== current!.displayCorrect && (
                        <>
                          <button type="button" className="btn" onClick={retryQuestion}>
                            {lang === 'de' ? 'Nochmal versuchen' : 'Try again'}
                          </button>
                          {!showWhy && (
                            <button type="button" className="btn" onClick={() => setShowWhy(true)}>
                              {lang === 'de' ? 'Warum sehen' : 'See why'}
                            </button>
                          )}
                        </>
                      )}
                      <button type="button" className="btn btn-primary" onClick={next}>
                        {lang === 'de' ? 'Weiter' : 'Next'}
                      </button>
                    </div>
                  </div>
                )}
                <p className="page-desc" style={{ marginTop: 12 }}>
                  {lang === 'de' ? 'Richtig' : 'Correct'}: {mastered} / {answered}
                </p>
              </div>
              {!calmMode && (
                <aside className="react-panel quiz-react-panel">
                  <div className="react-frame quiz-pose-frame">
                    <StudyPal
                      pose={palPose}
                      size={76}
                      variant="svg"
                      eyeTracking={palPose === 'thinking'}
                      decorative
                    />
                  </div>
                  <div>
                    <div className="mono-tag" style={{ color: 'var(--accent)', marginBottom: 4 }}>
                      {STUDY_PAL_META[pal].name} ·{' '}
                      {pose === 'nailed'
                        ? lang === 'de'
                          ? 'GELÖST'
                          : 'SOLVED'
                        : pose === 'hint'
                          ? lang === 'de'
                            ? 'TIPP'
                            : 'HINT'
                          : lang === 'de'
                            ? 'RUHIG'
                            : 'CALM'}
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--muted)', margin: 0 }}>
                      {pose === 'nailed'
                        ? getQuizStreakNudge(pal, lang, streak)
                        : pose === 'hint'
                          ? getStudyPalLine(pal, lang, 'mistake')
                          : getStudyPalLine(pal, lang, 'encouragement')}
                    </p>
                  </div>
                </aside>
              )}
            </div>
          )
        ) : (
          <div className="prep-plan">
            <p className="page-kicker">{t(lang, 'prepKicker')}</p>
            <h2 className="editorial-title">{t(lang, 'prepTitle')}</h2>
            <p className="page-desc">{t(lang, 'prepDesc')}</p>
            <label className="modal-field">
              {lang === 'de' ? 'Ziel' : 'Target'}
              <select value={target} onChange={(e) => changeTarget(e.target.value)}>
                <option value="ALL">{lang === 'de' ? 'Nächster Test (Vorschau)' : 'Next upcoming test (preview)'}</option>
                {folders.map((f) => (
                  <option key={f.code} value={f.code}>
                    {f.code} · {f.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="mono-tag">
              {t(lang, 'prepNextPreview')} · {target === 'ALL' ? (lang === 'de' ? 'Alle' : 'All') : target}
            </p>
            <div className="prep-progress" aria-hidden>
              <span style={{ width: `${(readyCount / 4) * 100}%` }} />
            </div>
            <p className="mono-tag">{t(lang, 'prepStepsReady', { n: readyCount })}</p>
            <ol className="prep-steps">
              {prepSteps.map((s, i) => (
                <li key={s.title} className="prep-step">
                  <label>
                    <input type="checkbox" checked={checklist[i]} onChange={() => togglePrep(i)} />
                    <span>
                      <strong>{s.title}</strong>
                      <span className="prep-step-meta">{s.meta}</span>
                    </span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => startPrepQuiz(i)}
                  >
                    {t(lang, 'prepStartBtn')}
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className="btn" onClick={() => persistChecks([false, false, false, false])}>
              {t(lang, 'prepResetBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
