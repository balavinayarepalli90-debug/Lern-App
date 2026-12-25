import React, { useEffect, useRef, useState } from 'react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t, widgetLabel } from '../../lib/i18n/appDict';
import { FEATURES, featureAutoLabel, type FeatureOverrides, type ZenoFeatureId } from '../../lib/zenoFeatures';
import {
  foldersStorageKey,
  gradesStorageKey,
  loadJSON,
  loadInt,
  loadString,
  planStorageKey,
  saveJSON,
  saveString,
  uploadsStorageKey,
  zenoKeys,
} from '../../lib/zenoStorage';
import type { ZenoThemePreference } from '../../lib/zenoTheme';
import type { SidebarMode } from './ZenoSidebar';
import { DEFAULT_WIDGETS, type WidgetsState } from './ZenoHomeTutor';
import { sanitizeFoldersFromStorage } from './zenoAppShellUtils';
import type { ZenoFolder } from './types';
import type { GradeEntry } from './ZenoStudyPlan';
import { convertZenoGradeEntries, type ZenoGradingScale } from '../../utils/gradingEngine';
import { StudyPalPicker } from '../study-pal/StudyPal';

function sanitizeGrades(raw: unknown): GradeEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (g) => g && typeof g.id === 'string' && typeof g.value === 'number' && !Number.isNaN(g.value)
  ) as GradeEntry[];
}

function switchGradingScale(isSignedIn: boolean, from: ZenoGradingScale, to: ZenoGradingScale) {
  if (from === to) return;
  const key = gradesStorageKey(isSignedIn);
  const existing = sanitizeGrades(loadJSON(key, []));
  const converted = convertZenoGradeEntries(existing, from, to);
  saveJSON(key, converted);
  window.dispatchEvent(new Event('zeno-grades-changed'));
}

const SECTIONS = [
  { id: 'personalization', en: 'Personalization', de: 'Personalisierung' },
  { id: 'grade', en: 'Grade & School', de: 'Klasse & Schule' },
  { id: 'features', en: 'Features', de: 'Funktionen' },
  { id: 'widgets', en: 'Home Widgets', de: 'Startseiten-Widgets' },
  { id: 'tutor', en: 'Tutor & AI', de: 'Tutor & KI' },
  { id: 'appearance', en: 'Appearance', de: 'Darstellung' },
  { id: 'plans', en: 'Plans', de: 'Pläne' },
  { id: 'privacy', en: 'Privacy & Data', de: 'Datenschutz & Daten' },
] as const;

const TRACKS = [
  { id: 'gymnasium', en: 'Gymnasium', de: 'Gymnasium' },
  { id: 'realschule', en: 'Realschule', de: 'Realschule' },
  { id: 'gesamtschule', en: 'Comprehensive', de: 'Gesamtschule' },
] as const;

const ACCENTS = [
  { id: 'coral', hex: '#F06449', en: 'Sunlit Coral', de: 'Sonnenkoralle' },
  { id: 'amber', hex: '#C9842A', en: 'Warm Amber', de: 'Warmes Amber' },
  { id: 'sage', hex: '#2D6F51', en: 'Quiet Sage', de: 'Ruhiges Salbei' },
] as const;

export interface TutorPrefs {
  replyMode: 'Auto' | 'Step-by-Step' | 'Quick';
  notes: boolean;
  encyclopedia: boolean;
  web: boolean;
  citation: 'short' | 'page';
  depth: 'brief' | 'normal' | 'deep';
}

const DEFAULT_TUTOR: TutorPrefs = {
  replyMode: 'Auto',
  notes: true,
  encyclopedia: true,
  web: false,
  citation: 'page',
  depth: 'normal',
};

export interface ZenoSettingsProps {
  lang: AppLang;
  grade: number;
  onGradeChange: (g: number) => void;
  featureOverrides: FeatureOverrides;
  onFeatureOverridesChange: (o: FeatureOverrides) => void;
  widgets: WidgetsState;
  onWidgetsChange: (w: WidgetsState) => void;
  themePref: ZenoThemePreference;
  onThemePrefChange: (theme: ZenoThemePreference) => void;
  sidebarMode: SidebarMode;
  onSidebarModeChange: (m: SidebarMode) => void;
  onLangChange: (lang: AppLang) => void;
  isSignedIn: boolean;
  onClearChats?: () => void;
}

export function ZenoSettings({
  lang,
  grade,
  onGradeChange,
  featureOverrides,
  onFeatureOverridesChange,
  widgets,
  onWidgetsChange,
  themePref,
  onThemePrefChange,
  sidebarMode,
  onSidebarModeChange,
  onLangChange,
  isSignedIn,
  onClearChats,
}: ZenoSettingsProps) {
  const [active, setActive] = useState('personalization');
  const lock = useRef(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const [track, setTrack] = useState(() => loadString('zeno-school-track-v1', 'gymnasium'));
  const [scale, setScale] = useState<'1-6' | '0-15'>(() => (loadString(zenoKeys.gradingScale, '1-6') === '0-15' ? '0-15' : '1-6'));
  const [folders, setFolders] = useState<ZenoFolder[]>(() => sanitizeFoldersFromStorage(loadJSON(foldersStorageKey(isSignedIn), [])));
  const [tutor, setTutor] = useState<TutorPrefs>(() => ({ ...DEFAULT_TUTOR, ...loadJSON<Partial<TutorPrefs>>('zeno-tutor-prefs-v1', {}) }));
  const [accent, setAccent] = useState(() => loadString('zeno-accent-v1', 'coral'));
  const [fontSize, setFontSize] = useState(() => loadString('zeno-font-size-v1', 'md'));
  const [contrast, setContrast] = useState(() => loadString('zeno-contrast-v1', 'normal'));
  const [dyslexic, setDyslexic] = useState(() => loadString('zeno-dyslexic-v1', 'false') === 'true');
  const [motion, setMotion] = useState(() => loadString('zeno-motion-v1', 'full'));
  const [pattern, setPattern] = useState(() => loadString('zeno-wb-pattern-v1', 'dots'));
  const [manualFor, setManualFor] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFolders(sanitizeFoldersFromStorage(loadJSON(foldersStorageKey(isSignedIn), [])));
  }, [isSignedIn]);

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (lock.current) return;
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) setActive(visible[0].target.id);
      },
      { root, threshold: [0.2, 0.45, 0.7], rootMargin: '-12% 0px -55% 0px' }
    );
    root.querySelectorAll('[data-settings-section]').forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    applyA11y(fontSize, contrast, dyslexic, motion, accent);
  }, [fontSize, contrast, dyslexic, motion, accent]);

  const scrollTo = (id: string) => {
    lock.current = true;
    setActive(id);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || motion === 'reduced';
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(() => {
      lock.current = false;
    }, 500);
  };

  const persistTutor = (next: TutorPrefs) => {
    setTutor(next);
    saveJSON('zeno-tutor-prefs-v1', next);
  };

  const featureName = (id: ZenoFeatureId) => {
    const map: Record<ZenoFeatureId, Record<AppLang, string>> = {
      router: { en: 'Auto Router', de: 'Automatische Fach-Erkennung' },
      whiteboard: { en: 'Whiteboard', de: 'Whiteboard' },
      quiz: { en: 'Quizzes', de: 'Quiz & Karten' },
      plan: { en: 'Study Plan', de: 'Lernplan' },
      spickzettel: { en: 'A4 Spickzettel Studio', de: 'A4-Spickzettel-Studio' },
      probelek: { en: 'Probe-LEK', de: 'Probe-LEK' },
      teacherdna: { en: 'Teacher DNA', de: 'Lehrer-DNA' },
      encyclopedia: { en: 'Encyclopedia RAG', de: 'Lexikon mit Seitenzitaten' },
      socratic: { en: 'Socratic Mode', de: 'Sokratischer Modus' },
      focus: { en: 'Focus Timer', de: 'Fokus-Timer' },
    };
    return map[id][lang];
  };

  const enabledCount = FEATURES.filter((f) => {
    if (Object.prototype.hasOwnProperty.call(featureOverrides, f.id)) return featureOverrides[f.id];
    return grade >= f.minGrade;
  }).length;

  return (
    <div className="view active settings-view">
      <div className="settings-layout zeno-settings-layout">
        <nav className="settings-nav" aria-label={lang === 'de' ? 'Einstellungen' : 'Settings'}>
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" className={`settings-tab${active === s.id ? ' active' : ''}`} onClick={() => scrollTo(s.id)}>
              {lang === 'de' ? s.de : s.en}
            </button>
          ))}
        </nav>

        <div className="settings-scroll" ref={mainRef} id="settings-scroll">
          <header className="page-header">
            <h1 className="editorial-title">{t(lang, 'navSettings')}</h1>
          </header>

          <section id="personalization" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{lang === 'de' ? 'Lernbegleiter' : 'Study Pal'}</h2>
            <p className="page-desc">
              {lang === 'de'
                ? 'Wähle Milo oder Sora als ruhigen Lernbegleiter. Beide können genau dasselbe und wechseln sofort auf allen Seiten.'
                : 'Choose Milo or Sora as your calm study companion. Both share identical abilities and update immediately across every screen.'}
            </p>
            <StudyPalPicker lang={lang} />
          </section>

          <section id="grade" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{t(lang, 'secGradeTitle')}</h2>
            <div className="grade-grid">
              {Array.from({ length: 13 }, (_, i) => i + 1).map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`grade-chip-btn${grade === g ? ' active' : ''}`}
                  onClick={() => {
                    onGradeChange(g);
                    saveString(zenoKeys.grade, String(g));
                  }}
                >
                  {g}
                </button>
              ))}
            </div>
            <p className="page-kicker" style={{ marginTop: 16 }}>
              {lang === 'de' ? 'Schulform' : 'Track'}
            </p>
            <div className="segmented settings-track-segmented" role="group" aria-label={lang === 'de' ? 'Schulform' : 'Track'}>
              {TRACKS.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  className={track === tr.id ? 'active' : ''}
                  onClick={() => {
                    setTrack(tr.id);
                    saveString('zeno-school-track-v1', tr.id);
                  }}
                >
                  {lang === 'de' ? tr.de : tr.en}
                </button>
              ))}
            </div>
            <p className="page-kicker" style={{ marginTop: 16 }}>
              {lang === 'de' ? 'Notenskala' : 'Grading scale'}
            </p>
            <div className="segmented">
              <button
                type="button"
                className={scale === '1-6' ? 'active' : ''}
                onClick={() => {
                  const prev = scale;
                  setScale('1-6');
                  saveString(zenoKeys.gradingScale, '1-6');
                  switchGradingScale(isSignedIn, prev, '1-6');
                  window.dispatchEvent(new Event('zeno-scale-changed'));
                }}
              >
                1–6
              </button>
              <button
                type="button"
                className={scale === '0-15' ? 'active' : ''}
                onClick={() => {
                  const prev = scale;
                  setScale('0-15');
                  saveString(zenoKeys.gradingScale, '0-15');
                  switchGradingScale(isSignedIn, prev, '0-15');
                  window.dispatchEvent(new Event('zeno-scale-changed'));
                }}
              >
                0–15
              </button>
            </div>
            <p className="page-kicker" style={{ marginTop: 16 }}>
              {lang === 'de' ? 'Aktive Fächer' : 'Active subjects'}
            </p>
            {folders.length === 0 ? (
              <p className="page-desc">{t(lang, 'noFoldersMsg')}</p>
            ) : (
              <div className="subjects-toggle-grid">
                {folders.map((f) => (
                  <span key={f.code} className="subj-chip-toggle" aria-pressed="true">
                    {f.code}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section id="features" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{lang === 'de' ? 'Funktionen' : 'Features'}</h2>
            <p className="page-desc">
              {enabledCount} / {FEATURES.length} {lang === 'de' ? 'aktiv' : 'active'}
            </p>
            {FEATURES.map((f) => {
              const autoOn = grade >= f.minGrade;
              const manual = Object.prototype.hasOwnProperty.call(featureOverrides, f.id) || manualFor[f.id];
              const on = Object.prototype.hasOwnProperty.call(featureOverrides, f.id) ? Boolean(featureOverrides[f.id]) : autoOn;
              const autoShort =
                f.minGrade === 1
                  ? lang === 'de'
                    ? 'Auto'
                    : 'Auto'
                  : lang === 'de'
                    ? `Auto ${f.minGrade}+`
                    : `Auto ${f.minGrade}+`;
              return (
                <div key={f.id} className="feature-row settings-feature-row">
                  <div className="feature-info">
                    <div className="feature-title-line">
                      <span className="feature-name">{featureName(f.id)}</span>
                    </div>
                    <p className="feature-desc">{featureAutoLabel(f.id, lang)}</p>
                  </div>
                  <div className="segmented feature-segmented" role="group" aria-label={featureName(f.id)}>
                    <button
                      type="button"
                      className={!manual ? 'active' : ''}
                      onClick={() => {
                        const next = { ...featureOverrides };
                        delete next[f.id];
                        setManualFor((m) => ({ ...m, [f.id]: false }));
                        onFeatureOverridesChange(next);
                      }}
                    >
                      {autoShort}
                    </button>
                    <button
                      type="button"
                      className={manual && on ? 'active' : ''}
                      onClick={() => {
                        setManualFor((m) => ({ ...m, [f.id]: true }));
                        onFeatureOverridesChange({ ...featureOverrides, [f.id]: true });
                      }}
                    >
                      {lang === 'de' ? 'An' : 'On'}
                    </button>
                    <button
                      type="button"
                      className={manual && !on ? 'active' : ''}
                      onClick={() => {
                        setManualFor((m) => ({ ...m, [f.id]: true }));
                        onFeatureOverridesChange({ ...featureOverrides, [f.id]: false });
                      }}
                    >
                      {lang === 'de' ? 'Aus' : 'Off'}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>

          <section id="widgets" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{lang === 'de' ? 'Startseiten-Widgets' : 'Home Widgets'}</h2>
            {widgets.order.map((id, idx) => (
              <div key={id} className="ledger-row">
                <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={!!widgets.enabled[id]}
                    onChange={() => onWidgetsChange({ ...widgets, enabled: { ...widgets.enabled, [id]: !widgets.enabled[id] } })}
                  />
                  <span>{widgetLabel(lang, id)}</span>
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={idx === 0}
                    onClick={() => {
                      const order = [...widgets.order];
                      [order[idx - 1], order[idx]] = [order[idx]!, order[idx - 1]!];
                      onWidgetsChange({ ...widgets, order });
                    }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={idx === widgets.order.length - 1}
                    onClick={() => {
                      const order = [...widgets.order];
                      [order[idx + 1], order[idx]] = [order[idx]!, order[idx + 1]!];
                      onWidgetsChange({ ...widgets, order });
                    }}
                  >
                    ↓
                  </button>
                </div>
              </div>
            ))}
            <label className="modal-field">
              {lang === 'de' ? 'Nächster Test' : 'Next test'}
              <input
                value={widgets.values.examTitle}
                onChange={(e) => onWidgetsChange({ ...widgets, values: { ...widgets.values, examTitle: e.target.value.slice(0, 48) } })}
              />
            </label>
            <label className="modal-field">
              {lang === 'de' ? 'Kurze Notiz' : 'Quick note'}
              <input
                value={widgets.values.noteText}
                onChange={(e) => onWidgetsChange({ ...widgets, values: { ...widgets.values, noteText: e.target.value.slice(0, 80) } })}
              />
            </label>
            <button type="button" className="btn" onClick={() => onWidgetsChange(JSON.parse(JSON.stringify(DEFAULT_WIDGETS)) as WidgetsState)}>
              {t(lang, 'resetWidgetsBtn')}
            </button>
          </section>

          <section id="tutor" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{lang === 'de' ? 'Tutor & KI' : 'Tutor & AI'}</h2>
            <div className="segmented">
              {(['Auto', 'Step-by-Step', 'Quick'] as const).map((m) => (
                <button key={m} type="button" className={tutor.replyMode === m ? 'active' : ''} onClick={() => persistTutor({ ...tutor, replyMode: m })}>
                  {m === 'Auto' ? 'Auto' : m === 'Quick' ? t(lang, 'modeQuick') : t(lang, 'modeStep')}
                </button>
              ))}
            </div>
            <label className="ledger-row">
              <span>{lang === 'de' ? 'Eigene Notizen' : 'Your notes'}</span>
              <input type="checkbox" checked={tutor.notes} onChange={() => persistTutor({ ...tutor, notes: !tutor.notes })} />
            </label>
            <label className="ledger-row">
              <span>{lang === 'de' ? 'Lexikon' : 'Encyclopedia'}</span>
              <input type="checkbox" checked={tutor.encyclopedia} onChange={() => persistTutor({ ...tutor, encyclopedia: !tutor.encyclopedia })} />
            </label>
            <label className="ledger-row">
              <span>{t(lang, 'tutorWeb')}</span>
              <input type="checkbox" checked={tutor.web} onChange={() => persistTutor({ ...tutor, web: !tutor.web })} />
            </label>
            <p className="page-kicker">{lang === 'de' ? 'Zitierweise' : 'Citation format'}</p>
            <div className="segmented">
              <button type="button" className={tutor.citation === 'short' ? 'active' : ''} onClick={() => persistTutor({ ...tutor, citation: 'short' })}>
                {lang === 'de' ? 'Kurz' : 'Short'}
              </button>
              <button type="button" className={tutor.citation === 'page' ? 'active' : ''} onClick={() => persistTutor({ ...tutor, citation: 'page' })}>
                {lang === 'de' ? 'Seite' : 'Page'}
              </button>
            </div>
            <p className="page-kicker" style={{ marginTop: 12 }}>
              {lang === 'de' ? 'Tiefe' : 'Depth'}
            </p>
            <div className="segmented">
              {(['brief', 'normal', 'deep'] as const).map((d) => (
                <button key={d} type="button" className={tutor.depth === d ? 'active' : ''} onClick={() => persistTutor({ ...tutor, depth: d })}>
                  {d === 'brief' ? (lang === 'de' ? 'Kurz' : 'Brief') : d === 'deep' ? (lang === 'de' ? 'Tief' : 'Deep') : lang === 'de' ? 'Normal' : 'Normal'}
                </button>
              ))}
            </div>
            <p className="page-kicker" style={{ marginTop: 12 }}>
              {lang === 'de' ? 'Sprache' : 'Language'}
            </p>
            <div className="segmented">
              <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => onLangChange('en')}>
                EN
              </button>
              <button type="button" className={lang === 'de' ? 'active' : ''} onClick={() => onLangChange('de')}>
                DE
              </button>
            </div>
          </section>

          <section id="appearance" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{t(lang, 'secAppearTitle')}</h2>
            <div className="segmented">
              {(['system', 'light', 'dark'] as const).map((th) => (
                <button key={th} type="button" className={themePref === th ? 'active' : ''} onClick={() => onThemePrefChange(th)}>
                  {th === 'system' ? t(lang, 'themeSystem') : th === 'light' ? t(lang, 'themeLight') : t(lang, 'themeDark')}
                </button>
              ))}
            </div>
            <div className="accent-row" style={{ marginTop: 12 }}>
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`accent-swatch-btn${accent === a.id ? ' active' : ''}`}
                  onClick={() => {
                    setAccent(a.id);
                    saveString('zeno-accent-v1', a.id);
                  }}
                >
                  <span className="accent-dot" style={{ background: a.hex }} />
                  {lang === 'de' ? a.de : a.en}
                </button>
              ))}
            </div>
            <p className="page-kicker" style={{ marginTop: 16 }}>
              {t(lang, 'sbLabel')}
            </p>
            <p className="page-desc">{t(lang, 'sbDesc')}</p>
            <div className="segmented">
              {(['pinned', 'icons', 'autohide'] as SidebarMode[]).map((m) => (
                <button key={m} type="button" className={sidebarMode === m ? 'active' : ''} onClick={() => onSidebarModeChange(m)}>
                  {m === 'pinned' ? t(lang, 'sbPinned') : m === 'icons' ? t(lang, 'sbIcons') : t(lang, 'sbAutohide')}
                </button>
              ))}
            </div>
            <p className="page-kicker" style={{ marginTop: 16 }}>
              {lang === 'de' ? 'Textgröße' : 'Text size'}
            </p>
            <div className="segmented">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={fontSize === sz ? 'active' : ''}
                  onClick={() => {
                    setFontSize(sz);
                    saveString('zeno-font-size-v1', sz);
                  }}
                >
                  {sz === 'sm' ? (lang === 'de' ? 'Klein' : 'Small') : sz === 'lg' ? (lang === 'de' ? 'Groß' : 'Large') : lang === 'de' ? 'Mittel' : 'Medium'}
                </button>
              ))}
            </div>
            <label className="ledger-row">
              <span>{lang === 'de' ? 'Hoher Kontrast' : 'High contrast'}</span>
              <input
                type="checkbox"
                checked={contrast === 'high'}
                onChange={() => {
                  const next = contrast === 'high' ? 'normal' : 'high';
                  setContrast(next);
                  saveString('zeno-contrast-v1', next);
                }}
              />
            </label>
            <label className="ledger-row">
              <span>{lang === 'de' ? 'Mehr Buchstabenabstand' : 'Dyslexic spacing'}</span>
              <input
                type="checkbox"
                checked={dyslexic}
                onChange={() => {
                  const next = !dyslexic;
                  setDyslexic(next);
                  saveString('zeno-dyslexic-v1', next ? 'true' : 'false');
                }}
              />
            </label>
            <label className="ledger-row">
              <span>{lang === 'de' ? 'Weniger Bewegung' : 'Reduced motion'}</span>
              <input
                type="checkbox"
                checked={motion === 'reduced'}
                onChange={() => {
                  const next = motion === 'reduced' ? 'full' : 'reduced';
                  setMotion(next);
                  saveString('zeno-motion-v1', next);
                }}
              />
            </label>
            <p className="page-kicker" style={{ marginTop: 12 }}>
              {lang === 'de' ? 'Whiteboard-Papier' : 'Whiteboard paper'}
            </p>
            <div className="segmented">
              {(['blank', 'dots', 'ruled'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={pattern === p ? 'active' : ''}
                  onClick={() => {
                    setPattern(p);
                    saveString('zeno-wb-pattern-v1', p);
                    window.dispatchEvent(new Event('zeno-wb-pattern'));
                  }}
                >
                  {p === 'blank' ? (lang === 'de' ? 'Leer' : 'Blank') : p === 'dots' ? (lang === 'de' ? 'Punkte' : 'Dots') : lang === 'de' ? 'Liniert' : 'Ruled'}
                </button>
              ))}
            </div>
          </section>

          <section id="plans" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{t(lang, 'plansHeading')}</h2>
            <p className="page-desc">{t(lang, 'plansSub')}</p>
            <div className="plans-preview-grid">
              {(
                [
                  { id: 'Desk', nameKey: 'planDeskName', descKey: 'planDeskDesc' },
                  { id: 'Focus', nameKey: 'planFocusName', descKey: 'planFocusDesc' },
                  { id: 'Scholar', nameKey: 'planScholarName', descKey: 'planScholarDesc' },
                  { id: 'Class', nameKey: 'planClassName', descKey: 'planClassDesc' },
                ] as const
              ).map((plan) => (
                <article key={plan.id} className="plan-preview-card">
                  <strong>{t(lang, plan.nameKey)}</strong>
                  <p className="page-desc" style={{ marginTop: 8 }}>
                    {t(lang, plan.descKey)}
                  </p>
                  <p className="mono-tag">{t(lang, 'planPricePlaceholder')}</p>
                  {plan.id === 'Desk' ? <span className="mono-tag">{t(lang, 'planCurrentPill')}</span> : null}
                </article>
              ))}
            </div>
          </section>

          <section id="privacy" data-settings-section className="settings-section settings-group">
            <h2 className="section-title">{t(lang, 'secPrivacyTitle')}</h2>
            <p className="dsgvo-note">
              {lang === 'de'
                ? 'DSGVO Art. 8: Unter 16 Jahren bleibt die Nutzung lokal. Es werden keine Cloud-Konten ohne Einwilligung der Erziehungsberechtigten angelegt.'
                : 'GDPR Art. 8: Under 16, study stays local. No cloud account is created without a parent or guardian.'}
            </p>
            <div className="danger-row">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const blob = new Blob(
                    [
                      JSON.stringify(
                        {
                          grade: loadInt(zenoKeys.grade, 8, 1, 13),
                          overrides: loadJSON(zenoKeys.overrides, {}),
                          widgets: loadJSON(zenoKeys.widgets, {}),
                          folders: loadJSON(foldersStorageKey(isSignedIn), []),
                          uploads: loadJSON(uploadsStorageKey(isSignedIn), []),
                          plan: loadJSON(planStorageKey(isSignedIn), []),
                          grades: loadJSON(gradesStorageKey(isSignedIn), []),
                          tutor: loadJSON('zeno-tutor-prefs-v1', {}),
                        },
                        null,
                        2
                      ),
                    ],
                    { type: 'application/json' }
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'zeno-export.json';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                {t(lang, 'exportBtn')}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  try {
                    localStorage.removeItem('zeno-chat-threads-v1');
                  } catch {
                    /* ignore */
                  }
                  onClearChats?.();
                }}
              >
                {t(lang, 'clearHistBtn')}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const keys = [
                    zenoKeys.widgets,
                    zenoKeys.overrides,
                    zenoKeys.grade,
                    zenoKeys.gradingScale,
                    foldersStorageKey(isSignedIn),
                    uploadsStorageKey(isSignedIn),
                    planStorageKey(isSignedIn),
                    gradesStorageKey(isSignedIn),
                    'zeno-chat-threads-v1',
                    'zeno-tutor-prefs-v1',
                    zenoKeys.wb,
                  ];
                  keys.forEach((k) => {
                    try {
                      localStorage.removeItem(k);
                    } catch {
                      /* ignore */
                    }
                  });
                  onWidgetsChange(JSON.parse(JSON.stringify(DEFAULT_WIDGETS)) as WidgetsState);
                  onFeatureOverridesChange({});
                  onClearChats?.();
                  window.dispatchEvent(new Event('zeno-folders-changed'));
                  window.dispatchEvent(new Event('zeno-grades-changed'));
                }}
              >
                {t(lang, 'resetAllBtn')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function applyA11y(fontSize: string, contrast: string, dyslexic: boolean, motion: string, accent: string) {
  const root = document.documentElement;
  root.setAttribute('data-font-size', fontSize === 'md' ? '' : fontSize);
  root.setAttribute('data-contrast', contrast);
  root.setAttribute('data-dyslexic', dyslexic ? 'true' : 'false');
  root.setAttribute('data-motion', motion);
  const hex = ACCENTS.find((a) => a.id === accent)?.hex ?? '#F06449';
  root.style.setProperty('--accent', hex);
}
