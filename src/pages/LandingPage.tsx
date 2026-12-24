import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import '../styles/zeno-landing.css';
import { landingFormat, landingT, type LandingDictKey, type LandingLang } from '../lib/i18n/landingDict';
import {
  MINI_FOLDER_COLORS,
  POSE_ASSETS,
  POSE_COPY,
  PEN_STYLES,
  SWATCHES,
  TOPICS,
  UNLOCK_CHIPS,
  answerHeroQuery,
  detectTopic,
  poseBadgeLabel,
  whiteboardTopicCard,
  type PenId,
  type PoseId,
  type TutorMode,
  type TutorTopicId,
} from '../lib/landing/landingPreview';

export interface LandingPageProps {
  lang: LandingLang;
  onLangChange: (lang: LandingLang) => void;
  theme: 'light' | 'dark';
  onThemeChange: (theme: 'light' | 'dark') => void;
  onSignIn: () => void;
  onCreateAccount: () => void;
  onOpenApp: () => void;
  onOpenLegal: (page: 'impressum' | 'datenschutz') => void;
  onOpenPrivacySettings: () => void;
}

type AuthMode = 'in' | 'up';

type MiniFolder = { name: string; dot: string };

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function LandingPage({
  lang,
  onLangChange,
  theme,
  onThemeChange,
  onSignIn,
  onCreateAccount,
  onOpenApp,
  onOpenLegal,
  onOpenPrivacySettings,
}: LandingPageProps) {
  const t = (key: Parameters<typeof landingT>[1]) => landingT(lang, key);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('in');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [heroPulse, setHeroPulse] = useState(false);
  const [heroReplyOpen, setHeroReplyOpen] = useState(false);
  const [heroReplySubject, setHeroReplySubject] = useState('');
  const [heroReplyText, setHeroReplyText] = useState('');
  const [heroQuery, setHeroQuery] = useState('');

  const [tutorTopic, setTutorTopic] = useState<TutorTopicId>('bio');
  const [tutorMode, setTutorMode] = useState<TutorMode>('socratic');
  const [tutorInput, setTutorInput] = useState(() => landingT(lang, 'chipPhotosynthesis'));

  const [poseId, setPoseId] = useState<PoseId>('idle');

  const [grade, setGrade] = useState(8);
  const [folders, setFolders] = useState<MiniFolder[]>([
    { name: landingT(lang, 'folderMath'), dot: '#4A6FA5' },
    { name: landingT(lang, 'folderBiology'), dot: '#3B7D6D' },
    { name: landingT(lang, 'folderGerman'), dot: '#F06449' },
    { name: landingT(lang, 'folderHistory'), dot: '#F4B942' },
  ]);
  const [folderFormOpen, setFolderFormOpen] = useState(false);
  const [folderDraft, setFolderDraft] = useState('');

  const [pen, setPen] = useState<PenId>('charcoal');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const [wbCardOpen, setWbCardOpen] = useState(false);
  const [wbCardTitle, setWbCardTitle] = useState('Topic');
  const [wbCardBullets, setWbCardBullets] = useState<string[]>([]);
  const [wbInput, setWbInput] = useState('');

  const heroInputId = useId();
  const tutorInputId = useId();
  const wbInputId = useId();

  const showToast = useCallback(
    (msg: string) => {
      setToast(msg);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 2200);
    },
    [],
  );

  const syncThemeDocument = useCallback((next: 'light' | 'dark') => {
    const root = document.documentElement;
    root.setAttribute('data-theme', next);
    root.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('lernheft_theme', next);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    syncThemeDocument(theme);
  }, [theme, syncThemeDocument]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!heroReplyOpen || !heroQuery.trim()) return;
    const result = answerHeroQuery(heroQuery, lang);
    if (!result) return;
    setHeroReplySubject(result.subject);
    setHeroReplyText(result.answer);
  }, [lang, heroReplyOpen, heroQuery]);

  useEffect(() => {
    setTutorInput((prev) => {
      const chips = [landingT('en', 'chipPhotosynthesis'), landingT('de', 'chipPhotosynthesis')];
      return chips.includes(prev) ? landingT(lang, 'chipPhotosynthesis') : prev;
    });
    setFolders((prev) => {
      const defaults = [
        [landingT('en', 'folderMath'), landingT('de', 'folderMath')],
        [landingT('en', 'folderBiology'), landingT('de', 'folderBiology')],
        [landingT('en', 'folderGerman'), landingT('de', 'folderGerman')],
        [landingT('en', 'folderHistory'), landingT('de', 'folderHistory')],
      ];
      const keys = ['folderMath', 'folderBiology', 'folderGerman', 'folderHistory'] as const;
      return prev.map((folder, i) => {
        const pair = defaults[i];
        if (pair && pair.includes(folder.name)) return { ...folder, name: landingT(lang, keys[i]!) };
        return folder;
      });
    });
  }, [lang]);

  useEffect(() => {
    if (!authOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authOpen]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    syncThemeDocument(next);
    onThemeChange(next);
  };

  const setLang = (next: LandingLang) => {
    try {
      localStorage.setItem('zeno-lang', next);
    } catch {
      /* ignore */
    }
    onLangChange(next);
  };

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const onHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const input = form.elements.namedItem('heroQuestion') as HTMLInputElement;
    const asked = input?.value ?? '';
    const result = answerHeroQuery(asked, lang);
    if (!result) return;
    setHeroQuery(asked);
    setHeroReplySubject(result.subject);
    setHeroReplyText(result.answer);
    setHeroReplyOpen(true);
    setHeroPulse(true);
    window.setTimeout(() => setHeroPulse(false), 320);
    if (input) input.value = '';
  };

  const submitTutor = (e: FormEvent) => {
    e.preventDefault();
    setTutorTopic(detectTopic(tutorInput));
  };

  const topic = TOPICS[tutorTopic];
  const tutorReplyHtml = tutorMode === 'socratic' ? topic.socratic[lang] : topic.quick[lang];

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  const canvasPos = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDraw = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    const p = canvasPos(e);
    const style = PEN_STYLES[pen];
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.width;
    ctx.globalAlpha = style.alpha;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    canvas.setPointerCapture(e.pointerId);
  };

  const moveDraw = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = canvasPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const endDraw = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) ctx.globalAlpha = 1;
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    showToast(t('toastCleared'));
  };

  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      showToast(`${t('toastCopied')} ${hex}`);
    } catch {
      showToast(hex);
    }
  };

  const addFolder = (e: FormEvent) => {
    e.preventDefault();
    const name = folderDraft.trim();
    if (!name) return;
    const dot = MINI_FOLDER_COLORS[folders.length % MINI_FOLDER_COLORS.length];
    setFolders((prev) => [...prev, { name, dot }]);
    setFolderDraft('');
    setFolderFormOpen(false);
  };

  const onWbSubmit = (e: FormEvent) => {
    e.preventDefault();
    const raw = wbInput.trim();
    if (!raw) return;
    const card = whiteboardTopicCard(raw, lang);
    setWbCardTitle(card.title);
    setWbCardBullets(card.bullets);
    setWbCardOpen(true);
    setWbInput('');
  };

  const onAuthSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAuthOpen(false);
    if (authMode === 'up') onCreateAccount();
    else onSignIn();
  };

  const poseMeta = POSE_COPY[lang][poseId];
  const poseAsset = POSE_ASSETS[poseId];

  return (
    <div className={`zeno-landing zeno-landing-root zeno-landing-body`} data-theme={theme}>
      <header className="navbar">
        <div className="container nav-inner">
          <a
            className="brand"
            href="#top"
            aria-label="Zeno home"
            onClick={(e) => {
              e.preventDefault();
              scrollToId('top');
            }}
          >
            <img className="brand-logo brand-logo-light" src="/assets/zeno/zeno-logo-light.webp" alt="" />
            <img className="brand-logo brand-logo-dark" src="/assets/zeno/zeno-logo-dark.webp" alt="" />
            <span>Zeno</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            {(
              [
                ['tutor', 'navTutor'],
                ['companion', 'navCompanion'],
                ['whiteboard', 'navBoard'],
                ['about', 'navAbout'],
                ['plans', 'navPlans'],
                ['brand-kit', 'navBrand'],
              ] as const
            ).map(([id, key]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId(id);
                }}
              >
                {t(key)}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <div className="lang-pill" role="group" aria-label="Language">
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={lang === 'de' ? 'active' : ''}
                aria-pressed={lang === 'de'}
                onClick={() => setLang('de')}
              >
                DE
              </button>
            </div>
            <button
              id="themeToggle"
              className="icon-btn"
              type="button"
              aria-label="Toggle light or dark theme"
              onClick={toggleTheme}
            >
              <span id="themeIcon" aria-hidden="true">
                {theme === 'dark' ? '☀' : '☾'}
              </span>
              <span id="themeLabel" className="theme-label">
                {theme === 'dark' ? t('themeLight') : t('themeDark')}
              </span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={onOpenApp}>
              {t('navOpenApp')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => openAuth('in')}>
              {t('signIn')}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => openAuth('up')}>
              {t('createAccount')}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                <span>{t('heroEyebrow')}</span>
              </div>
              <h1 dangerouslySetInnerHTML={{ __html: t('heroTitle') }} />
              <p className="hero-copy">{t('heroCopy')}</p>
              <div className="hero-cta-row">
                <button type="button" className="btn btn-primary" onClick={onOpenApp}>
                  {t('navOpenApp')}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => openAuth('up')}>
                  {t('createAccount')}
                </button>
                <a
                  href="#whiteboard"
                  className="btn btn-secondary"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId('whiteboard');
                  }}
                >
                  {t('ctaWb')}
                </a>
              </div>
              <div className="hero-pillars">
                <div className="pillar-item">
                  <span className="pillar-dot" /> <span>{t('pillar1')}</span>
                </div>
                <div className="pillar-item">
                  <span className="pillar-dot" /> <span>{t('pillar2')}</span>
                </div>
                <div className="pillar-item">
                  <span className="pillar-dot" /> <span>{t('pillar3')}</span>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="floating-note note-top">
                <span className="note-badge" />
                <span>{t('noteTop')}</span>
              </div>
              <div className="hero-char-wrap">
                <img
                  className={`hero-char${heroPulse ? ' pulse-pop' : ''}`}
                  src="/assets/zeno/zeno-fullbody.webp"
                  alt="Zeno full-body companion"
                />
              </div>
              <div className={`hero-chat-reply${heroReplyOpen ? ' open' : ''}`} role="status" aria-live="polite">
                <div className="hero-chat-reply-head">
                  <span className="hero-chat-source">
                    <span className="note-badge" style={{ background: 'var(--accent)' }} />
                    <span>{heroReplySubject || `Zeno · Auto`}</span>
                  </span>
                  <button
                    className="hero-chat-close"
                    type="button"
                    aria-label={t('closeReply')}
                    onClick={() => setHeroReplyOpen(false)}
                  >
                    ×
                  </button>
                </div>
                <div>{heroReplyText}</div>
              </div>
              <form className="hero-capsule-float" aria-label={t('askZeno')} onSubmit={onHeroSubmit}>
                <span className="auto-pill" style={{ padding: '2px 8px', fontSize: '0.68rem', flexShrink: 0 }}>
                  Auto
                </span>
                <label htmlFor={heroInputId} className="sr-only">
                  {t('askZeno')}
                </label>
                <input
                  className="hero-capsule-input"
                  id={heroInputId}
                  name="heroQuestion"
                  type="text"
                  placeholder={t('heroCapsuleText')}
                  autoComplete="off"
                />
                <button className="hero-capsule-send" type="submit" aria-label={t('sendQuestion')}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <line x1="12" y1="19" x2="12" y2="5" />
                    <polyline points="5 12 12 5 19 12" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </section>

        <section id="flow" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('flowLabel')}</div>
              <h2>{t('flowTitle')}</h2>
              <p>{t('flowDesc')}</p>
            </div>
            <div className="flow-grid">
              {(
                [
                  [
                    'flowS1Num',
                    'flowS1Title',
                    'flowS1Desc',
                    '#F06449',
                    ['flowChipNotes', 'flowChipPdf', 'flowChipTest', 'flowChipAudio'] as LandingDictKey[],
                  ],
                  [
                    'flowS2Num',
                    'flowS2Title',
                    'flowS2Desc',
                    '#4A6FA5',
                    ['flowChipMath', 'flowChipPhys', 'flowChipBio', 'flowChipAiIndex'] as LandingDictKey[],
                  ],
                  [
                    'flowS3Num',
                    'flowS3Title',
                    'flowS3Desc',
                    '#3B7D6D',
                    ['flowChipPageRef', 'flowChipWhiteboard', 'flowChipSpickzettel', 'flowChipGrades'] as LandingDictKey[],
                  ],
                ] as const
              ).map(([numKey, titleKey, descKey, dot, chips]) => (
                <article key={numKey} className="flow-card">
                  <span className="flow-step-num">
                    <i className="sem-dot" style={{ background: dot }} /> <span>{t(numKey)}</span>
                  </span>
                  <h3>{t(titleKey)}</h3>
                  <p>{t(descKey)}</p>
                  <div className="flow-outputs">
                    {chips.map((c) => (
                      <span key={c} className="flow-chip">
                        {t(c)}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="tutor" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('tutorLabel')}</div>
              <h2>{t('tutorTitle')}</h2>
              <p>{t('tutorDesc')}</p>
            </div>

            <div className="tutor-shell">
              <div>
                <form className="input-row" onSubmit={submitTutor}>
                  <span className="auto-pill">Auto</span>
                  <input
                    id={tutorInputId}
                    type="text"
                    value={tutorInput}
                    onChange={(e) => setTutorInput(e.target.value)}
                    placeholder={t('tutorPlaceholder')}
                  />
                  <button className="btn btn-primary" type="submit">
                    {t('askZeno')}
                  </button>
                </form>

                <div className="chip-row" aria-label="Example prompts">
                  {[t('chipPhotosynthesis'), t('chipOhm'), t('chipPasse')].map((chip) => (
                    <button
                      key={chip}
                      className={`chip${tutorInput.trim().toLowerCase() === chip.toLowerCase() ? ' active' : ''}`}
                      type="button"
                      onClick={() => {
                        setTutorInput(chip);
                        setTutorTopic(detectTopic(chip));
                      }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <div className="source-strip" aria-label="Source priority">
                  <span className="source-step active">
                    <span className="source-dot" /> {t('yourNotes')}
                  </span>
                  <span className="source-arrow">→</span>
                  <span className="source-step active">
                    <span className="source-dot" /> {topic.book[lang]}
                  </span>
                  <span className="source-arrow">→</span>
                  <span className="source-step">
                    <span className="source-dot" /> {t('sourceWeb')}
                  </span>
                </div>

                <div className="mode-row">
                  <span className="subject-tag">{topic.subject[lang]}</span>
                  <div className="segmented" role="group" aria-label="Answer mode">
                    <button
                      type="button"
                      className={tutorMode === 'socratic' ? 'active' : ''}
                      onClick={() => setTutorMode('socratic')}
                    >
                      {t('modeStep')}
                    </button>
                    <button
                      type="button"
                      className={tutorMode === 'quick' ? 'active' : ''}
                      onClick={() => setTutorMode('quick')}
                    >
                      {t('modeQuick')}
                    </button>
                  </div>
                </div>

                <div className="tutor-reply" dangerouslySetInnerHTML={{ __html: tutorReplyHtml }} />
              </div>

              <aside className="tutor-side">
                <div className="side-avatar-stage">
                  <img src={POSE_ASSETS[topic.pose].src} alt="Zeno companion pose" />
                </div>
                <span className="pose-badge">{topic.poseBadge[lang]}</span>
                <p className="side-note">{topic.poseNote[lang]}</p>
              </aside>
            </div>

            <div className="mini-previews-row">
              <div className="mini-preview-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <h3 style={{ margin: 0 }}>{t('foldersTitle')}</h3>
                  <span className="mono-tag" style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                    {landingFormat(lang, 'folderCountLabel', { n: folders.length })}
                  </span>
                </div>
                <p style={{ marginTop: 4 }}>{t('foldersDesc')}</p>
                <div className="mini-folders">
                  {folders.map((f) => (
                    <div key={f.name + f.dot} className="mini-folder-block">
                      <div className="mini-folder-top">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                        </svg>
                        <i className="sem-dot" style={{ background: f.dot }} />
                      </div>
                      <span className="mini-folder-name">{f.name}</span>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="mini-folder-add-btn"
                    onClick={() => setFolderFormOpen((v) => !v)}
                  >
                    {t('folderAddBtn')}
                  </button>
                </div>
                <form className={`mini-folder-form${folderFormOpen ? ' open' : ''}`} onSubmit={addFolder}>
                  <input
                    type="text"
                    className="mini-folder-input"
                    maxLength={24}
                    value={folderDraft}
                    onChange={(e) => setFolderDraft(e.target.value)}
                    placeholder={t('folderInputPlaceholder')}
                    aria-label="New folder name"
                  />
                  <button type="submit" className="mini-folder-submit">
                    {t('folderAddSave')}
                  </button>
                </form>
              </div>

              <div className="mini-preview-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <h3 style={{ margin: 0 }}>{t('gradeTitle')}</h3>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)' }}>
                    {t('gradeWord')} {grade}
                  </span>
                </div>
                <p style={{ marginTop: 4, marginBottom: 8 }}>{t('gradeDesc')}</p>
                <input
                  className="grade-slider"
                  type="range"
                  min={1}
                  max={13}
                  value={grade}
                  aria-label="Preview grade unlocks"
                  onChange={(e) => setGrade(Number(e.target.value))}
                />
                <div className="unlock-list">
                  {UNLOCK_CHIPS.map((chip) => (
                    <span key={chip.min} className={`unlock-chip${grade >= chip.min ? ' on' : ''}`}>
                      {chip.label[lang]}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mini-preview-panel" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>{t('miniGradesTitle')}</h3>
                <span className="mini-grade-badge">{t('miniGradesMeta')}</span>
              </div>
              <p style={{ marginTop: 4, marginBottom: 0 }}>{t('miniGradesDesc')}</p>
              <div className="mini-grade-ledger">
                <div className="mini-grade-line">
                  <span>
                    <strong>PHYS</strong> · {t('gradePhysLine')}
                  </span>
                  <span className="mini-grade-badge">{t('gradePhysBadge')}</span>
                </div>
                <div className="mini-grade-line">
                  <span>
                    <strong>BIO</strong> · {t('gradeBioLine')}
                  </span>
                  <span className="mini-grade-badge">{t('gradeBioBadge')}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="companion" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('compLabel')}</div>
              <h2>{t('compTitle')}</h2>
              <p>{t('compDesc')}</p>
            </div>
            <div className="pose-layout">
              <div className="pose-stage">
                <div className="pose-stage-art">
                  <img className={poseAsset.anim} src={poseAsset.src} alt="Selected Zeno pose" />
                </div>
                <span className="pose-badge">{poseBadgeLabel(lang, poseId)}</span>
                <h3>{poseMeta.title}</h3>
                <p>{poseMeta.copy}</p>
              </div>
              <div className="pose-grid">
                {(['idle', 'thinking', 'nailed', 'hint'] as PoseId[]).map((p) => (
                  <button
                    key={p}
                    className={`pose-card${poseId === p ? ' active' : ''}`}
                    type="button"
                    onClick={() => setPoseId(p)}
                  >
                    <div className="pose-thumb">
                      <img src={POSE_ASSETS[p].src} alt="" />
                    </div>
                    <span className="pose-card-title">
                      {p === 'idle' && t('poseIdleTitle')}
                      {p === 'thinking' && t('poseThinkingTitle')}
                      {p === 'nailed' && t('poseNailedTitle')}
                      {p === 'hint' && t('poseHintTitle')}
                    </span>
                    <span className="pose-card-desc">
                      {p === 'idle' && t('poseIdleDesc')}
                      {p === 'thinking' && t('poseThinkingDesc')}
                      {p === 'nailed' && t('poseNailedDesc')}
                      {p === 'hint' && t('poseHintDesc')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="whiteboard" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('wbLabel')}</div>
              <h2>{t('wbTitle')}</h2>
              <p>{t('wbDesc')}</p>
            </div>
            <div className="board-shell">
              <div className="board-toolbar">
                <div className="tool-group" role="group" aria-label="Drawing pens">
                  {(
                    [
                      ['charcoal', '#292524', 'penCharcoal'],
                      ['coral', '#F06449', 'penCoral'],
                      ['highlighter', '#F4B942', 'penHighlighter'],
                    ] as const
                  ).map(([id, color, labelKey]) => (
                    <button
                      key={id}
                      className={`tool-btn${pen === id ? ' active' : ''}`}
                      type="button"
                      onClick={() => setPen(id)}
                    >
                      <span className="swatch-dot" style={{ background: color }} />
                      {t(labelKey)}
                    </button>
                  ))}
                </div>
                <button className="btn btn-secondary" type="button" onClick={clearCanvas}>
                  {t('clearCanvas')}
                </button>
              </div>
              <div className="board-canvas-wrap wb-paper">
                <div className={`mini-wb-card${wbCardOpen ? ' show' : ''}`} aria-live="polite">
                  <div className="mini-wb-card-head">
                    <strong>{wbCardTitle}</strong>
                    <button className="mini-wb-card-close" type="button" aria-label="Close topic card" onClick={() => setWbCardOpen(false)}>
                      ×
                    </button>
                  </div>
                  <ul>
                    {wbCardBullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
                <canvas
                  id="whiteboardCanvas"
                  ref={canvasRef}
                  onPointerDown={startDraw}
                  onPointerMove={moveDraw}
                  onPointerUp={endDraw}
                  onPointerCancel={endDraw}
                  onPointerLeave={endDraw}
                />
                <form className="mini-wb-dock" onSubmit={onWbSubmit}>
                  <img src="/assets/zeno/zeno-squircle-avatar.webp" alt="" />
                  <label htmlFor={wbInputId} className="sr-only">
                    {t('wbAskTopicLabel')}
                  </label>
                  <input
                    id={wbInputId}
                    type="text"
                    value={wbInput}
                    onChange={(e) => setWbInput(e.target.value)}
                    placeholder={t('wbPlaceholder')}
                  />
                  <button className="mini-wb-send" type="submit" aria-label="Drop explanation card">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                      <line x1="12" y1="19" x2="12" y2="5" />
                      <polyline points="5 12 12 5 19 12" />
                    </svg>
                  </button>
                </form>
              </div>
              <p className="board-caption">{t('wbCaption')}</p>
            </div>
          </div>
        </section>

        <section id="compare" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('cmpLabel')}</div>
              <h2>{t('cmpTitle')}</h2>
              <p>{t('cmpDesc')}</p>
            </div>
            <div className="compare-wrap">
              <table className="compare-table" aria-label="Comparison between regular AI chatbot and Zeno">
                <thead>
                  <tr>
                    <th>{t('cmpColAspect')}</th>
                    <th>{t('cmpColGeneric')}</th>
                    <th className="zeno-col">{t('cmpZenoCol')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['cmpR1Label', 'cmpR1Gen', 'cmpR1Zeno'],
                      ['cmpR2Label', 'cmpR2Gen', 'cmpR2Zeno'],
                      ['cmpR3Label', 'cmpR3Gen', 'cmpR3Zeno'],
                      ['cmpR4Label', 'cmpR4Gen', 'cmpR4Zeno'],
                    ] as const
                  ).map(([label, gen, zeno]) => (
                    <tr key={label}>
                      <td className="compare-row-label">{t(label)}</td>
                      <td className="generic-col">{t(gen)}</td>
                      <td className="zeno-col">{t(zeno)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="about" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('aboutLabel')}</div>
              <h2>{t('aboutTitle')}</h2>
              <p>{t('aboutDesc')}</p>
            </div>
            <div className="about-grid">
              <div className="about-copy-card">
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{t('aboutCardTitle')}</h3>
                <p>{t('aboutCardBody')}</p>
                <div className="about-principles">
                  <div dangerouslySetInnerHTML={{ __html: t('prin1') }} />
                  <div dangerouslySetInnerHTML={{ __html: t('prin2') }} />
                  <div dangerouslySetInnerHTML={{ __html: t('prin3') }} />
                </div>
              </div>
              <div className="builder-card">
                <div className="builder-emblem">
                  <img src="/assets/zeno/zeno-fox-emblem.webp" alt="Zeno geometric fox emblem" />
                </div>
                <div>
                  <h3>{t('builderTitle')}</h3>
                  <p>{t('builderBody')}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="plans" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('plansLabel')}</div>
              <h2>{t('plansTitle')}</h2>
              <p>{t('plansDesc')}</p>
            </div>
            <div className="plans-toggle-row">
              <span className="plan-price-note">{t('planComingSoonNote')}</span>
            </div>
            <div className="plans-grid">
              {(
                [
                  ['planDesk', 'deskBadge', 'deskDesc', false],
                  ['planFocus', 'focusBadge', 'focusDesc', true],
                  ['planScholar', 'scholarBadge', 'scholarDesc', false],
                  ['planClass', 'classBadge', 'classDesc', false],
                ] as const
              ).map(([nameKey, badgeKey, descKey, popular]) => (
                <article key={nameKey} className={`plan-card${popular ? ' popular' : ''}`}>
                  <div className="plan-head">
                    <span className="plan-name">{t(nameKey)}</span>
                    <span className={`plan-badge${popular ? ' accent' : ''}`}>{t(badgeKey)}</span>
                  </div>
                  <p className="plan-sub">{t(descKey)}</p>
                  <div className="plan-price-box">{t('priceComingSoon')}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="brand-kit" className="section">
          <div className="container">
            <div className="section-head">
              <div className="section-label">{t('brandLabel')}</div>
              <h2>{t('brandTitle')}</h2>
              <p>{t('brandDesc')}</p>
            </div>
            <div className="asset-grid">
              {(
                [
                  ['/assets/zeno/zeno-logo-light.webp', 'asset1Title', 'asset1Desc', 'logo-sm', false],
                  ['/assets/zeno/zeno-logo-dark.webp', 'asset2Title', 'asset2Desc', 'logo-sm dark-surface', true],
                  ['/assets/zeno/zeno-squircle-avatar.webp', 'asset3Title', 'asset3Desc', '', false],
                  ['/assets/zeno/zeno-fullbody.webp', 'asset4Title', 'asset4Desc', '', false],
                  ['/assets/zeno/zeno-4pose-sheet.webp', 'asset5Title', 'asset5Desc', 'sheet-surface', false],
                  ['/assets/zeno/zeno-fox-emblem.webp', 'asset6Title', 'asset6Desc', '', false],
                ] as const
              ).map(([src, titleKey, descKey, extraClass, dark]) => (
                <article key={titleKey} className="asset-card">
                  <div className={`asset-preview${extraClass ? ` ${extraClass}` : ''}${dark ? '' : ''}`}>
                    <img src={src} alt="" />
                  </div>
                  <div className="asset-meta">
                    <h3>{t(titleKey)}</h3>
                    <p>{t(descKey)}</p>
                  </div>
                </article>
              ))}
            </div>
            <div className="swatch-grid" aria-label="Sunlit Coral color palette">
              {SWATCHES.map((s) => (
                <button key={s.hex} className="swatch-card" type="button" onClick={() => copyHex(s.hex)}>
                  <div className="swatch-color" style={{ background: s.hex }} />
                  <div className="swatch-name">{s.name}</div>
                  <div className="swatch-hex">{s.hex}</div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <a
            className="brand"
            href="#top"
            aria-label="Back to top"
            onClick={(e) => {
              e.preventDefault();
              scrollToId('top');
            }}
          >
            <img className="brand-logo brand-logo-light" src="/assets/zeno/zeno-logo-light.webp" alt="" />
            <img className="brand-logo brand-logo-dark" src="/assets/zeno/zeno-logo-dark.webp" alt="" />
            <span>Zeno</span>
          </a>
          <div className="footer-links">
            {(
              [
                ['tutor', 'navTutor'],
                ['companion', 'navCompanion'],
                ['whiteboard', 'navBoard'],
                ['about', 'navAbout'],
                ['plans', 'navPlans'],
                ['brand-kit', 'navBrand'],
              ] as const
            ).map(([id, key]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId(id);
                }}
              >
                {t(key)}
              </a>
            ))}
          </div>
          <div className="footer-copy">{t('footerCopy')}</div>
          <div className="footer-legal">
            <button type="button" onClick={() => onOpenLegal('impressum')}>
              {t('footerImpressum')}
            </button>
            <button type="button" onClick={() => onOpenLegal('datenschutz')}>
              {t('footerDatenschutz')}
            </button>
            <button type="button" onClick={onOpenPrivacySettings}>
              {t('footerPrivacySettings')}
            </button>
          </div>
        </div>
      </footer>

      <div
        className={`modal-backdrop${authOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal={authOpen}
        aria-labelledby="authModalHeading"
        onClick={(e) => {
          if (e.target === e.currentTarget) setAuthOpen(false);
        }}
      >
        <div className="auth-modal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 id="authModalHeading" style={{ fontSize: '1.28rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
              {authMode === 'up' ? t('authWelcomeCreate') : t('authWelcomeBack')}
            </h2>
            <button
              className="icon-btn"
              type="button"
              aria-label={t('closeDialog')}
              style={{ minWidth: 36, minHeight: 36, padding: 0 }}
              onClick={() => setAuthOpen(false)}
            >
              ✕
            </button>
          </div>
          <div className="auth-tabs" role="tablist">
            <button
              className={`auth-tab${authMode === 'in' ? ' active' : ''}`}
              type="button"
              role="tab"
              aria-selected={authMode === 'in'}
              onClick={() => setAuthMode('in')}
            >
              {t('signIn')}
            </button>
            <button
              className={`auth-tab${authMode === 'up' ? ' active' : ''}`}
              type="button"
              role="tab"
              aria-selected={authMode === 'up'}
              onClick={() => setAuthMode('up')}
            >
              {t('createAccount')}
            </button>
          </div>
          <form onSubmit={onAuthSubmit}>
            <div className="auth-field">
              <label htmlFor="authEmail">{t('emailLabel')}</label>
              <input id="authEmail" type="email" placeholder={t('emailPlaceholder')} autoComplete="email" />
            </div>
            <div className="auth-field">
              <label htmlFor="authPass">{t('passLabel')}</label>
              <input id="authPass" type="password" placeholder="••••••••" autoComplete={authMode === 'up' ? 'new-password' : 'current-password'} />
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>
              {authMode === 'up' ? t('createAccount') : t('signIn')}
            </button>
          </form>
          <div className="auth-divider">{t('orDivider')}</div>
          <button
            className="btn btn-secondary"
            type="button"
            style={{ width: '100%' }}
            onClick={() => {
              setAuthOpen(false);
              if (authMode === 'up') onCreateAccount();
              else onSignIn();
            }}
          >
            {t('googleBtn')}
          </button>
          <button
            className="btn btn-ghost"
            type="button"
            style={{ width: '100%', marginTop: 10 }}
            onClick={() => {
              setAuthOpen(false);
              onOpenApp();
            }}
          >
            {t('continueGuest')}
          </button>
          <div className="auth-note">
            <span>{t('authNote')}</span>
          </div>
        </div>
      </div>

      <div id="toast" className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>

      <style>{`
        .zeno-landing .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
        }
      `}</style>
    </div>
  );
}