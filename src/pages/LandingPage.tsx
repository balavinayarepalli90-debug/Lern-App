import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import '../styles/zeno-landing.css';
import type { LandingLang } from '../lib/i18n/landingDict';
import { EDITORIAL_I18N } from '../lib/i18n/landingEditorial';

export interface LandingAuthResult {
  ok: boolean;
  error?: string;
}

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
  onSignInGoogle?: () => Promise<LandingAuthResult>;
  onSignInEmail?: (email: string, password: string) => Promise<LandingAuthResult>;
  onSignUpEmail?: (email: string, password: string, displayName: string) => Promise<LandingAuthResult>;
}

type AuthTab = 'signin' | 'signup';
type TutorTerm = 'force' | 'mass';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const isReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function LandingPage({
  lang,
  onLangChange,
  theme,
  onThemeChange,
  onOpenApp,
  onOpenLegal,
  onOpenPrivacySettings,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
}: LandingPageProps) {
  const d = EDITORIAL_I18N[lang];
  const isDark = theme === 'dark';

  // Hero boot states
  const [curtainDone, setCurtainDone] = useState(() => isReducedMotion());
  const [heroReady, setHeroReady] = useState(() => isReducedMotion());
  const [heroSettled, setHeroSettled] = useState(() => isReducedMotion());

  // Side drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPinned, setDrawerPinned] = useState(false);
  const navPinnedRef = useRef(false);
  const navOpenRef = useRef(false);
  const navCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Interactive card states
  const [activeTerm, setActiveTerm] = useState<TutorTerm>('force');
  const [popoverOpen, setPopoverOpen] = useState(true);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [selectedTier, setSelectedTier] = useState<'desk' | 'focus' | 'scholar' | 'class'>('focus');
  const [replaySpinning, setReplaySpinning] = useState(false);
  const [miloNodding, setMiloNodding] = useState(false);
  const [soraNodding, setSoraNodding] = useState(false);

  // Auth modal state
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<AuthTab>('signin');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [modalFeedback, setModalFeedback] = useState<{ text: string; isError?: boolean } | null>(
    null,
  );

  // Toast state
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // DOM refs for GPU animations & SVG scrubbing
  const rootRef = useRef<HTMLDivElement | null>(null);
  const wipeOverlayRef = useRef<HTMLDivElement | null>(null);
  const wipePanelRef = useRef<HTMLDivElement | null>(null);
  const wipeChipRef = useRef<HTMLSpanElement | null>(null);
  const isWipingRef = useRef(false);
  const wipeTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const cursorElRef = useRef<HTMLDivElement | null>(null);
  const cursorLabelRef = useRef<HTMLDivElement | null>(null);

  // Hero pencil circle refs
  const calmOvalSvgRef = useRef<SVGSVGElement | null>(null);
  const calmOvalPathRef = useRef<SVGPathElement | null>(null);
  const calmPencilRef = useRef<SVGGElement | null>(null);
  const calmRafRef = useRef<number | null>(null);
  const calmStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const calmFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mascot & eye tracking refs
  const mascotVelocityRef = useRef<HTMLDivElement | null>(null);
  const miloEyesRef = useRef<SVGGElement | null>(null);
  const soraEyesRef = useRef<SVGGElement | null>(null);

  // Ribbon refs
  const ribTrack1Ref = useRef<HTMLDivElement | null>(null);
  const ribTrack2Ref = useRef<HTMLDivElement | null>(null);

  // Sticky teaching stage refs
  const storySectionRef = useRef<HTMLElement | null>(null);
  const storyMeterFillRef = useRef<HTMLDivElement | null>(null);
  const storyPctRef = useRef<HTMLSpanElement | null>(null);
  const beat1Ref = useRef<HTMLDivElement | null>(null);
  const beat2Ref = useRef<HTMLDivElement | null>(null);
  const beat3Ref = useRef<HTMLDivElement | null>(null);
  const scGroundRef = useRef<SVGPathElement | null>(null);
  const scBoxRef = useRef<SVGPathElement | null>(null);
  const scShaftRef = useRef<SVGPathElement | null>(null);
  const scHeadRef = useRef<SVGPathElement | null>(null);
  const scEqLineRef = useRef<SVGPathElement | null>(null);
  const scLabelMRef = useRef<SVGTextElement | null>(null);
  const scLabelFRef = useRef<SVGTextElement | null>(null);
  const scEqRef = useRef<SVGTextElement | null>(null);
  const scPencilRef = useRef<SVGGElement | null>(null);
  const tick1Ref = useRef<HTMLSpanElement | null>(null);
  const tick2Ref = useRef<HTMLSpanElement | null>(null);
  const tick3Ref = useRef<HTMLSpanElement | null>(null);
  const scrubStampRef = useRef<HTMLDivElement | null>(null);
  const [activeBeat, setActiveBeat] = useState(0);

  // Standalone Whiteboard card refs
  const wbCardRef = useRef<HTMLElement | null>(null);
  const wbGroundRef = useRef<SVGPathElement | null>(null);
  const wbBoxRef = useRef<SVGPathElement | null>(null);
  const wbShaftRef = useRef<SVGPathElement | null>(null);
  const wbHeadRef = useRef<SVGPathElement | null>(null);
  const wbEqLineRef = useRef<SVGPathElement | null>(null);
  const wbLabelMRef = useRef<SVGTextElement | null>(null);
  const wbLabelFRef = useRef<SVGTextElement | null>(null);
  const wbEqRef = useRef<SVGTextElement | null>(null);
  const wbPencilRef = useRef<SVGGElement | null>(null);
  const wbTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const wbRafsRef = useRef<number[]>([]);

  // Underline & Footer refs
  const toolsUnderlineRef = useRef<SVGPathElement | null>(null);
  const faqUnderlineRef = useRef<SVGPathElement | null>(null);
  const coralFooterRef = useRef<HTMLElement | null>(null);
  const fwLetterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const footerMascotRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2300);
  }, []);

  // Sync theme & lang on documentElement
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Keep drawer refs in sync
  useEffect(() => {
    navOpenRef.current = drawerOpen;
    navPinnedRef.current = drawerPinned;
  }, [drawerOpen, drawerPinned]);

  const clearNavTimer = useCallback(() => {
    if (navCloseTimerRef.current) {
      clearTimeout(navCloseTimerRef.current);
      navCloseTimerRef.current = null;
    }
  }, []);

  const setDrawer = useCallback(
    (open: boolean, pinned = false) => {
      clearNavTimer();
      navOpenRef.current = open;
      navPinnedRef.current = open ? pinned : false;
      setDrawerOpen(open);
      setDrawerPinned(open ? pinned : false);
    },
    [clearNavTimer],
  );

  const scheduleNavClose = useCallback(() => {
    if (navPinnedRef.current) return;
    clearNavTimer();
    navCloseTimerRef.current = setTimeout(() => {
      if (!navPinnedRef.current) {
        setDrawer(false, false);
      }
    }, 280);
  }, [clearNavTimer, setDrawer]);

  // --- Imperfect Yellow Pencil Circle Geometry & Animation ---
  const cancelCalmTimers = useCallback(() => {
    if (calmRafRef.current !== null) {
      cancelAnimationFrame(calmRafRef.current);
      calmRafRef.current = null;
    }
    if (calmStartTimerRef.current) {
      clearTimeout(calmStartTimerRef.current);
      calmStartTimerRef.current = null;
    }
    if (calmFadeTimerRef.current) {
      clearTimeout(calmFadeTimerRef.current);
      calmFadeTimerRef.current = null;
    }
  }, []);

  const syncCalmOvalGeometry = useCallback(() => {
    const svg = calmOvalSvgRef.current;
    const path = calmOvalPathRef.current;
    const pencil = calmPencilRef.current;
    if (!svg || !path) return;
    const word = svg.parentElement;
    if (!word) return;
    const rect = word.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const w = Math.max(160, Math.round(rect.width * 1.28));
    const h = Math.max(76, Math.round(rect.height * 1.5));
    const padX = Math.max(10, Math.round(w * 0.045));
    const padY = Math.max(10, Math.round(h * 0.1));
    const cx = w * 0.5;
    const cy = h * 0.52;
    const rx = (w - padX * 2) * 0.5;
    const ry = (h - padY * 2) * 0.5;

    const pts: Array<[number, number]> = [];
    const steps = 28;
    const totalDeg = 394;
    const startDeg = -108;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const deg = startDeg + frac * totalDeg;
      const rad = (deg * Math.PI) / 180;
      const wobbleR =
        1 +
        0.028 * Math.sin(rad * 2.0 + 0.4) -
        0.022 * Math.cos(rad * 3.0 - 0.6) +
        0.014 * Math.sin(rad * 1.0 + 1.2);
      const tailLift = frac > 0.85 ? -((frac - 0.85) / 0.15) * (ry * 0.09) : 0;
      const tiltY = Math.cos(rad) * (ry * -0.045);
      const x = cx + Math.cos(rad) * rx * wobbleR;
      const y = cy + Math.sin(rad) * ry * wobbleR + tiltY + tailLift;
      pts.push([x, y]);
    }

    let pathD = `M${pts[0]![0].toFixed(1)} ${pts[0]![1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)]!;
      const p1 = pts[i]!;
      const p2 = pts[i + 1]!;
      const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      pathD += ` C${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', pathD);
    path.style.strokeWidth = `${Math.max(3.6, Math.min(5.5, h * 0.042)).toFixed(2)}px`;
    if (pencil && pts.length) {
      const scale = Math.max(0.75, Math.min(1.15, h / 120));
      pencil.setAttribute('data-scale', scale.toFixed(2));
    }
  }, []);

  const finishCalmOval = useCallback((pt?: DOMPoint) => {
    const path = calmOvalPathRef.current;
    const pencil = calmPencilRef.current;
    if (!path || !pencil) return;
    // Clear dasharray completely so rounding or resize can NEVER leave a gap
    path.style.strokeDasharray = 'none';
    path.style.strokeDashoffset = '0';
    const pScale = parseFloat(pencil.getAttribute('data-scale') || '1');
    calmFadeTimerRef.current = setTimeout(() => {
      pencil.style.transition = 'opacity 0.32s ease, transform 0.36s var(--spring)';
      pencil.setAttribute('opacity', '0');
      if (pt) {
        pencil.setAttribute(
          'transform',
          `translate(${pt.x.toFixed(1)}, ${(pt.y - 14).toFixed(1)}) scale(${pScale})`,
        );
      }
    }, 120);
  }, []);

  const playCalmOval = useCallback(
    (delayMs: number) => {
      const path = calmOvalPathRef.current;
      const pencil = calmPencilRef.current;
      if (!path || !pencil) return;
      cancelCalmTimers();
      syncCalmOvalGeometry();

      if (isReducedMotion()) {
        path.style.strokeDasharray = 'none';
        path.style.strokeDashoffset = '0';
        pencil.setAttribute('opacity', '0');
        return;
      }

      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len + 4}`;
      path.style.strokeDashoffset = `${len + 4}`;
      pencil.style.transition = 'none';
      pencil.setAttribute('opacity', '0');

      const startAt = () => {
        syncCalmOvalGeometry();
        const freshLen = path.getTotalLength();
        path.style.strokeDasharray = `${freshLen + 4}`;
        const duration = 980;
        const t0 = performance.now();
        const pScale = parseFloat(pencil.getAttribute('data-scale') || '1');
        pencil.setAttribute('opacity', '1');

        const frame = (now: number) => {
          const p = clamp01((now - t0) / duration);
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const drawn = freshLen * eased;
          path.style.strokeDashoffset = `${Math.max(0, freshLen + 4 - drawn).toFixed(1)}`;
          const pt = path.getPointAtLength(Math.min(freshLen, drawn));
          pencil.setAttribute(
            'transform',
            `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) scale(${pScale})`,
          );

          if (p < 1) {
            calmRafRef.current = requestAnimationFrame(frame);
          } else {
            calmRafRef.current = null;
            finishCalmOval(pt);
          }
        };
        calmRafRef.current = requestAnimationFrame(frame);
      };

      if (delayMs > 0) {
        calmStartTimerRef.current = setTimeout(startAt, delayMs);
      } else {
        startAt();
      }
    },
    [cancelCalmTimers, finishCalmOval, syncCalmOvalGeometry],
  );

  // --- Debounced GPU Line-Wipe Transitions (Theme, Language & Open App) ---
  const runLineWipe = useCallback(
    (kind: 'theme' | 'lang' | 'app', nextVal: string, swapFn: () => void) => {
      if (isReducedMotion()) {
        swapFn();
        return;
      }
      if (isWipingRef.current) return;
      const overlay = wipeOverlayRef.current;
      const panel = wipePanelRef.current;
      const chip = wipeChipRef.current;
      if (!overlay || !panel || !chip) {
        swapFn();
        return;
      }

      isWipingRef.current = true;
      const isHorizontalSwipe = kind === 'theme' || kind === 'app';
      const isDarkTarget = kind === 'theme' ? nextVal === 'dark' : theme === 'dark';

      overlay.style.setProperty(
        '--wipe-bg',
        kind === 'app'
          ? isDarkTarget
            ? '#1F1B1A'
            : '#FFF8F0'
          : kind === 'theme'
            ? isDarkTarget
              ? '#1F1B1A'
              : '#FFF8F0'
            : isDarkTarget
              ? '#2E221F'
              : '#FDEFE9',
      );
      overlay.style.setProperty('--wipe-ink', '#FFF8F0');
      chip.textContent =
        kind === 'app'
          ? nextVal
          : kind === 'theme'
            ? nextVal === 'dark'
              ? 'DARK'
              : 'LIGHT'
            : nextVal.toUpperCase();

      overlay.classList.remove('mode-theme', 'mode-lang', 'show-chip');
      overlay.classList.add(isHorizontalSwipe ? 'mode-theme' : 'mode-lang', 'active');

      const startT = isHorizontalSwipe ? 'translate3d(-102%, 0, 0)' : 'translate3d(0, -102%, 0)';
      const endT = isHorizontalSwipe ? 'translate3d(102%, 0, 0)' : 'translate3d(0, 102%, 0)';

      panel.style.transition = 'none';
      panel.style.transform = startT;
      void panel.offsetWidth;

      // Phase 1: sweep line & veil in
      panel.style.transition = 'transform 0.31s cubic-bezier(0.76, 0, 0.24, 1)';
      panel.style.transform = 'translate3d(0, 0, 0)';

      const t1 = setTimeout(() => overlay.classList.add('show-chip'), 70);
      const t2 = setTimeout(() => {
        swapFn();
        overlay.classList.remove('show-chip');
        // Phase 2: sweep cleanly out opposite edge
        panel.style.transition = 'transform 0.34s cubic-bezier(0.76, 0, 0.24, 1)';
        panel.style.transform = endT;

        const t3 = setTimeout(() => {
          overlay.classList.remove('active', 'mode-theme', 'mode-lang');
          panel.style.transition = 'none';
          panel.style.transform = startT;
          isWipingRef.current = false;
        }, 360);
        wipeTimersRef.current.push(t3);
      }, 320);

      wipeTimersRef.current.push(t1, t2);
    },
    [theme],
  );

  const handleToggleTheme = useCallback(() => {
    const next: 'light' | 'dark' = theme === 'light' ? 'dark' : 'light';
    runLineWipe('theme', next, () => onThemeChange(next));
  }, [theme, onThemeChange, runLineWipe]);

  const handleSwitchLang = useCallback(
    (next: LandingLang) => {
      if (next === lang) return;
      runLineWipe('lang', next, () => {
        onLangChange(next);
        setTimeout(() => playCalmOval(180), 40);
      });
    },
    [lang, onLangChange, playCalmOval, runLineWipe],
  );

  // Re-sync oval geometry after language change or font load
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      syncCalmOvalGeometry();
      const path = calmOvalPathRef.current;
      const pencil = calmPencilRef.current;
      if (path && (isReducedMotion() || (pencil && pencil.getAttribute('opacity') === '0' && calmRafRef.current === null && !calmStartTimerRef.current))) {
        path.style.strokeDasharray = 'none';
        path.style.strokeDashoffset = '0';
      }
    });
    return () => cancelAnimationFrame(id);
  }, [lang, syncCalmOvalGeometry]);

  // --- Standalone Whiteboard Card Replay (~45% slower, ~3.7s total) ---
  const clearWbAnimation = useCallback(() => {
    wbTimersRef.current.forEach(clearTimeout);
    wbTimersRef.current = [];
    wbRafsRef.current.forEach(cancelAnimationFrame);
    wbRafsRef.current = [];
  }, []);

  const playCardBoard = useCallback(() => {
    clearWbAnimation();
    const g = wbGroundRef.current;
    const b = wbBoxRef.current;
    const s = wbShaftRef.current;
    const h = wbHeadRef.current;
    const l = wbEqLineRef.current;
    const m = wbLabelMRef.current;
    const f = wbLabelFRef.current;
    const eq = wbEqRef.current;
    const p = wbPencilRef.current;
    if (!g || !b || !s || !h || !l || !m || !f || !eq || !p) return;

    const prepPath = (el: SVGPathElement) => {
      const len = el.getTotalLength();
      el.style.strokeDasharray = `${len}`;
      el.style.strokeDashoffset = `${len}`;
      return len;
    };

    [g, b, s, h, l].forEach(prepPath);
    [m, f, eq].forEach((el) => {
      el.style.transition = 'none';
      el.setAttribute('opacity', '0');
    });

    if (isReducedMotion()) {
      [g, b, s, h, l].forEach((el) => {
        el.style.strokeDashoffset = '0';
      });
      [m, f, eq].forEach((el) => el.setAttribute('opacity', '1'));
      p.setAttribute('opacity', '0');
      return;
    }

    const animPath = (el: SVGPathElement, delay: number, dur: number) => {
      wbTimersRef.current.push(
        setTimeout(() => {
          const len = el.getTotalLength();
          const t0 = performance.now();
          p.setAttribute('opacity', '1');
          const step = (now: number) => {
            const prog = clamp01((now - t0) / dur);
            const e = prog < 0.5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
            el.style.strokeDashoffset = `${len * (1 - e)}`;
            const pt = el.getPointAtLength(len * e);
            p.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
            if (prog < 1) {
              wbRafsRef.current.push(requestAnimationFrame(step));
            }
          };
          wbRafsRef.current.push(requestAnimationFrame(step));
        }, delay),
      );
    };

    const fadeTxt = (el: SVGTextElement, delay: number) => {
      wbTimersRef.current.push(
        setTimeout(() => {
          el.style.transition = 'opacity 0.3s ease';
          el.setAttribute('opacity', '1');
        }, delay),
      );
    };

    animPath(g, 80, 560);
    animPath(b, 700, 920);
    fadeTxt(m, 1580);
    animPath(s, 1700, 520);
    animPath(h, 2240, 320);
    fadeTxt(f, 2540);
    fadeTxt(eq, 2760);
    animPath(l, 2940, 580);
    wbTimersRef.current.push(setTimeout(() => p.setAttribute('opacity', '0'), 3720));
  }, [clearWbAnimation]);

  // --- Boot Sequence (Curtain Intro <= 0.8s + Pencil Circle + Blink Loop) ---
  useEffect(() => {
    syncCalmOvalGeometry();
    const path = calmOvalPathRef.current;
    if (path) {
      if (isReducedMotion()) {
        path.style.strokeDasharray = 'none';
        path.style.strokeDashoffset = '0';
      } else {
        const ovalLen = path.getTotalLength();
        path.style.strokeDasharray = `${ovalLen + 4}`;
        path.style.strokeDashoffset = `${ovalLen + 4}`;
      }
    }

    let bootTimer: ReturnType<typeof setTimeout> | null = null;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let blinkTimer: ReturnType<typeof setTimeout> | null = null;
    let blinkOffTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleBlink = () => {
      blinkTimer = setTimeout(() => {
        if (!isReducedMotion()) {
          miloEyesRef.current?.classList.add('mascot-blink');
          soraEyesRef.current?.classList.add('mascot-blink');
          blinkOffTimer = setTimeout(() => {
            miloEyesRef.current?.classList.remove('mascot-blink');
            soraEyesRef.current?.classList.remove('mascot-blink');
          }, 150);
        }
        scheduleBlink();
      }, 2600 + Math.random() * 2400);
    };

    if (isReducedMotion()) {
      setCurtainDone(true);
      setHeroReady(true);
      setHeroSettled(true);
    } else {
      bootTimer = setTimeout(() => {
        setCurtainDone(true);
        setHeroReady(true);
        playCalmOval(420);
        settleTimer = setTimeout(() => setHeroSettled(true), 980);
        scheduleBlink();
      }, 460);
    }

    // Re-sync oval when webfonts finish loading
    let fontCancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!fontCancelled) {
          syncCalmOvalGeometry();
          if (calmOvalPathRef.current && calmRafRef.current === null && !calmStartTimerRef.current) {
            calmOvalPathRef.current.style.strokeDasharray = 'none';
            calmOvalPathRef.current.style.strokeDashoffset = '0';
          }
        }
      });
    }

    return () => {
      fontCancelled = true;
      if (bootTimer) clearTimeout(bootTimer);
      if (settleTimer) clearTimeout(settleTimer);
      if (blinkTimer) clearTimeout(blinkTimer);
      if (blinkOffTimer) clearTimeout(blinkOffTimer);
      cancelCalmTimers();
      clearWbAnimation();
      clearNavTimer();
      wipeTimersRef.current.forEach(clearTimeout);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [cancelCalmTimers, clearNavTimer, clearWbAnimation, playCalmOval, syncCalmOvalGeometry]);

  // --- Smooth Damped rAF Scroll Choreography + Cursor + Eye Tracking ---
  useEffect(() => {
    const scPaths = {
      ground: scGroundRef.current,
      box: scBoxRef.current,
      shaft: scShaftRef.current,
      head: scHeadRef.current,
      eqLine: scEqLineRef.current,
    };

    const scLens = {
      ground: scPaths.ground ? scPaths.ground.getTotalLength() : 280,
      box: scPaths.box ? scPaths.box.getTotalLength() : 270,
      shaft: scPaths.shaft ? scPaths.shaft.getTotalLength() : 98,
      head: scPaths.head ? scPaths.head.getTotalLength() : 42,
      eqLine: scPaths.eqLine ? scPaths.eqLine.getTotalLength() : 126,
    };

    (Object.keys(scPaths) as Array<keyof typeof scPaths>).forEach((k) => {
      const el = scPaths[k];
      if (el) {
        const l = scLens[k];
        el.style.strokeDasharray = `${l}`;
        el.style.strokeDashoffset = `${l}`;
      }
    });

    const toolsUl = toolsUnderlineRef.current;
    const toolsUlLen = toolsUl ? toolsUl.getTotalLength() : 280;
    if (toolsUl) {
      toolsUl.style.strokeDasharray = `${toolsUlLen}`;
      toolsUl.style.strokeDashoffset = `${toolsUlLen}`;
    }

    const faqUl = faqUnderlineRef.current;
    const faqUlLen = faqUl ? faqUl.getTotalLength() : 120;
    if (faqUl) {
      faqUl.style.strokeDasharray = `${faqUlLen}`;
      faqUl.style.strokeDashoffset = `${faqUlLen}`;
    }

    const scrubPath = (el: SVGPathElement | null, len: number, p: number) => {
      const clamped = clamp01(p);
      if (el) {
        el.style.strokeDashoffset = `${(len * (1 - clamped)).toFixed(1)}`;
      }
      return clamped;
    };

    const hasFinePointer =
      typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

    let cx = -100;
    let cy = -100;
    let tx = -100;
    let ty = -100;

    const handleMouseMove = (e: MouseEvent) => {
      const reduced = isReducedMotion();
      if (hasFinePointer && !reduced && cursorElRef.current && cursorLabelRef.current) {
        tx = e.clientX;
        ty = e.clientY;
        cursorElRef.current.style.opacity = '1';
        const target = (e.target as HTMLElement | null)?.closest('[data-cursor]');
        if (target) {
          cursorLabelRef.current.textContent = target.getAttribute('data-cursor') || '';
          cursorElRef.current.classList.add('labeled');
        } else {
          cursorLabelRef.current.textContent = '';
          cursorElRef.current.classList.remove('labeled');
        }
      }

      if (!reduced) {
        [
          { group: miloEyesRef.current, baseY: 110 },
          { group: soraEyesRef.current, baseY: 106 },
        ].forEach(({ group, baseY }) => {
          if (!group) return;
          const r = group.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 360));
          const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 360));
          group.querySelectorAll('.pupil').forEach((p, i) => {
            p.setAttribute('cx', ((i === 0 ? 88 : 132) + dx * 4.2).toFixed(1));
            p.setAttribute('cy', (baseY + dy * 3.8).toFixed(1));
          });
          group.querySelectorAll('.shine').forEach((sh, i) => {
            sh.setAttribute('cx', ((i === 0 ? 91 : 135) + dx * 4.2).toFixed(1));
            sh.setAttribute('cy', (baseY - 4 + dy * 3.8).toFixed(1));
          });
        });
      }
    };

    const handleMouseLeave = () => {
      if (cursorElRef.current) {
        cursorElRef.current.style.opacity = '0';
      }
    };

    let ribOffset1 = 0;
    let ribOffset2 = -320;
    let rawScrollVel = 0;
    let smoothScrollVel = 0;
    let lastScrollY = window.scrollY || 0;
    let lastScrollTime = performance.now();
    let targetY = window.scrollY || 0;
    let smoothY = targetY;
    let smoothSp = 0;
    let smoothFp = 0;
    let smoothToolsUl = 0;
    let smoothFaqUl = 0;
    let lastBeat = -1;

    const onScrollUpdate = () => {
      const now = performance.now();
      targetY = window.scrollY || window.pageYOffset || 0;
      const dt = Math.max(16, now - lastScrollTime);
      const dy = targetY - lastScrollY;
      rawScrollVel = (dy / dt) * 16;
      lastScrollY = targetY;
      lastScrollTime = now;
    };

    const onResize = () => {
      onScrollUpdate();
      syncCalmOvalGeometry();
      const path = calmOvalPathRef.current;
      const pencil = calmPencilRef.current;
      if (path && pencil && pencil.getAttribute('opacity') === '0' && calmRafRef.current === null) {
        path.style.strokeDasharray = 'none';
        path.style.strokeDashoffset = '0';
      }
    };

    let rafId = 0;
    const animateFrame = () => {
      const vh = window.innerHeight;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const reduced = isReducedMotion();

      if (hasFinePointer && !reduced && cursorElRef.current) {
        cx += (tx - cx) * 0.22;
        cy += (ty - cy) * 0.22;
        cursorElRef.current.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }

      // Smooth damped scroll position & velocity
      const lerpMain = reduced ? 1 : 0.085;
      smoothY += (targetY - smoothY) * lerpMain;
      rawScrollVel *= 0.88;
      smoothScrollVel += (rawScrollVel - smoothScrollVel) * 0.08;

      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${clamp01(smoothY / maxScroll).toFixed(4)})`;
      }

      // Crossed velocity-reactive ticker ribbons with calm multiplier
      if (!reduced && ribTrack1Ref.current && ribTrack2Ref.current) {
        const half1 = Math.max(400, ribTrack1Ref.current.scrollWidth / 3);
        const half2 = Math.max(400, ribTrack2Ref.current.scrollWidth / 3);
        const gentleBoost = Math.max(-2.2, Math.min(2.2, smoothScrollVel * 0.045));
        ribOffset1 -= 0.52 + gentleBoost;
        ribOffset2 += 0.42 + gentleBoost * 0.8;
        if (ribOffset1 <= -half1) ribOffset1 += half1;
        if (ribOffset1 > 0) ribOffset1 -= half1;
        if (ribOffset2 >= 0) ribOffset2 -= half2;
        if (ribOffset2 < -half2) ribOffset2 += half2;
        ribTrack1Ref.current.style.transform = `translate3d(${ribOffset1.toFixed(1)}px, 0, 0)`;
        ribTrack2Ref.current.style.transform = `translate3d(${ribOffset2.toFixed(1)}px, 0, 0)`;
      }

      // Hero Milo subtle damped parallax & velocity tilt
      if (!reduced && smoothY < vh * 1.25 && mascotVelocityRef.current) {
        const tilt = Math.max(-6, Math.min(6, smoothScrollVel * 0.16));
        const sy = Math.max(0.96, Math.min(1.03, 1 - Math.abs(smoothScrollVel) * 0.001));
        mascotVelocityRef.current.style.transform = `translate3d(0, ${(smoothY * -0.075).toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
      }

      // Scroll-drawn hand underlines
      if (toolsUl) {
        const ulTarget = reduced
          ? 1
          : clamp01((vh * 0.86 - toolsUl.getBoundingClientRect().top) / (vh * 0.34));
        smoothToolsUl += (ulTarget - smoothToolsUl) * (reduced ? 1 : 0.095);
        scrubPath(toolsUl, toolsUlLen, smoothToolsUl);
      }
      if (faqUl) {
        const fUlTarget = reduced
          ? 1
          : clamp01((vh * 0.86 - faqUl.getBoundingClientRect().top) / (vh * 0.34));
        smoothFaqUl += (fUlTarget - smoothFaqUl) * (reduced ? 1 : 0.095);
        scrubPath(faqUl, faqUlLen, smoothFaqUl);
      }

      // Sticky 3-beat teaching stage
      if (storySectionRef.current) {
        const sRect = storySectionRef.current.getBoundingClientRect();
        const sRange = Math.max(1, sRect.height - vh);
        const targetSp = reduced ? 0.56 : clamp01(-sRect.top / sRange);
        smoothSp += (targetSp - smoothSp) * (reduced ? 1 : 0.075);
        const sp = smoothSp;

        if (storyMeterFillRef.current) {
          storyMeterFillRef.current.style.transform = `scaleX(${sp.toFixed(4)})`;
        }
        if (storyPctRef.current) {
          storyPctRef.current.textContent = `${Math.round(sp * 100)}%`;
        }

        const nextBeat = sp < 0.24 ? 0 : sp < 0.74 ? 1 : 2;
        if (nextBeat !== lastBeat) {
          lastBeat = nextBeat;
          setActiveBeat(nextBeat);
        }

        // Beat 1: Tutor
        const b1Raw = sp < 0.17 ? 1 : clamp01(1 - (sp - 0.17) / 0.09);
        const b1Op = easeInOutCubic(b1Raw);
        if (beat1Ref.current) {
          beat1Ref.current.style.opacity = b1Op.toFixed(3);
          beat1Ref.current.style.transform = `translate3d(0, ${((1 - b1Op) * -22).toFixed(1)}px, 0) scale(${(0.96 + b1Op * 0.04).toFixed(3)})`;
        }

        // Beat 2: Whiteboard (~54% runway: 0.21 -> 0.77, draw 0.26 -> 0.58, hold 0.58 -> 0.70)
        const b2In = easeInOutCubic(clamp01((sp - 0.21) / 0.08));
        const b2Out = sp > 0.7 ? easeInOutCubic(clamp01(1 - (sp - 0.7) / 0.08)) : 1;
        const b2Op = Math.min(b2In, b2Out);
        if (beat2Ref.current) {
          beat2Ref.current.style.opacity = b2Op.toFixed(3);
          beat2Ref.current.style.transform = `translate3d(0, ${((1 - b2In) * 24 - (1 - b2Out) * 20).toFixed(1)}px, 0)`;
        }

        const drawP = clamp01((sp - 0.26) / 0.32);
        const pGround = scrubPath(scPaths.ground, scLens.ground, drawP / 0.2);
        const pBox = scrubPath(scPaths.box, scLens.box, (drawP - 0.18) / 0.28);
        const pShaft = scrubPath(scPaths.shaft, scLens.shaft, (drawP - 0.44) / 0.22);
        const pHead = scrubPath(scPaths.head, scLens.head, (drawP - 0.64) / 0.14);
        const pEqLine = scrubPath(scPaths.eqLine, scLens.eqLine, (drawP - 0.78) / 0.22);

        if (scLabelMRef.current) {
          scLabelMRef.current.style.opacity = easeInOutCubic(clamp01((drawP - 0.38) / 0.14)).toFixed(2);
        }
        if (scLabelFRef.current) {
          scLabelFRef.current.style.opacity = easeInOutCubic(clamp01((drawP - 0.66) / 0.14)).toFixed(2);
        }
        if (scEqRef.current) {
          scEqRef.current.style.opacity = easeInOutCubic(clamp01((drawP - 0.72) / 0.14)).toFixed(2);
        }

        let activeEl: SVGPathElement | null = null;
        let activeLen = 0;
        let activeVal = 0;
        if (drawP > 0 && drawP < 0.2) {
          activeEl = scPaths.ground;
          activeLen = scLens.ground;
          activeVal = pGround;
        } else if (drawP >= 0.2 && drawP < 0.46) {
          activeEl = scPaths.box;
          activeLen = scLens.box;
          activeVal = pBox;
        } else if (drawP >= 0.46 && drawP < 0.66) {
          activeEl = scPaths.shaft;
          activeLen = scLens.shaft;
          activeVal = pShaft;
        } else if (drawP >= 0.66 && drawP < 0.78) {
          activeEl = scPaths.head;
          activeLen = scLens.head;
          activeVal = pHead;
        } else if (drawP >= 0.78 && drawP < 0.99) {
          activeEl = scPaths.eqLine;
          activeLen = scLens.eqLine;
          activeVal = pEqLine;
        }

        if (scPencilRef.current) {
          if (activeEl) {
            const pt = activeEl.getPointAtLength(activeLen * activeVal);
            scPencilRef.current.setAttribute('opacity', '1');
            scPencilRef.current.setAttribute(
              'transform',
              `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`,
            );
          } else {
            scPencilRef.current.setAttribute('opacity', '0');
          }
        }

        // Beat 3: Probe-LEK + Ink Thud Stamp
        const b3In = easeInOutCubic(clamp01((sp - 0.73) / 0.08));
        if (beat3Ref.current) {
          beat3Ref.current.style.opacity = b3In.toFixed(3);
          beat3Ref.current.style.transform = `translate3d(0, ${((1 - b3In) * 26).toFixed(1)}px, 0) rotate(${((1 - b3In) * -2.5).toFixed(2)}deg)`;
        }

        tick1Ref.current?.classList.toggle('in', sp >= 0.8);
        tick2Ref.current?.classList.toggle('in', sp >= 0.84);
        tick3Ref.current?.classList.toggle('in', sp >= 0.88);

        if (scrubStampRef.current) {
          const stP = clamp01((sp - 0.86) / 0.1);
          const stEased = 1 - Math.pow(1 - stP, 3);
          const stScale = stP === 0 ? 2.2 : 2.2 - 1.2 * stEased;
          const stRot = -20 + stEased * 12;
          scrubStampRef.current.style.opacity = stP.toFixed(2);
          scrubStampRef.current.style.transform = `scale(${stScale.toFixed(3)}) rotate(${stRot.toFixed(1)}deg)`;
        }
      }

      // Giant coral footer wordmark staggered rise & Milo peek
      if (coralFooterRef.current) {
        const fRect = coralFooterRef.current.getBoundingClientRect();
        const targetFp = reduced ? 1 : clamp01((vh - fRect.top) / (fRect.height * 0.82));
        smoothFp += (targetFp - smoothFp) * (reduced ? 1 : 0.09);

        fwLetterRefs.current.forEach((letter, idx) => {
          if (!letter) return;
          const lp = clamp01((smoothFp - idx * 0.075) / 0.54);
          const eased = 1 - Math.pow(1 - lp, 3);
          const ly = 54 - eased * 54;
          const sy = 0.78 + eased * 0.22;
          letter.style.transform = `translate3d(0, ${ly.toFixed(1)}%, 0) scaleY(${sy.toFixed(3)})`;
        });
        if (footerMascotRef.current) {
          const mEased = 1 - Math.pow(1 - clamp01((smoothFp - 0.26) / 0.56), 3);
          footerMascotRef.current.style.transform = `translate3d(0, ${(82 - mEased * 82).toFixed(1)}px, 0) rotate(${(8 - mEased * 8).toFixed(1)}deg)`;
        }
      }

      rafId = requestAnimationFrame(animateFrame);
    };

    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('scroll', onScrollUpdate, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    onScrollUpdate();
    rafId = requestAnimationFrame(animateFrame);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('scroll', onScrollUpdate);
      window.removeEventListener('resize', onResize);
    };
  }, [syncCalmOvalGeometry]);

  // --- Reveal Observer & Whiteboard Auto-Play Observer ---
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (!('IntersectionObserver' in window)) {
      root.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
      playCardBoard();
      return;
    }

    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) en.target.classList.add('visible');
        });
      },
      { threshold: 0.14 },
    );
    root.querySelectorAll('.reveal').forEach((el) => revObs.observe(el));

    let wbVisible = false;
    let wbEnterTimer: ReturnType<typeof setTimeout> | null = null;
    const wbObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting && !wbVisible) {
            wbVisible = true;
            wbEnterTimer = setTimeout(playCardBoard, 180);
          } else if (!en.isIntersecting) {
            wbVisible = false;
          }
        });
      },
      { threshold: 0.35 },
    );
    if (wbCardRef.current) wbObs.observe(wbCardRef.current);

    return () => {
      revObs.disconnect();
      wbObs.disconnect();
      if (wbEnterTimer) clearTimeout(wbEnterTimer);
    };
  }, [playCardBoard]);

  // --- Escape key closes modal & side drawer ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAuthOpen(false);
        setDrawer(false, false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [setDrawer]);

  // --- Interaction Handlers ---
  const openAuthModal = useCallback(
    (tab: AuthTab) => {
      setDrawer(false, false);
      setAuthTab(tab);
      setModalFeedback(null);
      setAuthOpen(true);
    },
    [setDrawer],
  );

  const handleOpenAppClick = useCallback(() => {
    setDrawer(false, false);
    setAuthOpen(false);
    runLineWipe('app', 'ZENO', () => {
      onOpenApp();
    });
  }, [onOpenApp, runLineWipe, setDrawer]);

  const handleGoogleAuth = useCallback(async () => {
    if (authBusy) return;
    if (!onSignInGoogle) {
      setModalFeedback({ text: d.toastGoogleAuth });
      showToast(d.toastGoogleAuth);
      return;
    }
    setAuthBusy(true);
    setModalFeedback(null);
    try {
      const res = await onSignInGoogle();
      if (res.ok) {
        setModalFeedback({ text: d.toastSignIn });
        showToast(d.toastSignIn);
        setAuthOpen(false);
        onOpenApp();
      } else if (res.error) {
        setModalFeedback({ text: res.error, isError: true });
      }
    } finally {
      setAuthBusy(false);
    }
  }, [authBusy, d.toastGoogleAuth, d.toastSignIn, onOpenApp, onSignInGoogle, showToast]);

  const handleAuthSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (authBusy) return;
      if (!authEmail.trim() || !authPassword) {
        setModalFeedback({ text: d.authMissingFields, isError: true });
        return;
      }

      if (authTab === 'signup') {
        if (!onSignUpEmail) {
          setModalFeedback({ text: d.toastSignUp });
          showToast(d.toastSignUp);
          return;
        }
        setAuthBusy(true);
        setModalFeedback(null);
        try {
          const res = await onSignUpEmail(authEmail.trim(), authPassword, authName.trim());
          if (res.ok) {
            setModalFeedback({ text: d.toastSignUp });
            showToast(d.toastSignUp);
            setAuthOpen(false);
            onOpenApp();
          } else if (res.error) {
            setModalFeedback({ text: res.error, isError: true });
          }
        } finally {
          setAuthBusy(false);
        }
      } else {
        if (!onSignInEmail) {
          setModalFeedback({ text: d.toastSignIn });
          showToast(d.toastSignIn);
          return;
        }
        setAuthBusy(true);
        setModalFeedback(null);
        try {
          const res = await onSignInEmail(authEmail.trim(), authPassword);
          if (res.ok) {
            setModalFeedback({ text: d.toastSignIn });
            showToast(d.toastSignIn);
            setAuthOpen(false);
            onOpenApp();
          } else if (res.error) {
            setModalFeedback({ text: res.error, isError: true });
          }
        } finally {
          setAuthBusy(false);
        }
      }
    },
    [
      authBusy,
      authEmail,
      authName,
      authPassword,
      authTab,
      d.authMissingFields,
      d.toastSignIn,
      d.toastSignUp,
      onOpenApp,
      onSignInEmail,
      onSignUpEmail,
      showToast,
    ],
  );

  const handleBeatJump = useCallback((beatIdx: number) => {
    const section = storySectionRef.current;
    if (!section) return;
    const top = section.offsetTop;
    const range = Math.max(1, section.offsetHeight - window.innerHeight);
    const frac = beatIdx === 0 ? 0.05 : beatIdx === 1 ? 0.62 : 0.95;
    window.scrollTo({ top: top + range * frac, behavior: 'smooth' });
  }, []);

  const handleSelectTerm = useCallback(
    (term: TutorTerm) => {
      if (activeTerm === term && popoverOpen) {
        setPopoverOpen(false);
        return;
      }
      setActiveTerm(term);
      setPopoverOpen(true);
    },
    [activeTerm, popoverOpen],
  );

  const handleCopyFormula = useCallback(() => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText('F = m · a').catch(() => {});
    }
    showToast(d.toastCopied);
  }, [d.toastCopied, showToast]);

  const handleReplayClick = useCallback(() => {
    setReplaySpinning(false);
    requestAnimationFrame(() => {
      setReplaySpinning(true);
      playCardBoard();
    });
  }, [playCardBoard]);

  const triggerMiloNod = useCallback(() => {
    if (isReducedMotion()) return;
    setMiloNodding(false);
    requestAnimationFrame(() => setMiloNodding(true));
  }, []);

  const triggerSoraNod = useCallback(() => {
    if (isReducedMotion()) return;
    setSoraNodding(false);
    requestAnimationFrame(() => setSoraNodding(true));
  }, []);

  // Theme-aware SVG ink tokens
  const svgInk = isDark ? '#FFF8F0' : '#292524';
  const svgMuted = isDark ? '#A89F96' : '#8C847C';
  const svgSage = isDark ? '#70C7B2' : '#3B7D6D';

  const coralRibbonItems = [...d.ribbonCoral, ...d.ribbonCoral, ...d.ribbonCoral];
  const darkRibbonItems = [...d.ribbonDark, ...d.ribbonDark, ...d.ribbonDark];

  return (
    <div
      ref={rootRef}
      data-theme={theme}
      className={[
        'zeno-landing',
        heroReady ? 'hero-ready' : '',
        heroSettled ? 'hero-settled' : '',
        drawerOpen ? 'side-nav-open' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Tactile Print Paper Grain (~3.2% opacity) */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Snappy <=0.8s Curtain Intro */}
      <div className={`curtain-intro${curtainDone ? ' done' : ''}`} aria-hidden="true">
        <svg width="78" height="78" viewBox="0 0 24 24" fill="none">
          <path
            className="curtain-z-path"
            d="M5 6H19L5 18H19"
            stroke="#FFF8F0"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Editorial Line-Wipe Overlay for Theme & Language Switches */}
      <div className="wipe-overlay" ref={wipeOverlayRef} aria-hidden="true">
        <div className="wipe-panel" ref={wipePanelRef}>
          <span className="wipe-chip" ref={wipeChipRef} />
        </div>
      </div>

      {/* Hairline Top Progress Rail */}
      <div className="progress-rail" aria-hidden="true">
        <div className="progress-fill" ref={progressFillRef} />
      </div>

      {/* Custom Tactile Desktop Cursor */}
      <div className="zeno-cursor" ref={cursorElRef} aria-hidden="true">
        <div className="zeno-cursor-inner" ref={cursorLabelRef} />
      </div>

      {/* Minimal Top-Left Brand Mark (No Top Bar) */}
      <a href="#top" className="corner-brand" data-cursor="TOP" aria-label="Zeno home">
        <span className="brand-mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M5.5 6.5H18.5L5.5 17.5H18.5"
              stroke="#FFF8F0"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span>Zeno</span>
      </a>

      {/* Invisible Right-Edge Hover Sensor (Desktop) */}
      <div
        className="edge-hover-zone"
        aria-hidden="true"
        onMouseEnter={() => {
          clearNavTimer();
          if (!navOpenRef.current) setDrawer(true, false);
        }}
        onMouseLeave={scheduleNavClose}
      />

      {/* Fixed Top-Right 3-Line Menu Toggle */}
      <button
        type="button"
        className="edge-menu-btn"
        aria-label="Toggle menu"
        aria-expanded={drawerOpen}
        aria-controls="zenoSideNav"
        onClick={() => {
          if (drawerOpen && drawerPinned) {
            setDrawer(false, false);
          } else {
            setDrawer(true, true);
          }
        }}
      >
        <span className="bar" />
        <span className="bar" />
        <span className="bar" />
      </button>

      {/* Right-Side Slide-Out Navigation Drawer */}
      <aside
        id="zenoSideNav"
        className={`side-nav${drawerOpen ? ' open' : ''}${drawerPinned ? ' pinned' : ''}`}
        aria-hidden={!drawerOpen}
        aria-label="Site navigation"
      >
        <div className="side-nav-backdrop" onClick={() => setDrawer(false, false)} />
        <div
          className="side-nav-panel"
          onMouseEnter={clearNavTimer}
          onMouseLeave={scheduleNavClose}
        >
          <div>
            <div className="side-nav-head">
              <span className="side-nav-kicker">{d.sideNavLabel}</span>
              <span className="side-nav-hint">{d.sideNavHint}</span>
            </div>

            <nav className="side-nav-links" aria-label="Section links">
              <a
                href="#how-it-teaches"
                className="side-nav-link"
                onClick={() => setDrawer(false, false)}
              >
                <span>{d.navStory}</span>
                <span className="arrow" aria-hidden="true">
                  &#8594;
                </span>
              </a>
              <a
                href="#features"
                className="side-nav-link"
                onClick={() => setDrawer(false, false)}
              >
                <span>{d.navFeatures}</span>
                <span className="arrow" aria-hidden="true">
                  &#8594;
                </span>
              </a>
              <a
                href="#plans"
                className="side-nav-link"
                onClick={() => setDrawer(false, false)}
              >
                <span>{d.navPlans}</span>
                <span className="arrow" aria-hidden="true">
                  &#8594;
                </span>
              </a>
              <a href="#faq" className="side-nav-link" onClick={() => setDrawer(false, false)}>
                <span>{d.navFaq}</span>
                <span className="arrow" aria-hidden="true">
                  &#8594;
                </span>
              </a>
            </nav>
          </div>

          <div className="side-nav-foot">
            <div className="side-nav-controls">
              <div className="lang-pill" role="group" aria-label="Language switch">
                <button
                  type="button"
                  className={`lang-btn${lang === 'en' ? ' active' : ''}`}
                  onClick={() => handleSwitchLang('en')}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={`lang-btn${lang === 'de' ? ' active' : ''}`}
                  onClick={() => handleSwitchLang('de')}
                >
                  DE
                </button>
              </div>

              <button
                type="button"
                className="icon-btn"
                aria-label="Toggle dark mode"
                data-cursor="MODE"
                onClick={handleToggleTheme}
              >
                {!isDark ? (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                ) : (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                  </svg>
                )}
              </button>
            </div>

            <button
              type="button"
              className="btn btn-coral"
              style={{ width: '100%' }}
              data-cursor="OPEN"
              onClick={handleOpenAppClick}
            >
              {d.btnOpenApp}
            </button>
            <div className="side-nav-auth-row">
              <button
                type="button"
                className="btn btn-paper btn-sm"
                style={{ width: '100%' }}
                onClick={() => openAuthModal('signin')}
              >
                {d.btnSignIn}
              </button>
              <button
                type="button"
                className="btn btn-paper btn-sm"
                style={{ width: '100%' }}
                onClick={() => openAuthModal('signup')}
              >
                {d.btnSignUp}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Editorial Asymmetric Hero */}
      <header className="hero" id="top">
        <div className="hero-notebook-lines" aria-hidden="true" />
        <div className="container hero-grid">
          <div>
            <div className="hero-stamp">
              <span className="hero-stamp-dot" />
              <span>{d.heroBadge}</span>
            </div>

            <h1 className="hero-title">
              <span className="line-mask">
                <span className="line-inner" style={{ transitionDelay: '0.08s' }}>
                  {d.heroPre ? <span>{d.heroPre} </span> : null}
                  <span className="circled-word">
                    <span>{d.heroCircled}</span>
                    <svg
                      ref={calmOvalSvgRef}
                      className="hand-oval-svg"
                      viewBox="0 0 260 120"
                      preserveAspectRatio="xMidYMid meet"
                      aria-hidden="true"
                    >
                      <path
                        ref={calmOvalPathRef}
                        className="hand-oval-path"
                        d="M108 16 C168 8, 232 18, 244 48 C255 76, 224 104, 160 108 C94 112, 30 104, 16 74 C4 48, 28 20, 76 14 C112 9, 144 12, 168 20"
                      />
                      <g
                        ref={calmPencilRef}
                        transform="translate(108, 16)"
                        opacity="0"
                        style={{ pointerEvents: 'none' }}
                      >
                        <g transform="rotate(-38)">
                          <path
                            d="M0 0 L10 -4.5 L10 4.5 Z"
                            fill="#FDE5B8"
                            stroke={svgInk}
                            strokeWidth="1.3"
                            strokeLinejoin="round"
                          />
                          <path d="M0 0 L3.6 -1.6 L3.6 1.6 Z" fill={svgInk} />
                          <rect
                            x="10"
                            y="-4.5"
                            width="32"
                            height="9"
                            rx="1"
                            fill="#F4B942"
                            stroke={svgInk}
                            strokeWidth="1.4"
                          />
                          <path
                            d="M10 -1.2 H42"
                            stroke="#FFF8F0"
                            strokeOpacity="0.55"
                            strokeWidth="1.2"
                          />
                          <rect
                            x="42"
                            y="-4.5"
                            width="5"
                            height="9"
                            fill="#EAE2D8"
                            stroke={svgInk}
                            strokeWidth="1.3"
                          />
                          <rect
                            x="47"
                            y="-4.2"
                            width="7"
                            height="8.4"
                            rx="2.5"
                            fill="#F06449"
                            stroke={svgInk}
                            strokeWidth="1.3"
                          />
                        </g>
                      </g>
                    </svg>
                  </span>
                </span>
              </span>
              <br />
              <span className="line-mask">
                <span className="line-inner" style={{ transitionDelay: '0.18s' }}>
                  {d.heroLine2}
                </span>
              </span>
              <br />
              <span className="line-mask">
                <span className="line-inner" style={{ transitionDelay: '0.28s' }}>
                  {d.heroLine3}
                </span>
              </span>
            </h1>

            <p className="hero-sub">{d.heroSub}</p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-coral btn-lg"
                data-cursor="OPEN"
                onClick={handleOpenAppClick}
                onMouseEnter={triggerMiloNod}
              >
                {d.btnOpenApp}
              </button>
              <button
                type="button"
                className="btn btn-paper btn-lg"
                data-cursor="JOIN"
                onClick={() => openAuthModal('signup')}
                onMouseEnter={triggerMiloNod}
              >
                {d.btnSignUp}
              </button>
              <button
                type="button"
                className="nav-text-btn"
                onClick={() => openAuthModal('signin')}
                onMouseEnter={triggerMiloNod}
              >
                {d.btnSignIn}
              </button>
            </div>
          </div>

          <div className="hero-aside">
            <div className="hero-sticky-note">
              <div className="tape-strip" aria-hidden="true" />
              <p>{d.stickyNote}</p>
            </div>

            <div className="mascot-stage">
              <div
                ref={mascotVelocityRef}
                className={`mascot-velocity-wrap${miloNodding ? ' mascot-nodding' : ''}`}
                onAnimationEnd={() => setMiloNodding(false)}
              >
                <div className="pal-callout milo-callout" aria-hidden="true">
                  <span className="pal-callout-name">Milo</span>
                  <svg width="46" height="36" viewBox="0 0 46 36" fill="none">
                    <path className="milo-arrow-path" d="M4 10 C18 8, 30 16, 40 28" />
                    <path className="milo-arrow-path" d="M31 28 L41 29 L39 19" />
                  </svg>
                </div>
                <button
                  type="button"
                  className="pal-figure milo"
                  data-cursor="MILO"
                  aria-label="Milo study buddy"
                  onClick={() => {
                    showToast(d.toastMiloHi);
                    triggerMiloNod();
                  }}
                >
                  <svg viewBox="0 0 220 212" width="100%" height="100%" fill="none" role="img" aria-label="Milo">
                    <ellipse cx="110" cy="196" rx="62" ry="10" fill="#292524" opacity="0.16" />
                    <rect x="44" y="54" width="132" height="134" rx="50" fill="#292524" />
                    <g transform="rotate(-11 110 56)">
                      <path
                        d="M50 66 C50 26, 170 26, 170 66 Z"
                        fill="#F06449"
                        stroke="#292524"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                      />
                      <path d="M110 30 L140 60 L110 64 Z" fill="#C94433" opacity="0.45" />
                      <rect
                        x="46"
                        y="58"
                        width="128"
                        height="18"
                        rx="9"
                        fill="#F06449"
                        stroke="#292524"
                        strokeWidth="2.6"
                      />
                      <path
                        d="M72 67 H148"
                        stroke="#FFF8F0"
                        strokeOpacity="0.35"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </g>
                    <ellipse cx="72" cy="128" rx="10" ry="5.5" fill="#F06449" opacity="0.8" />
                    <ellipse cx="148" cy="128" rx="10" ry="5.5" fill="#F06449" opacity="0.8" />
                    <g ref={miloEyesRef} className="pal-eyes">
                      <ellipse className="mascot-eye" cx="88" cy="110" rx="14" ry="15" fill="#FFF8F0" />
                      <ellipse className="mascot-eye" cx="132" cy="110" rx="14" ry="15" fill="#FFF8F0" />
                      <circle className="pupil" cx="90" cy="111" r="6.5" fill="#292524" />
                      <circle className="pupil" cx="134" cy="111" r="6.5" fill="#292524" />
                      <circle className="shine" cx="93" cy="107" r="2.4" fill="#FFF8F0" />
                      <circle className="shine" cx="137" cy="107" r="2.4" fill="#FFF8F0" />
                    </g>
                    <path
                      d="M98 134 C104 142 116 142 122 134"
                      stroke="#FFF8F0"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M99 160 H121 L99 174 H121"
                      stroke="#F4B942"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect
                      x="64"
                      y="168"
                      width="24"
                      height="22"
                      rx="11"
                      fill="#F06449"
                      stroke="#292524"
                      strokeWidth="2"
                    />
                    <rect
                      x="132"
                      y="168"
                      width="24"
                      height="22"
                      rx="11"
                      fill="#F06449"
                      stroke="#292524"
                      strokeWidth="2"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tilted Velocity-Reactive Crossed Ticker Ribbons */}
      <div className="crossed-ribbons" aria-label="Subjects and workflow">
        <div className="ribbon ribbon-coral">
          <div className="ribbon-track" ref={ribTrack1Ref}>
            {coralRibbonItems.map((word, i) => (
              <span key={`c-${i}`} className="ribbon-item">
                <span>{word}</span>
                <span className="ribbon-star">✦</span>
              </span>
            ))}
          </div>
        </div>
        <div className="ribbon ribbon-dark">
          <div className="ribbon-track" ref={ribTrack2Ref}>
            {darkRibbonItems.map((word, i) => (
              <span key={`d-${i}`} className="ribbon-item">
                <span>{word}</span>
                <span className="ribbon-star">✦</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* CENTERPIECE: Sticky Scroll-Scrubbed "How Zeno Actually Teaches" Stage */}
      <section className="story-section" id="how-it-teaches" ref={storySectionRef}>
        <div className="story-sticky">
          <div className="container">
            <div className="story-top">
              <div>
                <div className="eyebrow">{d.storyEyebrow}</div>
                <h2 className="story-title">{d.storyTitle}</h2>
              </div>
              <div className="story-steps-nav">
                <button
                  type="button"
                  className={`beat-pill${activeBeat === 0 ? ' active' : ''}`}
                  onClick={() => handleBeatJump(0)}
                >
                  {d.beat1Pill}
                </button>
                <button
                  type="button"
                  className={`beat-pill${activeBeat === 1 ? ' active' : ''}`}
                  onClick={() => handleBeatJump(1)}
                >
                  {d.beat2Pill}
                </button>
                <button
                  type="button"
                  className={`beat-pill${activeBeat === 2 ? ' active' : ''}`}
                  onClick={() => handleBeatJump(2)}
                >
                  {d.beat3Pill}
                </button>
              </div>
            </div>

            <div className="story-desk">
              <div className="story-meta">
                <div className="story-copy-slot">
                  <div className={`beat-copy${activeBeat === 0 ? ' active' : ''}`}>
                    <div className="beat-num">{d.beat1Num}</div>
                    <h3>{d.beat1Title}</h3>
                    <p>{d.beat1Desc}</p>
                  </div>
                  <div className={`beat-copy${activeBeat === 1 ? ' active' : ''}`}>
                    <div className="beat-num">{d.beat2Num}</div>
                    <h3>{d.beat2Title}</h3>
                    <p>{d.beat2Desc}</p>
                  </div>
                  <div className={`beat-copy${activeBeat === 2 ? ' active' : ''}`}>
                    <div className="beat-num">{d.beat3Num}</div>
                    <h3>{d.beat3Title}</h3>
                    <p>{d.beat3Desc}</p>
                  </div>
                </div>

                <div className="story-progress-meter">
                  <div className="story-meter-label">
                    <span>{d.meterLabel}</span>
                    <span ref={storyPctRef}>0%</span>
                  </div>
                  <div className="story-meter-track">
                    <div className="story-meter-fill" ref={storyMeterFillRef} />
                  </div>
                </div>
              </div>

              <div className="story-visual">
                {/* Beat 1 Panel */}
                <div className={`stage-panel${activeBeat === 0 ? ' active' : ''}`} ref={beat1Ref}>
                  <div className="scrub-tutor-card">
                    <div className="scrub-user-msg">{d.tutorUserQ}</div>
                    <div className="scrub-bot-msg">
                      <span>{d.scrubReply1}</span>
                      <button
                        type="button"
                        className="scrub-circle-term"
                        onClick={() => showToast(d.popoverForce)}
                      >
                        {d.tutorTermLabel}
                      </button>
                      <span>{d.scrubReply2}</span>
                    </div>
                    <div className="scrub-kc">
                      <div className="kc-label">{d.kcLabel}</div>
                      <div className="kc-eq" style={{ marginTop: 3 }}>
                        F = m · a
                      </div>
                    </div>
                  </div>
                </div>

                {/* Beat 2 Panel: Scroll-Scrubbed SVG Whiteboard */}
                <div className={`stage-panel${activeBeat === 1 ? ' active' : ''}`} ref={beat2Ref}>
                  <div className="scrub-board-wrap">
                    <div className="scrub-board-bar">
                      <span>{d.boardMode}</span>
                      <span>F = m · a</span>
                    </div>
                    <svg
                      viewBox="0 0 320 190"
                      width="100%"
                      height="190"
                      style={{ display: 'block', overflow: 'visible' }}
                      role="img"
                      aria-label="Scroll-driven whiteboard sketch"
                    >
                      <path
                        ref={scGroundRef}
                        className="draw-stroke"
                        d="M22 146 H298"
                        stroke={svgMuted}
                        strokeWidth="2.5"
                      />
                      <path
                        ref={scBoxRef}
                        className="draw-stroke"
                        d="M84 146 V84 H156 V146 Z"
                        stroke={svgInk}
                        strokeWidth="3.4"
                      />
                      <path
                        ref={scShaftRef}
                        className="draw-stroke"
                        d="M156 115 H254"
                        stroke="#F06449"
                        strokeWidth="4.4"
                      />
                      <path
                        ref={scHeadRef}
                        className="draw-stroke"
                        d="M238 102 L254 115 L238 128"
                        stroke="#F06449"
                        strokeWidth="4.4"
                      />
                      <text
                        ref={scLabelMRef}
                        x="112"
                        y="123"
                        fontFamily="Caveat, cursive"
                        fontSize="30"
                        fontWeight="700"
                        fill={svgSage}
                        opacity="0"
                      >
                        m
                      </text>
                      <text
                        ref={scLabelFRef}
                        x="176"
                        y="99"
                        fontFamily="Caveat, cursive"
                        fontSize="27"
                        fontWeight="700"
                        fill="#F06449"
                        opacity="0"
                      >
                        {d.boardForceLabel}
                      </text>
                      <text
                        ref={scEqRef}
                        x="160"
                        y="42"
                        textAnchor="middle"
                        fontFamily="Georgia, serif"
                        fontSize="32"
                        fontWeight="700"
                        fill={svgInk}
                        opacity="0"
                      >
                        F = m · a
                      </text>
                      <path
                        ref={scEqLineRef}
                        className="draw-stroke"
                        d="M98 52 Q160 60 222 50"
                        stroke="#F4B942"
                        strokeWidth="4.4"
                      />
                      <g ref={scPencilRef} transform="translate(22, 146)" opacity="0">
                        <circle cx="0" cy="0" r="4" fill="#F06449" />
                        <path
                          d="M0 0 L12 -18 L21 -12 L9 6 Z"
                          fill="#F06449"
                          stroke={svgInk}
                          strokeWidth="1.4"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12 -18 L15 -22 L24 -16 L21 -12 Z"
                          fill="#F4B942"
                          stroke={svgInk}
                          strokeWidth="1.4"
                          strokeLinejoin="round"
                        />
                      </g>
                    </svg>
                  </div>
                </div>

                {/* Beat 3 Panel: A4 Probe-LEK + Ink Thud Stamp */}
                <div className={`stage-panel${activeBeat === 2 ? ' active' : ''}`} ref={beat3Ref}>
                  <div className="scrub-a4">
                    <div className="scrub-ticks">
                      <span className="scrub-tick" ref={tick1Ref}>
                        6/6
                      </span>
                      <span className="scrub-tick" ref={tick2Ref}>
                        ✓
                      </span>
                      <span className="scrub-tick" ref={tick3Ref}>
                        4/5
                      </span>
                    </div>
                    <div className="a4-head">
                      <span>{d.paperHeader}</span>
                      <span>Nr. 2</span>
                    </div>
                    <div className="a4-q">{d.paperQ1}</div>
                    <div className="a4-ans">{d.paperA1}</div>
                    <div className="a4-q">{d.paperQ2}</div>
                    <div className="a4-ans">F = 4 · 3 = 12 N ✓</div>
                    <div className="scrub-stamp" ref={scrubStampRef}>
                      <div className="stamp-big">2+</div>
                      <div className="stamp-sub">19 / 24 BE</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Editorial Feature Cutouts */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-head reveal">
            <div className="eyebrow">{d.toolsEyebrow}</div>
            <h2 className="section-title">
              <span>{d.toolsPre} </span>
              <span className="scroll-underline-wrap">
                <span>{d.toolsHighlight}</span>
                <svg
                  className="scroll-underline-svg"
                  viewBox="0 0 280 16"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    ref={toolsUnderlineRef}
                    className="scroll-draw-path"
                    d="M3 10 C80 2, 180 14, 277 6"
                    stroke="#F06449"
                    strokeWidth="5"
                  />
                </svg>
              </span>{' '}
              <span>{d.toolsPost}</span>
            </h2>
          </div>

          <div className="editorial-grid">
            {/* Wide Card: Zeno Tutor */}
            <article className="cutout cutout-wide reveal" data-cursor="ASK">
              <div>
                <span className="cutout-tag">
                  01 · <span>{d.card1Tag}</span>
                </span>
                <h3>{d.card1Title}</h3>
                <p>{d.card1Desc}</p>
              </div>

              <div className="tutor-stage">
                <div className="tutor-user-pill">{d.tutorUserQ}</div>
                <div className="tutor-bot-row">
                  <div className="tutor-avatar" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5.5 6.5H18.5L5.5 17.5H18.5"
                        stroke="#FFF8F0"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div style={{ fontSize: '0.9rem', lineHeight: 1.55 }}>
                    <span>{d.tutorReplyPre}</span>
                    <button
                      type="button"
                      className={`tutor-term${popoverOpen && activeTerm === 'force' ? ' active' : ''}`}
                      onClick={() => handleSelectTerm('force')}
                    >
                      {d.tutorTermLabel}
                    </button>
                    <span>{d.tutorReplyMid}</span>
                    <button
                      type="button"
                      className={`tutor-term tutor-term-sage${popoverOpen && activeTerm === 'mass' ? ' active' : ''}`}
                      onClick={() => handleSelectTerm('mass')}
                    >
                      {d.tutorFormulaLabel}
                    </button>
                    <span>{d.tutorReplyEnd}</span>
                  </div>
                </div>

                <div className={`tutor-popover${popoverOpen ? ' open' : ''}`}>
                  <div>{activeTerm === 'force' ? d.popoverForce : d.popoverMass}</div>
                  <div className="tutor-popover-actions">
                    <button
                      type="button"
                      className="mini-chip-btn"
                      onClick={() => showToast(d.toastFlash)}
                    >
                      {d.btnSaveFlash}
                    </button>
                    <button
                      type="button"
                      className="mini-chip-btn"
                      onClick={() => showToast(d.toastPin)}
                    >
                      {d.btnPinNote}
                    </button>
                  </div>
                </div>

                <div className="kc-card">
                  <div>
                    <div className="kc-label">{d.kcLabel}</div>
                    <div className="kc-eq">F = m · a</div>
                  </div>
                  <button type="button" className="copy-mini" onClick={handleCopyFormula}>
                    {d.btnCopy}
                  </button>
                </div>
              </div>
            </article>

            {/* Tall Card: Interactive Replay Whiteboard */}
            <article
              className="cutout cutout-tall reveal"
              id="whiteboard-card"
              ref={wbCardRef}
              data-cursor="REPLAY"
            >
              <div>
                <span className="cutout-tag">
                  02 · <span>{d.card2Tag}</span>
                </span>
                <h3>{d.card2Title}</h3>
                <p>{d.card2Desc}</p>
              </div>

              <div className="board-stage">
                <div className="board-bar">
                  <span className="board-mode-pill">{d.boardMode}</span>
                  <button
                    type="button"
                    className={`replay-btn${replaySpinning ? ' spinning' : ''}`}
                    onClick={handleReplayClick}
                    onTransitionEnd={() => setReplaySpinning(false)}
                  >
                    <svg
                      className="replay-icon"
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                      <path d="M3 3v5h5" />
                    </svg>
                    <span>{d.btnReplay}</span>
                  </button>
                </div>
                <svg
                  viewBox="0 0 280 185"
                  width="100%"
                  height="185"
                  style={{ display: 'block', overflow: 'visible' }}
                  role="img"
                  aria-label="Animated whiteboard drawing"
                >
                  <path
                    ref={wbGroundRef}
                    className="draw-stroke"
                    d="M20 138 H260"
                    stroke={svgMuted}
                    strokeWidth="2.4"
                  />
                  <path
                    ref={wbBoxRef}
                    className="draw-stroke"
                    d="M74 138 V82 H138 V138 Z"
                    stroke={svgInk}
                    strokeWidth="3.2"
                  />
                  <path
                    ref={wbShaftRef}
                    className="draw-stroke"
                    d="M138 110 H218"
                    stroke="#F06449"
                    strokeWidth="4.2"
                  />
                  <path
                    ref={wbHeadRef}
                    className="draw-stroke"
                    d="M204 99 L218 110 L204 121"
                    stroke="#F06449"
                    strokeWidth="4.2"
                  />
                  <text
                    ref={wbLabelMRef}
                    x="98"
                    y="117"
                    fontFamily="Caveat, cursive"
                    fontSize="28"
                    fontWeight="700"
                    fill={svgSage}
                    opacity="0"
                  >
                    m
                  </text>
                  <text
                    ref={wbLabelFRef}
                    x="155"
                    y="96"
                    fontFamily="Caveat, cursive"
                    fontSize="25"
                    fontWeight="700"
                    fill="#F06449"
                    opacity="0"
                  >
                    {d.boardForceLabel}
                  </text>
                  <text
                    ref={wbEqRef}
                    x="140"
                    y="42"
                    textAnchor="middle"
                    fontFamily="Georgia, serif"
                    fontSize="30"
                    fontWeight="700"
                    fill={svgInk}
                    opacity="0"
                  >
                    F = m · a
                  </text>
                  <path
                    ref={wbEqLineRef}
                    className="draw-stroke"
                    d="M84 51 Q140 58 196 49"
                    stroke="#F4B942"
                    strokeWidth="4.2"
                  />
                  <g ref={wbPencilRef} transform="translate(20, 138)" opacity="0">
                    <circle cx="0" cy="0" r="4" fill="#F06449" />
                    <path
                      d="M0 0 L12 -18 L20 -12 L8 6 Z"
                      fill="#F06449"
                      stroke={svgInk}
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 -18 L15 -22 L23 -16 L20 -12 Z"
                      fill="#F4B942"
                      stroke={svgInk}
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                  </g>
                </svg>
              </div>
            </article>

            {/* Full-Width Editorial Split: Paper Probe-LEK with Sora peeking */}
            <article className="cutout cutout-full reveal" data-cursor="FLIP">
              <div className="sora-spot">
                <div className="sora-callout" aria-hidden="true">
                  <span className="pal-callout-name">Sora</span>
                  <svg width="46" height="32" viewBox="0 0 46 32" fill="none">
                    <path className="sora-arrow-path" d="M4 16 C18 6, 30 8, 41 18" />
                    <path className="sora-arrow-path" d="M32 19 L42 19 L39 9" />
                  </svg>
                </div>
                <button
                  type="button"
                  className={`pal-figure sora${soraNodding ? ' mascot-nodding' : ''}`}
                  data-cursor="SORA"
                  aria-label="Sora study buddy"
                  onClick={() => {
                    showToast(d.toastSoraHi);
                    triggerSoraNod();
                  }}
                  onAnimationEnd={() => setSoraNodding(false)}
                >
                  <svg viewBox="0 0 220 184" width="100%" height="100%" fill="none" role="img" aria-label="Sora">
                    <rect x="44" y="50" width="132" height="140" rx="50" fill="#292524" />
                    <g transform="translate(110 46) rotate(6)">
                      <path
                        d="M-4 0 L-38 -20 C-48 -24, -50 6, -34 10 Z"
                        fill="#F06449"
                        stroke="#292524"
                        strokeWidth="2.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M4 0 L38 -20 C48 -24, 50 6, 34 10 Z"
                        fill="#F06449"
                        stroke="#292524"
                        strokeWidth="2.6"
                        strokeLinejoin="round"
                      />
                      <path d="M-8 0 L-28 -6 L-24 6 Z" fill="#C94433" opacity="0.45" />
                      <path d="M8 0 L28 -6 L24 6 Z" fill="#C94433" opacity="0.45" />
                      <rect
                        x="-10"
                        y="-10"
                        width="20"
                        height="20"
                        rx="7"
                        fill="#F06449"
                        stroke="#292524"
                        strokeWidth="2.6"
                      />
                    </g>
                    <ellipse cx="72" cy="124" rx="10" ry="5.5" fill="#F06449" opacity="0.82" />
                    <ellipse cx="148" cy="124" rx="10" ry="5.5" fill="#F06449" opacity="0.82" />
                    <g ref={soraEyesRef} className="pal-eyes">
                      <path
                        d="M76 94 L69 88 M81 91 L77 84"
                        stroke="#FFF8F0"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <path
                        d="M144 94 L151 88 M139 91 L143 84"
                        stroke="#FFF8F0"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <ellipse className="mascot-eye" cx="88" cy="106" rx="14" ry="15" fill="#FFF8F0" />
                      <ellipse className="mascot-eye" cx="132" cy="106" rx="14" ry="15" fill="#FFF8F0" />
                      <circle className="pupil" cx="90" cy="107" r="6.5" fill="#292524" />
                      <circle className="pupil" cx="134" cy="107" r="6.5" fill="#292524" />
                      <circle className="shine" cx="93" cy="103" r="2.4" fill="#FFF8F0" />
                      <circle className="shine" cx="137" cy="103" r="2.4" fill="#FFF8F0" />
                    </g>
                    <path
                      d="M98 130 C104 138 116 138 122 130"
                      stroke="#FFF8F0"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                    <rect
                      x="64"
                      y="160"
                      width="24"
                      height="24"
                      rx="11"
                      fill="#F06449"
                      stroke="#292524"
                      strokeWidth="2"
                    />
                    <rect
                      x="132"
                      y="160"
                      width="24"
                      height="24"
                      rx="11"
                      fill="#F06449"
                      stroke="#292524"
                      strokeWidth="2"
                    />
                  </svg>
                </button>
              </div>

              <div>
                <span className="cutout-tag">
                  03 · <span>{d.card3Tag}</span>
                </span>
                <h3>{d.card3Title}</h3>
                <p>{d.card3Desc}</p>
                <ul className="probe-bullets">
                  <li>
                    <span className="check-dot">✓</span>
                    <span>{d.probeB1}</span>
                  </li>
                  <li>
                    <span className="check-dot">✓</span>
                    <span>{d.probeB2}</span>
                  </li>
                  <li>
                    <span className="check-dot">✓</span>
                    <span>{d.probeB3}</span>
                  </li>
                </ul>
              </div>

              <div className="paper-fan">
                <div className="a4-back-1" aria-hidden="true" />
                <div className="a4-back-2" aria-hidden="true" />
                <div className="a4-front">
                  <div className="a4-margin-notes">
                    <span>6/6</span>
                    <span>✓</span>
                    <span>4/5</span>
                  </div>
                  <div className="a4-head">
                    <span>{d.paperHeader}</span>
                    <span>Nr. 2</span>
                  </div>
                  <div className="a4-q">{d.paperQ1}</div>
                  <div className="a4-ans">{d.paperA1}</div>
                  <div className="a4-q">{d.paperQ2}</div>
                  <div className="a4-ans">F = 4 · 3 = 12 N ✓</div>
                  <div className="a4-stamp">
                    <div className="stamp-big">2+</div>
                    <div className="stamp-sub">19 / 24 BE</div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Crisp Hairline Value Strip */}
      <section className="value-strip" aria-label="Core pillars">
        <div className="container">
          <div className="value-grid reveal">
            <div className="value-item">
              <div className="value-big">{d.val1Big}</div>
              <div className="value-sub">{d.val1Sub}</div>
            </div>
            <div className="value-item">
              <div className="value-big">{d.val2Big}</div>
              <div className="value-sub">{d.val2Sub}</div>
            </div>
            <div className="value-item">
              <div className="value-big">{d.val3Big}</div>
              <div className="value-sub">{d.val3Sub}</div>
            </div>
            <div className="value-item">
              <div className="value-big">EN &amp; DE</div>
              <div className="value-sub">{d.val4Sub}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 4-Tier Plans Preview */}
      <section className="section" id="plans">
        <div className="container">
          <div className="section-head reveal">
            <div className="eyebrow">{d.plansEyebrow}</div>
            <h2 className="section-title">
              <span>{d.plansPre} </span>
              <span className="scroll-underline-wrap">
                <span>{d.plansHighlight}</span>
                <svg
                  className="scroll-underline-svg"
                  viewBox="0 0 180 14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    className="scroll-draw-path"
                    d="M3 9 C56 3, 124 12, 177 6"
                    stroke="#F06449"
                    strokeWidth="4.5"
                  />
                </svg>
              </span>
            </h2>
            <p className="plans-sub">{d.plansDesc}</p>
          </div>

          <div className="plans-grid reveal" role="tablist" aria-label={d.plansEyebrow}>
            {d.tiers.map((tier) => {
              const isSelected = selectedTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`tier-card accent-${tier.accent}${isSelected ? ' selected' : ''}`}
                  data-cursor={tier.name.toUpperCase()}
                  onClick={() => setSelectedTier(tier.id)}
                >
                  <div className="tier-top">
                    <span className="tier-badge">{tier.badge}</span>
                    <div className="tier-name">{tier.name}</div>
                    <div className="tier-price">{d.priceComingSoon}</div>
                    <p className="tier-desc">{tier.desc}</p>
                  </div>
                  <ul className="tier-bullets">
                    {tier.bullets.map((b, bi) => (
                      <li key={bi}>
                        <span className="check-dot" aria-hidden="true">
                          ✓
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          {(() => {
            const active = d.tiers.find((t) => t.id === selectedTier) ?? d.tiers[0]!;
            return (
              <div className="tier-preview-box reveal" role="tabpanel">
                <div className="tier-preview-copy">
                  <div className="tier-preview-kicker">
                    {d.plansPreviewLabel} · {active.name}
                  </div>
                  <div className="tier-preview-title">{active.previewTitle}</div>
                  <p className="tier-preview-summary">{active.previewSummary}</p>
                  <div className="tier-preview-chips">
                    {active.previewChips.map((chip, ci) => (
                      <span key={ci} className="tier-chip">
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-coral btn-lg"
                  data-cursor="OPEN"
                  onClick={handleOpenAppClick}
                >
                  {d.plansTryBtn}
                </button>
              </div>
            );
          })()}
          <p className="plans-footnote">{d.plansNote}</p>
        </div>
      </section>

      {/* Calm Single-Column 4-Item Q&A */}
      <section className="section" id="faq">
        <div className="container">
          <div className="faq-wrap reveal">
            <h2 className="section-title">
              <span className="scroll-underline-wrap">
                <span>{d.faqTitle}</span>
                <svg
                  className="scroll-underline-svg"
                  viewBox="0 0 120 14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    ref={faqUnderlineRef}
                    className="scroll-draw-path"
                    d="M3 9 C38 3, 82 12, 117 6"
                    stroke="#F06449"
                    strokeWidth="4.5"
                  />
                </svg>
              </span>
            </h2>
            <div className="faq-list">
              {d.faqs.map(([q, a], idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx} className={`faq-item${isOpen ? ' open' : ''}`}>
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      data-cursor={isOpen ? 'CLOSE' : 'OPEN'}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    >
                      <span>{q}</span>
                      <span className="faq-plus" aria-hidden="true">
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                        >
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </span>
                    </button>
                    <div className="faq-body">
                      <div className="faq-inner">
                        <div className="faq-answer">{a}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Full-Bleed Sunlit Coral Giant Wordmark Footer */}
      <footer className="coral-footer" ref={coralFooterRef}>
        <div className="container">
          <div className="footer-top">
            <div>
              <a href="#top" className="brand" style={{ color: '#FFF8F0' }}>
                <span className="brand-mark" style={{ background: '#292524' }} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5.5 6.5H18.5L5.5 17.5H18.5"
                      stroke="#FFF8F0"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span>Zeno</span>
              </a>
              <p className="footer-desc">{d.footerDesc}</p>
            </div>

            <div className="footer-col">
              <h5>{d.footerCol1}</h5>
              <ul>
                <li>
                  <a href="#how-it-teaches">{d.navStory}</a>
                </li>
                <li>
                  <a href="#features">{d.navFeatures}</a>
                </li>
                <li>
                  <a href="#whiteboard-card">{d.card2Tag}</a>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h5>{d.footerCol2}</h5>
              <ul>
                <li>
                  <button type="button" onClick={handleOpenAppClick}>
                    {d.footerGuest}
                  </button>
                </li>
                <li>
                  <a href="#faq">{d.navFaq}</a>
                </li>
                <li>
                  <button type="button" onClick={handleToggleTheme}>
                    {d.footerTheme}
                  </button>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h5>{d.footerCol3}</h5>
              <ul>
                <li>
                  <button type="button" onClick={() => handleSwitchLang('en')}>
                    English (EN)
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSwitchLang('de')}>
                    Deutsch (DE)
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-meta">
            <span>© 2026 Zeno · {d.footerNote}</span>
            <div className="footer-legal-links">
              <button type="button" onClick={() => onOpenLegal('impressum')}>
                {d.legalImpressum}
              </button>
              <button type="button" onClick={() => onOpenLegal('datenschutz')}>
                {d.legalPrivacy}
              </button>
              <button type="button" onClick={onOpenPrivacySettings}>
                {d.legalPrivacySettings}
              </button>
            </div>
          </div>
        </div>

        <div className="footer-wordmark-stage" aria-hidden="true">
          <div className="footer-letters">
            {['Z', 'e', 'n', 'o'].map((char, idx) => (
              <span
                key={char}
                className="fw-letter"
                ref={(el) => {
                  fwLetterRefs.current[idx] = el;
                }}
              >
                {char}
              </span>
            ))}
          </div>
          <div className="footer-mascot" ref={footerMascotRef}>
            <svg viewBox="0 0 220 194" width="100%" height="100%" fill="none">
              <rect x="44" y="48" width="132" height="152" rx="50" fill="#292524" />
              <g transform="rotate(-10 110 52)">
                <path
                  d="M50 60 C50 20, 170 20, 170 60 Z"
                  fill="#F4B942"
                  stroke="#292524"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <rect
                  x="46"
                  y="52"
                  width="128"
                  height="18"
                  rx="9"
                  fill="#F4B942"
                  stroke="#292524"
                  strokeWidth="2.6"
                />
              </g>
              <ellipse cx="72" cy="122" rx="10" ry="6" fill="#F06449" />
              <ellipse cx="148" cy="122" rx="10" ry="6" fill="#F06449" />
              <ellipse cx="88" cy="104" rx="14" ry="15" fill="#FFF8F0" />
              <ellipse cx="132" cy="104" rx="14" ry="15" fill="#FFF8F0" />
              <circle cx="90" cy="105" r="6.5" fill="#292524" />
              <circle cx="134" cy="105" r="6.5" fill="#292524" />
              <circle cx="93" cy="101" r="2.4" fill="#FFF8F0" />
              <circle cx="137" cy="101" r="2.4" fill="#FFF8F0" />
              <path
                d="M98 128 C104 136 116 136 122 128"
                stroke="#FFF8F0"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <rect x="64" y="160" width="24" height="24" rx="11" fill="#FFF8F0" />
              <rect x="132" y="160" width="24" height="24" rx="11" fill="#FFF8F0" />
            </svg>
          </div>
        </div>
      </footer>

      {/* Tabbed Auth Modal */}
      <div
        className={`modal-backdrop${authOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="zenoModalTitle"
        aria-hidden={!authOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setAuthOpen(false);
        }}
      >
        <div className="modal-card">
          <button
            type="button"
            className="icon-btn modal-close"
            aria-label="Close modal"
            onClick={() => setAuthOpen(false)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          <div className="brand" style={{ marginBottom: 4 }}>
            <span className="brand-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5.5 6.5H18.5L5.5 17.5H18.5"
                  stroke="#FFF8F0"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span id="zenoModalTitle">Zeno</span>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>{d.modalSubtitle}</p>

          <div className="modal-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'signin'}
              className={`modal-tab${authTab === 'signin' ? ' active' : ''}`}
              onClick={() => {
                setAuthTab('signin');
                setModalFeedback(null);
              }}
            >
              {d.btnSignIn}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'signup'}
              className={`modal-tab${authTab === 'signup' ? ' active' : ''}`}
              onClick={() => {
                setAuthTab('signup');
                setModalFeedback(null);
              }}
            >
              {d.btnSignUp}
            </button>
          </div>

          <button
            type="button"
            className="btn-google"
            disabled={authBusy}
            onClick={handleGoogleAuth}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{d.btnGoogleAuth}</span>
          </button>

          <div className="auth-divider">
            <span>{d.authOr}</span>
          </div>

          <form onSubmit={handleAuthSubmit}>
            {authTab === 'signup' && (
              <div className="field-group">
                <label htmlFor="zenoNameInput">{d.labelName}</label>
                <input
                  type="text"
                  id="zenoNameInput"
                  className="field-input"
                  placeholder="Alex"
                  autoComplete="name"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                />
              </div>
            )}
            <div className="field-group">
              <label htmlFor="zenoEmailInput">{d.labelEmail}</label>
              <input
                type="email"
                id="zenoEmailInput"
                className="field-input"
                placeholder="you@school.de"
                autoComplete="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="zenoPwInput">{d.labelPw}</label>
              <input
                type="password"
                id="zenoPwInput"
                className="field-input"
                placeholder="••••••••"
                autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-coral"
              style={{ width: '100%' }}
              disabled={authBusy}
            >
              {authBusy ? d.authWorking : authTab === 'signup' ? d.btnSignUp : d.btnSignIn}
            </button>
            <button
              type="button"
              className="btn btn-paper btn-sm"
              style={{ width: '100%', marginTop: 10 }}
              onClick={handleOpenAppClick}
            >
              {d.btnOpenApp}
            </button>
          </form>

          <div
            className={`modal-feedback${modalFeedback ? ' show' : ''}${modalFeedback?.isError ? ' error' : ''}`}
            role="status"
          >
            {modalFeedback?.text || ''}
          </div>
        </div>
      </div>

      {/* Toast */}
      <div className={`toast${toastMsg ? ' show' : ''}`} role="status" aria-live="polite">
        {toastMsg || ''}
      </div>
    </div>
  );
}