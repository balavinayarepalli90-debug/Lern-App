import React, { useCallback, useMemo, useState } from 'react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import { loadJSON, loadString, saveJSON, saveString, zenoKeys } from '../../lib/zenoStorage';

interface QuizQ {
  subj: string;
  q: Record<AppLang, string>;
  opts: Record<AppLang, string[]>;
  correct: number;
  hint: Record<AppLang, string>;
  explain: Record<AppLang, string>;
}

const DEMO_QUIZ: QuizQ[] = [
  {
    subj: 'PHYS',
    q: {
      en: 'If voltage stays constant and resistance doubles, what happens to the electric current?',
      de: 'Die Spannung bleibt gleich und der Widerstand verdoppelt sich. Was passiert mit dem Strom?',
    },
    opts: {
      en: ['Current doubles', 'Current is cut in half', 'Current stays the same'],
      de: ['Der Strom verdoppelt sich', 'Der Strom halbiert sich', 'Der Strom bleibt gleich'],
    },
    correct: 1,
    hint: { en: 'Check I = V / R.', de: 'Prüfe I = U / R.' },
    explain: {
      en: 'Doubling R halves I when V stays unchanged.',
      de: 'Verdoppelt sich R, halbiert sich I, wenn U gleich bleibt.',
    },
  },
  {
    subj: 'BIO',
    q: {
      en: 'Which gas is released during photosynthesis?',
      de: 'Welches Gas wird bei der Fotosynthese freigesetzt?',
    },
    opts: {
      en: ['Carbon dioxide', 'Oxygen', 'Nitrogen'],
      de: ['Kohlenstoffdioxid', 'Sauerstoff', 'Stickstoff'],
    },
    correct: 1,
    hint: {
      en: 'Plants absorb CO₂ and release the gas we breathe.',
      de: 'Pflanzen nehmen CO₂ auf und geben das Gas ab, das wir atmen.',
    },
    explain: {
      en: 'Chloroplasts release oxygen while building glucose.',
      de: 'Chloroplasten setzen Sauerstoff frei, während sie Glucose bilden.',
    },
  },
  {
    subj: 'FRZ',
    q: {
      en: "Which helper verb does 'aller' take in the passé composé?",
      de: "Welches Hilfsverb nimmt 'aller' im passé composé?",
    },
    opts: {
      en: ['avoir', 'être', 'faire'],
      de: ['avoir', 'être', 'faire'],
    },
    correct: 1,
    hint: {
      en: 'Motion verbs use the special auxiliary.',
      de: 'Bewegungsverben nutzen das besondere Hilfsverb.',
    },
    explain: {
      en: 'It uses être: je suis allé(e).',
      de: 'Es nimmt être: je suis allé(e).',
    },
  },
  {
    subj: 'MATH',
    q: {
      en: 'What is the slope of y = 3x + 2?',
      de: 'Wie groß ist die Steigung von y = 3x + 2?',
    },
    opts: {
      en: ['2', '3', '5'],
      de: ['2', '3', '5'],
    },
    correct: 1,
    hint: { en: 'Look at the coefficient of x.', de: 'Schau auf den Faktor vor x.' },
    explain: { en: 'The slope is the number in front of x.', de: 'Die Steigung ist der Faktor vor x.' },
  },
];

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

function shuffleQuestion(q: QuizQ, lang: AppLang): ShuffledQ {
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

export interface ZenoQuizzesProps {
  lang: AppLang;
  globalSubject?: string;
}

type Mode = 'practice' | 'prep';

export function ZenoQuizzes({ lang, globalSubject = 'ALL' }: ZenoQuizzesProps) {
  const [mode, setMode] = useState<Mode>('practice');
  const [index, setIndex] = useState(0);
  const [mastery, setMastery] = useState<Record<string, number>>({});
  const [answered, setAnswered] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [pose, setPose] = useState<'idle' | 'nailed' | 'hint'>('idle');
  const [target, setTarget] = useState(() => loadString('zeno-prep-target-v1', globalSubject === 'ALL' ? 'PHYS' : globalSubject));
  const [checklist, setChecklist] = useState<boolean[]>(() => {
    const raw = loadJSON<boolean[]>(`${zenoKeys.checklist}-${loadString('zeno-prep-target-v1', 'PHYS')}`, [false, false, false, false]);
    return Array.isArray(raw) && raw.length === 4 ? raw : [false, false, false, false];
  });

  const pool = useMemo(() => {
    const filtered = DEMO_QUIZ.filter((q) => globalSubject === 'ALL' || q.subj === globalSubject || q.subj.startsWith(globalSubject.slice(0, 3)));
    return filtered.length > 0 ? filtered : DEMO_QUIZ;
  }, [globalSubject]);

  const current = useMemo(() => shuffleQuestion(pool[index % pool.length]!, lang), [index, lang, pool]);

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

  const pick = (optIdx: number) => {
    setSelected(optIdx);
    const ok = optIdx === current.displayCorrect;
    setPose(ok ? 'nailed' : 'hint');
    setAnswered((n) => n + 1);
    if (ok) {
      const key = `${current.subj}-${index}`;
      setMastery((m) => ({ ...m, [key]: 1 }));
    }
  };

  const next = useCallback(() => {
    setSelected(null);
    setPose('idle');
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
          <div className="quiz-practice-card">
            <div className="quiz-pose">
              <img
                src={
                  pose === 'nailed'
                    ? '/assets/zeno/zeno-pose-nailed.webp'
                    : pose === 'hint'
                      ? '/assets/zeno/zeno-pose-hint.webp'
                      : '/assets/zeno/zeno-pose-idle.webp'
                }
                alt=""
              />
            </div>
            <p className="mono-tag">{current.subj}</p>
            <h2 className="editorial-title" style={{ fontSize: '1.25rem' }}>
              {current.q}
            </h2>
            <div className="quiz-options">
              {current.displayOpts.map((opt, i) => {
                let cls = 'quiz-opt';
                if (selected !== null) {
                  if (i === current.displayCorrect) cls += ' correct';
                  else if (i === selected) cls += ' wrong';
                }
                return (
                  <button key={`${opt}-${i}`} type="button" className={cls} onClick={() => selected === null && pick(i)} disabled={selected !== null}>
                    {opt}
                  </button>
                );
              })}
            </div>
            {selected !== null && (
              <div className="quiz-feedback">
                <p>{selected === current.displayCorrect ? current.explain : current.hint}</p>
                <button type="button" className="btn btn-primary" onClick={next}>
                  {lang === 'de' ? 'Weiter' : 'Next'}
                </button>
              </div>
            )}
            <p className="page-desc" style={{ marginTop: 12 }}>
              {lang === 'de' ? 'Richtig' : 'Correct'}: {mastered} / {answered}
            </p>
          </div>
        ) : (
          <div className="prep-plan">
            <p className="page-kicker">{t(lang, 'prepKicker')}</p>
            <h2 className="editorial-title">{t(lang, 'prepTitle')}</h2>
            <p className="page-desc">{t(lang, 'prepDesc')}</p>
            <label className="modal-field">
              {lang === 'de' ? 'Ziel' : 'Target'}
              <select value={target} onChange={(e) => changeTarget(e.target.value)}>
                {['PHYS', 'BIO', 'MATH', 'FRZ', 'DEU'].map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
            <p className="mono-tag">{t(lang, 'prepNextPreview')} · {target}</p>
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
                    className="btn"
                    onClick={() => {
                      setMode('practice');
                      setIndex(i);
                    }}
                  >
                    {t(lang, 'prepStartBtn')}
                  </button>
                </li>
              ))}
            </ol>
            <button
              type="button"
              className="btn"
              onClick={() => persistChecks([false, false, false, false])}
            >
              {t(lang, 'prepResetBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
