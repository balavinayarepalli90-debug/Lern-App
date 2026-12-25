import React, { useEffect, useState } from 'react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import { StudyPal } from '../study-pal/StudyPal';
import { useStudyPal } from '../../context/StudyPalContext';
import { STUDY_PAL_META, getStudyPalLine } from '../../lib/studyPal';

const BLOCKS = [15, 25, 45] as const;

export function ZenoFocusTimer({ lang }: { lang: AppLang }) {
  const { pal } = useStudyPal();
  const [minutes, setMinutes] = useState<(typeof BLOCKS)[number]>(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const pick = (m: (typeof BLOCKS)[number]) => {
    setMinutes(m);
    setRunning(false);
    setLeft(m * 60);
  };

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const finished = left === 0;

  return (
    <div className="view active">
      <div className="view-wrap">
        <header className="page-header">
          <div>
            <p className="page-kicker">{lang === 'de' ? 'Ruheblock' : 'Quiet block'}</p>
            <h1 className="editorial-title">{t(lang, 'navFocus')}</h1>
            <p className="page-desc">
              {lang === 'de'
                ? 'Wähle 15, 25 oder 45 Minuten und arbeite ohne Unterbrechung.'
                : 'Pick 15, 25, or 45 minutes and work without interruption.'}
            </p>
          </div>
        </header>
        <div className="focus-timer-card">
          <p className="focus-timer-readout" aria-live="polite">
            {mm}:{ss}
          </p>
          <div className="segmented">
            {BLOCKS.map((m) => (
              <button key={m} type="button" className={minutes === m ? 'active' : ''} onClick={() => pick(m)}>
                {m} min
              </button>
            ))}
          </div>
          <div className="focus-timer-actions">
            <button type="button" className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
              {running ? (lang === 'de' ? 'Pause' : 'Pause') : lang === 'de' ? 'Starten' : 'Start'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setRunning(false);
                setLeft(minutes * 60);
              }}
            >
              {lang === 'de' ? 'Zurücksetzen' : 'Reset'}
            </button>
          </div>
          <div className="pal-focus-vignette" aria-live="polite">
            <StudyPal pose="reading" size={60} variant="svg" decorative />
            <div style={{ textAlign: 'left' }}>
              <div className="mono-tag" style={{ color: 'var(--accent)' }}>
                {STUDY_PAL_META[pal].name}
              </div>
              <p className="page-desc" style={{ margin: 0 }}>
                {finished
                  ? getStudyPalLine(pal, lang, 'break')
                  : getStudyPalLine(pal, lang, 'reading')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
