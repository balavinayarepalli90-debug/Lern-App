/**
 * Zeno Study Pals: Companion SPA Runtime (Milo & Sora)
 * Single source of truth: Milo_and_Sora_Character_Bible_and_Behavior_Spec.pdf
 * - Persists active pal under localStorage "zeno.studyPal" ("milo" | "sora")
 * - Persists Calm Mode under localStorage "zeno.studyPalCalmMode" ("true" | "false")
 * - 100% transparent, watermark-free inline SVG parity across all 7 poses
 */
(function () {
  if (typeof window === 'undefined' || window.__ZENO_STUDY_PALS_INIT__) return;
  window.__ZENO_STUDY_PALS_INIT__ = true;

  var STORAGE_KEY = 'zeno.studyPal';
  var CHANGE_EVENT = 'zeno:studyPalChange';
  var CALM_KEY = 'zeno.studyPalCalmMode';
  var CALM_EVENT = 'zeno:studyPalCalmModeChange';

  var META = {
    milo: {
      id: 'milo',
      name: 'Milo',
      trait: { en: 'Practical & dry-warm', de: 'Praktisch & ruhig-warm' },
      summary: {
        en: 'Grounded, tidy, and quietly encouraging. Notices the concrete next step.',
        de: 'Geerdet, aufgeräumt und ruhig ermutigend. Sieht den nächsten klaren Schritt.',
      },
      accessory: { en: 'Tilted Sunlit Coral beanie', de: 'Schräge Mütze in Sonnenkoralle' },
    },
    sora: {
      id: 'sora',
      name: 'Sora',
      trait: { en: 'Gentle & curious', de: 'Sanft & neugierig' },
      summary: {
        en: 'Observant, reassuring, and lightly inquisitive. Breaks big questions into small steps.',
        de: 'Aufmerksam, beruhigend und sanft neugierig. Teilt große Fragen in kleine Schritte.',
      },
      accessory: { en: 'Folded-ribbon bow & lashes', de: 'Gefaltete Schleife & feine Wimpern' },
    },
  };

  var COPY = {
    milo: {
      greeting: { en: 'Ready when you are.', de: 'Bereit, wenn du es bist.' },
      hint: { en: 'Look at the units first.', de: 'Schau zuerst auf die Einheiten.' },
      encouragement: { en: 'Steady pace. One step at a time.', de: 'Ruhiges Tempo. Schritt für Schritt.' },
      quizWin: { en: 'Clean solve. Next one?', de: 'Sauber gelöst. Nächste?' },
      mistake: { en: 'Close. Check the sign on line two.', de: 'Knapp. Prüf das Vorzeichen in Zeile zwei.' },
      breakLine: { en: 'Water break? Your desk can wait.', de: 'Kurz trinken? Der Tisch wartet.' },
      emptyState: { en: 'All caught up for today.', de: 'Für heute alles erledigt.' },
      gradeDeveloping: { en: 'Good base. Two spots to tighten.', de: 'Gute Basis. Zwei Stellen schärfen.' },
      whiteboard: { en: 'Sketch one step at a time.', de: 'Skizziere Schritt für Schritt.' },
      reading: { en: 'Quiet reading mode.', de: 'Ruhiger Lesemodus.' },
    },
    sora: {
      greeting: { en: 'Good to see you. Start small?', de: 'Schön, dich zu sehen. Klein anfangen?' },
      hint: { en: 'What if we isolate x first?', de: 'Was, wenn wir erst x freistellen?' },
      encouragement: { en: 'You are finding the rhythm.', de: 'Du kommst gut in den Rhythmus.' },
      quizWin: { en: 'Nice catch. That clicked fast.', de: 'Gut erkannt. Das saß schnell.' },
      mistake: { en: 'Not quite. Want a smaller hint?', de: 'Noch nicht ganz. Kleiner Tipp?' },
      breakLine: { en: 'Stretch for two minutes.', de: 'Streck dich kurz zwei Minuten.' },
      emptyState: { en: 'Nothing queued. Quiet win.', de: 'Nichts offen. Ruhiger Erfolg.' },
      gradeDeveloping: { en: 'Mostly there. Let us review one step.', de: 'Fast da. Ein Schritt lohnt sich nochmal.' },
      whiteboard: { en: 'One step per line works well.', de: 'Ein Schritt pro Zeile hilft.' },
      reading: { en: 'Take your time reading.', de: 'Lies in Ruhe weiter.' },
    },
  };

  function getPal() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      if (val === 'sora' || val === 'milo') return val;
      if (val === 'both') {
        return localStorage.getItem('zeno.studyPalSpeaker') === 'milo' ? 'milo' : 'sora';
      }
      return 'milo';
    } catch (_) {
      return 'milo';
    }
  }

  function setPal(next) {
    var clean = next === 'sora' ? 'sora' : next === 'both' ? 'both' : 'milo';
    try {
      localStorage.setItem(STORAGE_KEY, clean);
    } catch (_) {}
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { pal: clean } }));
    renderAll();
  }

  function getCalmMode() {
    try {
      return localStorage.getItem(CALM_KEY) === 'true';
    } catch (_) {
      return false;
    }
  }

  function setCalmMode(next) {
    var clean = !!next;
    try {
      localStorage.setItem(CALM_KEY, clean ? 'true' : 'false');
    } catch (_) {}
    window.dispatchEvent(new CustomEvent(CALM_EVENT, { detail: { calm: clean } }));
    renderAll();
  }

  function getLang() {
    var docLang = (document.documentElement.lang || '').toLowerCase();
    if (docLang.indexOf('de') === 0) return 'de';
    try {
      if (localStorage.getItem('zeno-lang') === 'de') return 'de';
    } catch (_) {}
    return 'en';
  }

  function isReducedMotion() {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      if (localStorage.getItem('zeno-motion-v1') === 'reduced') return true;
      if (document.documentElement.getAttribute('data-motion') === 'reduced') return true;
    } catch (_) {}
    return false;
  }

  function safeParseArray(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function computeHomeNudge(pal, lang) {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var upcoming = null;
    var plans = safeParseArray('zeno-plan-events-v1').concat(safeParseArray('zeno-plan-events-signedin-v1'));
    for (var i = 0; i < plans.length; i++) {
      var item = plans[i];
      if (!item || item.type !== 'test' || !item.title || !item.date) continue;
      var d = new Date(item.date + 'T00:00:00');
      if (isNaN(d.getTime())) continue;
      var diff = Math.round((d.getTime() - today.getTime()) / 86400000);
      if (diff >= 0 && (!upcoming || diff < upcoming.days)) {
        upcoming = { title: String(item.title).trim(), days: diff };
      }
    }
    if (upcoming && upcoming.title) {
      if (upcoming.days === 0) {
        return lang === 'de' ? upcoming.title + ' heute. Ruhig starten.' : upcoming.title + ' today. Start calm.';
      }
      if (upcoming.days === 1) {
        return lang === 'de' ? upcoming.title + ' morgen. Kurz wiederholen?' : upcoming.title + ' tomorrow. Quick review?';
      }
      return lang === 'de'
        ? upcoming.title + ' in ' + upcoming.days + ' Tagen.'
        : upcoming.title + ' in ' + upcoming.days + ' days.';
    }
    var dueCards = safeParseArray('zeno-user-quizzes-v1').length;
    if (dueCards > 0) {
      if (lang === 'de') return dueCards === 1 ? '1 Karte fällig.' : dueCards + ' Karten fällig.';
      return dueCards === 1 ? '1 card due.' : dueCards + ' cards due.';
    }
    return COPY[pal].greeting[lang];
  }

  var PAL_CSS = [
    ':root { --pal-body:#252220; --pal-outline:#1C1917; --pal-eye-white:#FFF8F0; --pal-pupil:#252220; --pal-eye:#FFF8F0; --pal-lashes:#FFF8F0; --pal-coral:#F06449; --pal-crease:#C8442C; --pal-spark:#F4B942; --pal-sage:#3B7D6D; --pal-card:#FFFFFF; --pal-hairline:#EAE2D8; --pal-shadow:rgba(234,226,216,0.78); --pal-ease:cubic-bezier(0.22,1,0.36,1); --pal-hand:"Caveat","Bradley Hand","Segoe Print",cursive; }',
    ':root.dark, [data-theme="dark"] { --pal-body:#252220; --pal-outline:#F5EDE4; --pal-eye-white:#FFF8F0; --pal-pupil:#1C1917; --pal-eye:#FFF8F0; --pal-lashes:#FFF8F0; --pal-coral:#F06449; --pal-crease:#C8442C; --pal-spark:#F4B942; --pal-sage:#3B7D6D; --pal-card:#332F2D; --pal-hairline:#443E3A; --pal-shadow:rgba(12,10,9,0.55); }',
    '.study-pal-root { position:relative; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; user-select:none; transform:translate3d(0,0,0); transition:transform 280ms var(--pal-ease), opacity 160ms ease-out; background:transparent; }',
    '.study-pal-root.is-interactive { cursor:pointer; background:transparent; border:none; padding:0; pointer-events:auto; }',
    '.study-pal-root.is-interactive:focus-visible { outline:2px solid var(--pal-coral); outline-offset:4px; border-radius:14px; }',
    '.study-pal-svg { display:block; overflow:visible; transform:translate3d(0,0,0); }',
    '.study-pal-eyes { transform-box:fill-box; transform-origin:center center; transition:transform 120ms ease-out; }',
    '.study-pal-eye-lid { transform-box:fill-box; transform-origin:center center; }',
    '.study-pal-wave-arm { transform-box:fill-box; transform-origin:20% 80%; }',
    '@media (prefers-reduced-motion: no-preference) {',
    '  :root:not([data-motion="reduced"]) .study-pal-root.can-bob .study-pal-figure { animation: palIdleBob 4200ms ease-in-out infinite; }',
    '  :root:not([data-motion="reduced"]) .study-pal-root.can-blink .study-pal-eye-lid { animation: palBlink 5400ms linear infinite; }',
    '  :root:not([data-motion="reduced"]) .study-pal-root.pose-waving .study-pal-wave-arm { animation: palWaveArm 460ms var(--pal-ease) 2; }',
    '  :root:not([data-motion="reduced"]) .study-pal-root.pose-celebrating .study-pal-figure { animation: palCelebrateHop 520ms var(--pal-ease) 2; }',
    '  :root:not([data-motion="reduced"]) .study-pal-root.is-interactive:hover .study-pal-figure { transform: rotate(-3deg) scale(1.03); }',
    '}',
    '@media (prefers-reduced-motion: reduce) { .study-pal-figure, .study-pal-eye-lid, .study-pal-wave-arm { animation: none !important; } }',
    ':root[data-motion="reduced"] .study-pal-figure, :root[data-motion="reduced"] .study-pal-eye-lid, :root[data-motion="reduced"] .study-pal-wave-arm { animation: none !important; }',
    '@keyframes palIdleBob { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-3px,0); } }',
    '@keyframes palBlink { 0%,94%,100% { transform: scaleY(1); } 96.5% { transform: scaleY(0.12); } 98.5% { transform: scaleY(1); } }',
    '@keyframes palWaveArm { 0%,100% { transform: rotate(0deg); } 35% { transform: rotate(-14deg); } 70% { transform: rotate(8deg); } }',
    '@keyframes palCelebrateHop { 0%,100% { transform: translate3d(0,0,0) scale(1); } 40% { transform: translate3d(0,-6px,0) scale(1.04); } }',
    '.pal-picker-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; margin-top:12px; }',
    '.pal-picker-card { display:flex; flex-direction:column; align-items:center; text-align:center; gap:8px; min-height:160px; padding:18px 14px 16px; border-radius:16px; border:1.5px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); color:var(--ink,#292524); cursor:pointer; transition:border-color 160ms var(--pal-ease), transform 180ms var(--pal-ease), background-color 160ms ease-out; }',
    '.pal-picker-card:hover { border-color:rgba(240,100,73,0.55); transform:translate3d(0,-1px,0); }',
    '.pal-picker-card.active { border-color:#F06449; background:var(--accent-soft,rgba(240,100,73,0.09)); }',
    '.pal-picker-stage { display:flex; align-items:center; justify-content:center; width:92px; height:92px; border-radius:999px; background:var(--subtle,#F7EFE4); }',
    '.pal-picker-name-row { display:inline-flex; align-items:center; gap:8px; font-weight:700; font-size:1rem; }',
    '.pal-picker-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:999px; font-size:0.72rem; font-weight:600; background:#F06449; color:#FFFFFF; }',
    '.pal-picker-trait { font-size:0.78rem; font-weight:600; color:var(--pal-sage); }',
    '.pal-picker-desc { font-size:0.82rem; line-height:1.4; color:var(--muted,#5C5650); margin:0; }',
    '.pal-picker-line { font-size:0.8rem; font-style:italic; opacity:0.85; }',
    '.pal-calm-toggle { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:14px; padding:12px 14px; border-radius:14px; border:1px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); color:var(--ink,#292524); cursor:pointer; }',
    '.pal-calm-toggle-title { font-size:0.88rem; font-weight:600; display:block; }',
    '.pal-calm-toggle-desc { font-size:0.78rem; color:var(--muted,#5C5650); display:block; margin-top:2px; }',
    '.pal-calm-toggle input[type="checkbox"] { width:18px; height:18px; accent-color:#F06449; flex-shrink:0; }',
    '.pal-micro-bubble { display:inline-flex; align-items:center; gap:6px; padding:5px 12px; border-radius:999px; border:1px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); color:var(--muted,#5C5650); font-size:0.82rem; line-height:1.3; margin-top:8px; }',
    '.pal-ambient-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 12px; border-radius:14px; border:1px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); margin:0 0 12px 0; max-width:560px; flex-wrap:wrap; }',
    '.pal-ambient-left { display:flex; align-items:center; gap:10px; min-width:0; }',
    '.pal-ambient-bar strong { font-size:0.78rem; color:var(--accent,#F06449); text-transform:uppercase; letter-spacing:0.04em; font-family:var(--font-mono,monospace); }',
    '.pal-ambient-bar p { margin:2px 0 0; font-size:0.82rem; color:var(--muted,#5C5650); }',
    '.pal-mini-btn { padding:6px 12px; border-radius:999px; border:none; background:#F06449; color:#FFFFFF; font-size:0.76rem; font-weight:600; cursor:pointer; }',
    '.pal-mini-btn:hover { background:#DC543A; }',
    '.pal-miniquiz-box { margin:0 0 14px 0; padding:12px 14px; border-radius:14px; border:1px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); max-width:560px; }',
    '.pal-miniquiz-opt { display:block; width:100%; text-align:left; margin-top:6px; padding:8px 11px; border-radius:10px; border:1px solid var(--hairline,#EAE2D8); background:transparent; color:var(--ink,#292524); font-size:0.82rem; cursor:pointer; }',
    '.pal-miniquiz-opt.ok { border-color:#3B7D6D; background:rgba(59,125,109,0.12); }',
    '.pal-miniquiz-opt.miss { border-color:#F06449; background:rgba(240,100,73,0.10); }',
    '.pal-whiteboard-tray { position:absolute; left:14px; bottom:14px; z-index:5; display:inline-flex; align-items:center; gap:8px; padding:6px 12px 6px 8px; border-radius:999px; border:1px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); pointer-events:none; opacity:0.94; }',
    '.pal-wb-cursor-badge { position:absolute; top:0; left:0; z-index:20; pointer-events:none; display:none; align-items:center; gap:5px; padding:3px 9px 3px 5px; border-radius:999px; border:1px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); color:var(--ink,#292524); font-size:0.72rem; font-weight:600; box-shadow:0 2px 8px rgba(41,37,36,0.08); }',
    '.pal-notes-quiet-rail { display:none !important; }',
    '.pal-floating-dock { position:fixed; right:18px; bottom:calc(14px + env(safe-area-inset-bottom,0px)); z-index:45; display:flex; flex-direction:row; align-items:flex-end; gap:10px; pointer-events:none; }',
    '.pal-speech-bubble { position:relative; pointer-events:auto; max-width:236px; margin-bottom:14px; padding:9px 28px 9px 13px; border-radius:16px; border:1.5px solid var(--hairline,#EAE2D8); background:var(--surface,#FFFFFF); color:var(--ink,#292524); box-shadow:0 8px 24px rgba(41,37,36,0.10), 0 2px 6px rgba(41,37,36,0.05); font-size:0.82rem; line-height:1.35; }',
    '.pal-speech-bubble::after { content:""; position:absolute; right:-7px; bottom:16px; width:12px; height:12px; background:var(--surface,#FFFFFF); border-right:1.5px solid var(--hairline,#EAE2D8); border-top:1.5px solid var(--hairline,#EAE2D8); transform:rotate(45deg); }',
    '.pal-speech-name { display:block; font-size:0.72rem; font-weight:700; letter-spacing:0.04em; text-transform:uppercase; color:#F06449; margin-bottom:2px; font-family:var(--font-mono,monospace); }',
    '.pal-speech-text { margin:0; color:var(--ink,#292524); }',
    '.pal-speech-close { position:absolute; top:6px; right:8px; width:20px; height:20px; border:none; background:transparent; color:var(--muted,#5C5650); font-size:0.95rem; line-height:1; cursor:pointer; border-radius:999px; }',
    '.pal-speech-close:hover { color:var(--ink,#292524); background:var(--subtle,#F7EFE4); }',
    '.pal-floating-char-btn { pointer-events:auto; display:inline-flex; align-items:center; justify-content:center; background:transparent; border:none; padding:0; cursor:pointer; border-radius:20px; filter:drop-shadow(0 6px 14px rgba(41,37,36,0.14)); }',
    '.pal-sidebar-peek { display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:10px; background:transparent; border:1px solid transparent; width:100%; text-align:left; cursor:pointer; color:var(--muted,#5C5650); font-size:0.82rem; }',
    '.pal-sidebar-peek:hover { background:var(--subtle,#F7EFE4); border-color:var(--hairline,#EAE2D8); }',
    '.pal-landing-peek { display:inline-flex; flex-direction:column; align-items:center; gap:2px; pointer-events:none; z-index:5; }',
    '.pal-landing-peek-label { display:inline-flex; align-items:center; gap:4px; font-family:var(--pal-hand); font-size:1.34rem; font-weight:700; line-height:1; color:#F06449; }',
    '.pal-landing-peek-arrow { width:34px; height:24px; color:#F06449; flex-shrink:0; }',
    '.pal-landing-hero-peek { position:absolute; bottom:78px; right:10px; }',
    '.pal-landing-sora-peek { display:flex; width:fit-content; margin:-6px 0 8px auto; }',
    '@media (max-width: 720px) {',
    '  .pal-picker-grid { gap:10px; }',
    '  .pal-picker-card { min-height:120px; padding:12px 10px; }',
    '  .pal-floating-dock { right:12px; bottom:calc(12px + env(safe-area-inset-bottom,0px)); }',
    '  .pal-speech-bubble { max-width:208px; font-size:0.78rem; padding:8px 26px 8px 11px; }',
    '  .pal-landing-hero-peek { position:static; margin-top:8px; align-self:flex-end; }',
    '  .pal-landing-sora-peek { position:static; margin:0 0 8px auto; }',
    '  .pal-landing-peek-arrow { width:26px; height:18px; }',
    '}',
  ].join('\n');

  function injectStyles(doc) {
    if (!doc || doc.getElementById('zeno-study-pals-css')) return;
    var style = doc.createElement('style');
    style.id = 'zeno-study-pals-css';
    style.textContent = PAL_CSS;
    (doc.head || doc.documentElement).appendChild(style);
  }

  function buildPalSvg(pal, pose, size) {
    var isReading = pose === 'reading';
    var isPeeking = pose === 'peeking';
    var isWaving = pose === 'waving';
    var isThinking = pose === 'thinking';
    var isWhiteboard = pose === 'whiteboard';
    var isCelebrating = pose === 'celebrating';
    var isGrading = pose === 'grading';
    var eyeCy = isPeeking ? 72 : 57;
    var pupilCy = isPeeking ? 73 : 58;
    var glintCy = isPeeking ? 70.5 : 55.5;

    var accessory =
      pal === 'milo'
        ? '<g transform="translate(74,' + (isPeeking ? 41 : 31) + ') rotate(24)">' +
          '<polygon points="-18,4 -11,-12 11,-12 18,4" fill="var(--pal-coral)" stroke="var(--pal-crease)" stroke-width="1.4" stroke-linejoin="round"/>' +
          '<polygon points="-4,-12 3,-12 1,4 -6,4" fill="var(--pal-crease)" opacity="0.45"/>' +
          '<line x1="0" y1="-12" x2="0" y2="4" stroke="var(--pal-crease)" stroke-width="1.3"/>' +
          '<rect x="-20" y="1" width="40" height="8.5" rx="3.5" fill="var(--pal-coral)" stroke="var(--pal-crease)" stroke-width="1.4"/>' +
          '<circle cx="11" cy="5.2" r="1.9" fill="var(--pal-spark)"/>' +
          '</g>'
        : '<g transform="translate(60,' + (isPeeking ? 35 : 26) + ')">' +
          '<path d="M-4 0 C-14 -12, -26 -10, -25 2 C-24 12, -12 10, -4 3 Z" fill="var(--pal-coral)" stroke="var(--pal-crease)" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M4 0 C14 -12, 26 -10, 25 2 C24 12, 12 10, 4 3 Z" fill="var(--pal-coral)" stroke="var(--pal-crease)" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M-19 -2 L-7 1 M-18 4 L-7 2" stroke="var(--pal-crease)" stroke-width="1.3" stroke-linecap="round"/>' +
          '<path d="M19 -2 L7 1 M18 4 L7 2" stroke="var(--pal-crease)" stroke-width="1.3" stroke-linecap="round"/>' +
          '<rect x="-5.5" y="-4.5" width="11" height="10" rx="3.8" fill="var(--pal-coral)" stroke="var(--pal-crease)" stroke-width="1.5"/>' +
          '</g>';

    var lashes =
      pal === 'sora'
        ? '<g stroke="var(--pal-eye-white)" stroke-width="2.2" stroke-linecap="round">' +
          '<line x1="39.5" y1="' + (eyeCy - 7) + '" x2="35.5" y2="' + (eyeCy - 10.5) + '"/>' +
          '<line x1="38.5" y1="' + (eyeCy - 3) + '" x2="34.5" y2="' + (eyeCy - 4.5) + '"/>' +
          '<line x1="80.5" y1="' + (eyeCy - 7) + '" x2="84.5" y2="' + (eyeCy - 10.5) + '"/>' +
          '<line x1="81.5" y1="' + (eyeCy - 3) + '" x2="85.5" y2="' + (eyeCy - 4.5) + '"/>' +
          '</g>'
        : '';

    var body = '';
    if (isPeeking) {
      body =
        '<path d="M24 103 C24 58, 38 38, 60 38 C82 38, 96 58, 96 103 Z" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.8"/>' +
        '<ellipse cx="32" cy="102" rx="10" ry="6.5" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.6"/>' +
        '<ellipse cx="88" cy="102" rx="10" ry="6.5" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.6"/>' +
        '<line x1="12" y1="104" x2="108" y2="104" stroke="var(--pal-hairline)" stroke-width="2.4" stroke-linecap="round"/>';
    } else {
      var rightArm = isWaving
        ? '<g class="study-pal-wave-arm">' +
          '<path d="M84 68 C94 64, 102 54, 100 45 C98 40, 91 42, 89 48 C87 54, 83 58, 80 61" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M105 42 C108 46, 108 51, 105 55" stroke="var(--pal-coral)" stroke-width="2.1" stroke-linecap="round"/>' +
          '<path d="M109 44 C112 47, 112 50, 109 53" stroke="var(--pal-spark)" stroke-width="1.8" stroke-linecap="round"/>' +
          '</g>'
        : isCelebrating
          ? '<path d="M85 66 C96 58, 102 48, 98 41 C95 37, 89 41, 86 48" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.6"/>'
          : isWhiteboard
            ? '<path d="M84 68 C93 66, 98 60, 99 54" stroke="var(--pal-body)" stroke-width="9" stroke-linecap="round"/>' +
              '<line x1="94" y1="60" x2="110" y2="44" stroke="var(--pal-coral)" stroke-width="4.4" stroke-linecap="round"/>' +
              '<polygon points="109,42 115,40 112,46" fill="var(--pal-spark)"/>'
            : isThinking
              ? '<path d="M84 68 C91 66, 92 58, 84 56 C79 55, 76 58, 78 62" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.6"/>'
              : '<path d="M86 65 C98 72, 102 82, 97 88 C93 92, 87 88, 84 81" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.6" stroke-linejoin="round"/>';
      body =
        '<ellipse cx="60" cy="111" rx="28" ry="4.5" fill="var(--pal-shadow)"/>' +
        '<path d="M34 65 C22 72, 18 82, 23 88 C27 92, 33 88, 36 81" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.6" stroke-linejoin="round"/>' +
        rightArm +
        '<path d="M32 72 C31 44, 42 28, 60 28 C78 28, 89 44, 88 72 C88 89, 81 97, 74 99 L74 106 C74 109, 64 109, 64 106 L64 100 L56 100 L56 106 C56 109, 46 109, 46 106 L46 99 C39 97, 32 89, 32 72 Z" fill="var(--pal-body)" stroke="var(--pal-outline)" stroke-width="1.8" stroke-linejoin="round"/>';
    }

    var extras = '';
    if (isThinking) {
      extras +=
        '<circle cx="95" cy="30" r="2.5" fill="var(--pal-spark)"/>' +
        '<circle cx="103" cy="22" r="3.4" fill="var(--pal-coral)" opacity="0.9"/>' +
        '<circle cx="110" cy="15" r="2.3" fill="var(--pal-spark)" opacity="0.75"/>';
    }
    if (isGrading) {
      extras +=
        '<rect x="82" y="66" width="25" height="31" rx="5" fill="var(--pal-card)" stroke="var(--pal-hairline)" stroke-width="1.8"/>' +
        '<path d="M88 78 L92 82 L101 73" stroke="var(--pal-sage)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<line x1="88" y1="89" x2="101" y2="89" stroke="var(--pal-hairline)" stroke-width="2.1" stroke-linecap="round"/>';
    }
    if (isCelebrating) {
      extras +=
        '<circle cx="17" cy="34" r="3.4" fill="var(--pal-spark)"/>' +
        '<circle cx="104" cy="30" r="3" fill="var(--pal-sage)"/>' +
        '<circle cx="101" cy="78" r="2.5" fill="var(--pal-coral)"/>';
    }

    var book = isReading
      ? '<path d="M34 78 L60 83 L86 78 L84 99 L60 103 L36 99 Z" fill="var(--pal-card)" stroke="var(--pal-hairline)" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<line x1="60" y1="83" x2="60" y2="103" stroke="var(--pal-hairline)" stroke-width="1.5"/>' +
        '<line x1="41" y1="87" x2="54" y2="89" stroke="var(--pal-coral)" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>' +
        '<line x1="66" y1="89" x2="79" y2="87" stroke="var(--pal-sage)" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>'
      : '';

    var mouth = isPeeking
      ? ''
      : isCelebrating
        ? '<path d="M54 66 Q60 73 66 66 Z" fill="var(--pal-eye-white)"/>'
        : '<path d="M55 66 Q60 70.5 65 66" stroke="var(--pal-eye-white)" stroke-width="2.4" stroke-linecap="round"/>';

    var eyeShift = isReading ? ' style="transform:translate3d(0,2.4px,0)"' : '';

    return (
      '<svg class="study-pal-svg" width="' + size + '" height="' + size + '" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<g class="study-pal-figure">' +
      body +
      extras +
      accessory +
      '<g class="study-pal-eye-lid">' +
      '<ellipse cx="47" cy="' + eyeCy + '" rx="8.2" ry="10.2" fill="var(--pal-eye-white)"/>' +
      '<ellipse cx="73" cy="' + eyeCy + '" rx="8.2" ry="10.2" fill="var(--pal-eye-white)"/>' +
      lashes +
      '<g class="study-pal-eyes"' + eyeShift + '>' +
      '<ellipse cx="48" cy="' + pupilCy + '" rx="4.2" ry="5.6" fill="var(--pal-pupil)"/>' +
      '<ellipse cx="72" cy="' + pupilCy + '" rx="4.2" ry="5.6" fill="var(--pal-pupil)"/>' +
      '<circle cx="49.6" cy="' + glintCy + '" r="1.3" fill="#FFFFFF"/>' +
      '<circle cx="73.6" cy="' + glintCy + '" r="1.3" fill="#FFFFFF"/>' +
      '</g></g>' +
      mouth +
      book +
      '</g></svg>'
    );
  }

  function palMarkup(pal, pose, size, opts) {
    opts = opts || {};
    var reduced = isReducedMotion();
    var isReading = pose === 'reading';
    var cls = [
      'study-pal-root',
      'pose-' + pose,
      !reduced && !isReading && pose !== 'celebrating' ? 'can-bob' : '',
      !reduced && !isReading ? 'can-blink' : '',
      opts.interactive ? 'is-interactive' : '',
    ]
      .filter(Boolean)
      .join(' ');
    var tag = opts.interactive ? 'button' : 'div';
    var attrs = opts.interactive
      ? 'type="button" aria-label="' + (opts.ariaLabel || META[pal].name + ', click to wave') + '" data-pal-wave="' + pal + '"'
      : 'aria-hidden="true"';
    return (
      '<' + tag + ' class="' + cls + '" style="width:' + size + 'px;height:' + size + 'px;" ' + attrs + '>' +
      buildPalSvg(pal, pose, size) +
      '</' + tag + '>'
    );
  }

  function bindWaveClicks(doc) {
    if (!doc || doc.__zenoPalClickBound) return;
    doc.__zenoPalClickBound = true;
    doc.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest && ev.target.closest('[data-pal-wave]');
      if (!btn || isReducedMotion()) return;
      var pal = btn.getAttribute('data-pal-wave') || getPal();
      var size = parseInt(btn.style.width, 10) || 64;
      btn.classList.remove('pose-peeking');
      btn.classList.add('pose-waving');
      btn.innerHTML = buildPalSvg(pal, 'waving', size);
      window.setTimeout(function () {
        btn.classList.remove('pose-waving');
        btn.classList.add('pose-peeking');
        btn.innerHTML = buildPalSvg(pal, 'peeking', size);
      }, 1150);
    });
  }

  function renderSettingsPicker(pal, lang, calm) {
    var settingsView = document.getElementById('view-settings');
    if (!settingsView) return;

    var nav = settingsView.querySelector('.settings-nav');
    if (nav && !nav.querySelector('[data-settings-jump="sec-personalization"]')) {
      var tabBtn = document.createElement('button');
      tabBtn.className = 'settings-tab';
      tabBtn.type = 'button';
      tabBtn.setAttribute('data-settings-jump', 'sec-personalization');
      tabBtn.addEventListener('click', function () {
        var target = document.getElementById('sec-personalization');
        if (target) target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });
      nav.insertBefore(tabBtn, nav.firstChild);
    }
    var persTab = nav && nav.querySelector('[data-settings-jump="sec-personalization"]');
    if (persTab) persTab.textContent = lang === 'de' ? 'Personalisierung' : 'Personalization';

    var gradeGroup = document.getElementById('sec-grade');
    if (!gradeGroup || !gradeGroup.parentElement) return;
    var sec = document.getElementById('sec-personalization');
    if (!sec) {
      sec = document.createElement('div');
      sec.className = 'settings-group';
      sec.id = 'sec-personalization';
      gradeGroup.parentElement.insertBefore(sec, gradeGroup);
    }

    var rawMode = 'both';
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'milo' || stored === 'sora' || stored === 'both') rawMode = stored;
    } catch (_) {}

    var heading = lang === 'de' ? 'Lernbegleiter' : 'Study Pal';
    var desc =
      lang === 'de'
        ? 'Wähle Beide, Milo oder Sora als ruhigen Lernbegleiter. Alle Optionen wechseln sofort auf allen Seiten.'
        : 'Choose Both, Milo, or Sora as your calm study companion. Changes apply immediately across every screen.';

    var modeBar =
      '<div style="display:inline-flex;align-items:center;gap:6px;margin-top:8px;margin-bottom:4px" role="group" aria-label="' + heading + '">' +
      ['both', 'milo', 'sora'].map(function (m) {
        var lbl = m === 'both' ? (lang === 'de' ? 'Beide' : 'Both') : META[m].name;
        var isOn = rawMode === m;
        return (
          '<button type="button" data-select-pal="' + m + '" aria-pressed="' + (isOn ? 'true' : 'false') + '" ' +
          'style="padding:5px 12px;border-radius:999px;font-size:0.8rem;font-weight:' + (isOn ? '600' : '500') + ';' +
          'border:1px solid ' + (isOn ? 'var(--accent,#F06449)' : 'var(--hairline,#EAE2D8)') + ';' +
          'background:' + (isOn ? 'var(--accent-soft,rgba(240,100,73,0.10))' : 'transparent') + ';' +
          'color:var(--ink,#292524);cursor:pointer;">' + lbl + '</button>'
        );
      }).join('') +
      '</div>';

    var cards = ['milo', 'sora']
      .map(function (id) {
        var m = META[id];
        var active = rawMode === id || rawMode === 'both';
        var isSole = rawMode === id;
        return (
          '<button type="button" role="radio" aria-checked="' + (isSole ? 'true' : 'false') + '" ' +
          'data-testid="study-pal-option-' + id + '" data-select-pal="' + id + '" ' +
          'class="pal-picker-card' + (active ? ' active' : '') + '">' +
          '<div class="pal-picker-stage">' + palMarkup(id, active ? 'waving' : 'peeking', 80) + '</div>' +
          '<div class="pal-picker-name-row"><span>' + m.name + '</span>' +
          (active ? '<span class="pal-picker-badge">' + (rawMode === 'both' ? (lang === 'de' ? 'Beide' : 'Both') : (lang === 'de' ? 'Aktiv' : 'Active')) + '</span>' : '') +
          '</div>' +
          '<span class="pal-picker-trait">' + m.trait[lang] + '</span>' +
          '<p class="pal-picker-desc">' + m.summary[lang] + '</p>' +
          '<span class="pal-picker-line">"' + COPY[id].greeting[lang] + '"</span>' +
          '</button>'
        );
      })
      .join('');

    var calmTitle =
      lang === 'de'
        ? 'Ruhemodus: Begleiter in Quizzen & Tests ausblenden'
        : 'Calm mode: hide pal during quizzes & tests';
    var calmDesc =
      lang === 'de'
        ? 'Blendet Milo und Sora während Quizzen und Probe-LEKs komplett aus.'
        : 'Keeps quiz and Probe-LEK screens completely distraction-free.';

    sec.innerHTML =
      '<div class="settings-group-head">' +
      '<h2>' + heading + '</h2>' +
      '<p>' + desc + '</p>' +
      modeBar +
      '</div>' +
      '<div class="pal-picker-grid" role="radiogroup" aria-label="' + heading + '">' +
      cards +
      '</div>' +
      '<label class="pal-calm-toggle" data-testid="study-pal-calm-toggle-label">' +
      '<span><span class="pal-calm-toggle-title">' + calmTitle + '</span>' +
      '<span class="pal-calm-toggle-desc">' + calmDesc + '</span></span>' +
      '<input type="checkbox" data-testid="study-pal-calm-toggle" ' + (calm ? 'checked' : '') + ' />' +
      '</label>';

    sec.querySelectorAll('[data-select-pal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setPal(btn.getAttribute('data-select-pal'));
      });
    });

    var calmInput = sec.querySelector('[data-testid="study-pal-calm-toggle"]');
    if (calmInput) {
      calmInput.addEventListener('change', function () {
        setCalmMode(calmInput.checked);
      });
    }
  }

  function renderHome(pal, lang) {
    // Legacy home hero bubble is superseded by the perched Study Desk pals rail in companion/index.html
    var oldBubble = document.getElementById('zenoHomePalBubble');
    if (oldBubble) oldBubble.remove();

    // Replace any legacy fox avatars inside AI Tutor thread replies
    var thread = document.getElementById('homeThread');
    if (thread) {
      thread.querySelectorAll('.reply-pose-box').forEach(function (box) {
        if (!box.querySelector('.study-pal-svg')) {
          box.innerHTML = palMarkup(pal, 'peeking', 36);
        }
      });
    }
  }

  function bindWhiteboardCursor(wb, pal) {
    if (!wb) return;
    var cursor = document.getElementById('zenoWbPalCursor');
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.id = 'zenoWbPalCursor';
      cursor.className = 'pal-wb-cursor-badge';
      cursor.setAttribute('aria-hidden', 'true');
      wb.appendChild(cursor);
    }
    cursor.innerHTML = palMarkup(pal, 'whiteboard', 18) + '<span>' + META[pal].name + '</span>';

    if (wb.__zenoPalCursorBound) return;
    wb.__zenoPalCursorBound = true;
    var active = false;
    wb.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('button,input,textarea,select')) return;
      active = true;
      var rect = wb.getBoundingClientRect();
      cursor.style.display = 'inline-flex';
      cursor.style.transform = 'translate3d(' + Math.round(e.clientX - rect.left + 14) + 'px,' + Math.round(e.clientY - rect.top - 26) + 'px,0)';
    });
    wb.addEventListener('pointermove', function (e) {
      if (!active) return;
      var rect = wb.getBoundingClientRect();
      cursor.style.transform = 'translate3d(' + Math.round(e.clientX - rect.left + 14) + 'px,' + Math.round(e.clientY - rect.top - 26) + 'px,0)';
    });
    var end = function () {
      active = false;
      cursor.style.display = 'none';
    };
    wb.addEventListener('pointerup', end);
    wb.addEventListener('pointercancel', end);
    wb.addEventListener('pointerleave', end);
  }

  function openProbeMiniQuiz(container, lang) {
    var existing = document.getElementById('zenoProbeMiniQuizBox');
    if (existing) {
      existing.remove();
      return;
    }
    var questions = [
      {
        q: lang === 'de' ? 'Was prüfst du bei einer Klausuraufgabe zuerst?' : 'What should you check first on an exam task?',
        opts: lang === 'de'
          ? ['Operator und gegebene Größen', 'Sofort ohne Lesen losrechnen', 'Nur die letzte Zeile']
          : ['Operator and given values', 'Calculate before reading', 'Only the last line'],
        ok: 0,
      },
      {
        q: lang === 'de' ? 'Wie sicherst du Teilpunkte bei Rechenaufgaben?' : 'How do you secure partial credit on calculation tasks?',
        opts: lang === 'de'
          ? ['Nur Endergebnis angeben', 'Jeden Zwischenschritt mit Einheit notieren', 'Schritte weglassen']
          : ['Write only the final number', 'Show each step with units', 'Skip intermediate lines'],
        ok: 1,
      },
      {
        q: lang === 'de' ? 'Letzter Kurzcheck vor der Abgabe:' : 'Final quick check before submitting:',
        opts: lang === 'de'
          ? ['Vorzeichen, Einheiten und Fragestellung abgleichen', 'Direkt zuklappen', 'Alles streichen']
          : ['Verify signs, units, and question prompt', 'Close immediately', 'Cross everything out'],
        ok: 0,
      },
    ];
    var idx = 0;
    var box = document.createElement('div');
    box.id = 'zenoProbeMiniQuizBox';
    box.className = 'pal-miniquiz-box';

    function renderStep() {
      var cur = questions[idx];
      box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<strong style="font-size:0.76rem;color:#F06449;font-family:var(--font-mono,monospace)">' +
        (lang === 'de' ? '3-FRAGEN-MINI-QUIZ' : '3-Q MINI-QUIZ') + ' · ' + (idx + 1) + ' / 3</strong>' +
        '<button type="button" data-mq-close style="background:none;border:none;color:var(--muted);cursor:pointer;font-size:0.78rem">' +
        (lang === 'de' ? 'Schließen' : 'Close') + '</button></div>' +
        '<p style="margin:0 0 6px;font-size:0.86rem;font-weight:600">' + cur.q + '</p>' +
        cur.opts.map(function (o, i) {
          return '<button type="button" class="pal-miniquiz-opt" data-mq-opt="' + i + '">' + o + '</button>';
        }).join('') +
        '<div data-mq-fb style="margin-top:8px;font-size:0.8rem;color:var(--muted)"></div>';

      box.querySelector('[data-mq-close]').addEventListener('click', function () { box.remove(); });
      box.querySelectorAll('[data-mq-opt]').forEach(function (b) {
        b.addEventListener('click', function () {
          var pick = parseInt(b.getAttribute('data-mq-opt'), 10);
          box.querySelectorAll('[data-mq-opt]').forEach(function (other, oi) {
            other.disabled = true;
            if (oi === cur.ok) other.classList.add('ok');
            else if (oi === pick) other.classList.add('miss');
          });
          var fb = box.querySelector('[data-mq-fb]');
          var isOk = pick === cur.ok;
          fb.innerHTML =
            '<span>' + (isOk ? (lang === 'de' ? 'Sauber gelöst.' : 'Clean solve.') : (lang === 'de' ? 'Prüf den markierten Schritt.' : 'Check the highlighted step.')) + '</span> ' +
            '<button type="button" class="pal-mini-btn" style="margin-left:8px" data-mq-next>' +
            (idx >= 2 ? (lang === 'de' ? 'Fertig' : 'Done') : (lang === 'de' ? 'Weiter' : 'Next')) + '</button>';
          fb.querySelector('[data-mq-next]').addEventListener('click', function () {
            if (idx >= 2) box.remove();
            else { idx += 1; renderStep(); }
          });
        });
      });
    }

    renderStep();
    container.insertAdjacentElement('afterend', box);
  }

  function renderAmbientViews(pal, lang, calm) {
    // Whiteboard bottom-left tray + active stroke cursor badge
    var wb = document.getElementById('view-whiteboard');
    if (wb) {
      wb.style.position = 'relative';
      var tray = document.getElementById('zenoWbPalTray');
      if (!tray) {
        tray = document.createElement('div');
        tray.id = 'zenoWbPalTray';
        tray.className = 'pal-whiteboard-tray';
        tray.setAttribute('aria-hidden', 'true');
        wb.appendChild(tray);
      }
      tray.innerHTML =
        palMarkup(pal, 'whiteboard', 40) +
        '<div style="display:flex;flex-direction:column;line-height:1.2">' +
        '<strong style="font-size:0.78rem;color:var(--ink)">' + META[pal].name + '</strong>' +
        '<span style="font-size:0.72rem;color:var(--muted)">' + COPY[pal].whiteboard[lang] + '</span>' +
        '</div>';
      bindWhiteboardCursor(wb, pal);
    }

    // Quizzes banner (hidden when Calm Mode is enabled)
    var quiz = document.getElementById('view-quiz');
    if (quiz) {
      var qBar = document.getElementById('zenoQuizPalBar');
      if (calm) {
        if (qBar) qBar.style.display = 'none';
      } else {
        if (!qBar) {
          qBar = document.createElement('div');
          qBar.id = 'zenoQuizPalBar';
          qBar.className = 'pal-ambient-bar';
          quiz.insertBefore(qBar, quiz.firstChild);
        }
        qBar.style.display = 'flex';
        qBar.innerHTML =
          '<div class="pal-ambient-left">' +
          palMarkup(pal, 'thinking', 46) +
          '<div><strong>' + META[pal].name + '</strong><p>' + COPY[pal].encouragement[lang] + '</p></div></div>';
      }
    }

    // Probe-LEK banner (hidden when Calm Mode is enabled) with Practice 3-Q Mini-Quiz shortcut
    var probe = document.getElementById('view-probelek');
    if (probe) {
      var pBar = document.getElementById('zenoProbePalBar');
      var mqBox = document.getElementById('zenoProbeMiniQuizBox');
      if (calm) {
        if (pBar) pBar.style.display = 'none';
        if (mqBox) mqBox.remove();
      } else {
        if (!pBar) {
          pBar = document.createElement('div');
          pBar.id = 'zenoProbePalBar';
          pBar.className = 'pal-ambient-bar';
          probe.insertBefore(pBar, probe.firstChild);
        }
        pBar.style.display = 'flex';
        pBar.innerHTML =
          '<div class="pal-ambient-left">' +
          palMarkup(pal, 'grading', 48) +
          '<div><strong>' + META[pal].name + ' · Probe-LEK</strong><p>' + COPY[pal].gradeDeveloping[lang] + '</p></div></div>' +
          '<div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">' +
          '<button type="button" class="pal-mini-btn" data-probe-miniquiz>' +
          (lang === 'de' ? '3-Fragen-Mini-Quiz üben' : 'Practice 3-Q Mini-Quiz') +
          '</button>' +
          '<button type="button" data-probe-ask-pal style="padding:6px 11px;border-radius:999px;border:1px solid var(--hairline,#EAE2D8);background:transparent;color:var(--ink,#292524);font-size:0.76rem;font-weight:600;cursor:pointer;">' +
          (lang === 'de' ? META[pal].name + ' fragen' : 'Ask ' + META[pal].name + ' why') +
          '</button></div>';
        var mqBtn = pBar.querySelector('[data-probe-miniquiz]');
        if (mqBtn) {
          mqBtn.addEventListener('click', function () {
            openProbeMiniQuiz(pBar, lang);
          });
        }
        var askBtn = pBar.querySelector('[data-probe-ask-pal]');
        if (askBtn) {
          askBtn.addEventListener('click', function () {
            var homeNav = document.querySelector('.nav-item[data-nav="home"], [data-nav="home"]');
            if (homeNav) homeNav.click();
            else window.location.hash = '#home';
            window.setTimeout(function () {
              var input = document.getElementById('promptInput');
              if (input) {
                input.value = lang === 'de'
                  ? 'Erkläre mir Schritt für Schritt den häufigsten Fehler bei meiner letzten Probe-LEK-Aufgabe.'
                  : 'Walk me step by step through what I missed on my last Probe-LEK question.';
                input.focus();
              }
            }, 80);
          });
        }
      }
    }

    // Notes quiet reading rail (zero bouncing)
    var notes = document.getElementById('view-notes');
    if (notes) {
      var nRail = document.getElementById('zenoNotesPalRail');
      if (!nRail) {
        nRail = document.createElement('div');
        nRail.id = 'zenoNotesPalRail';
        nRail.className = 'pal-notes-quiet-rail';
        nRail.setAttribute('aria-hidden', 'true');
        notes.appendChild(nRail);
      }
      nRail.innerHTML =
        palMarkup(pal, 'reading', 42) +
        '<span class="mono-tag">' + META[pal].name + '</span>';
    }

    // Calendar quiet empty-state companion
    var plan = document.getElementById('view-plan');
    if (plan) {
      var cBar = document.getElementById('zenoPlanPalBar');
      if (!cBar) {
        cBar = document.createElement('div');
        cBar.id = 'zenoPlanPalBar';
        cBar.className = 'pal-ambient-bar';
        plan.appendChild(cBar);
      }
      cBar.innerHTML =
        '<div class="pal-ambient-left">' +
        palMarkup(pal, 'peeking', 44) +
        '<div><strong>' + META[pal].name + '</strong><p>' + COPY[pal].emptyState[lang] + '</p></div></div>';
    }

    // Focus view now uses the dedicated .focus-timer-stage reading GIFs in companion/index.html
    var focus = document.getElementById('view-focus');
    if (focus) {
      var fBar = document.getElementById('zenoFocusPalBar');
      if (fBar) fBar.remove();
      focus.querySelectorAll('.focus-pals-card').forEach(function (el) { el.remove(); });
    }

    // Sidebar subtle Study Pal chip
    var sidebarBottom = document.querySelector('.sidebar-bottom');
    if (sidebarBottom) {
      var chip = document.getElementById('zenoSidebarPalChip');
      if (!chip) {
        chip = document.createElement('button');
        chip.id = 'zenoSidebarPalChip';
        chip.type = 'button';
        chip.className = 'pal-sidebar-peek';
        chip.addEventListener('click', function () {
          var settingsNav = document.querySelector('[data-view="settings"]');
          if (settingsNav) settingsNav.click();
          else window.location.hash = '#settings';
        });
        sidebarBottom.insertBefore(chip, sidebarBottom.firstChild);
      }
      chip.innerHTML =
        palMarkup(pal, 'peeking', 26) +
        '<span class="nav-text">' + META[pal].name + ' · ' + (lang === 'de' ? 'Begleiter' : 'Study Pal') + '</span>';
    }
  }

  function buildLandingPeekHtml(pal, arrowDir, extraCls) {
    var name = META[pal].name;
    var leftArrow =
      arrowDir === 'down-left'
        ? '<svg class="pal-landing-peek-arrow" viewBox="0 0 38 26" fill="none"><path d="M34 5 C22 4, 13 10, 9 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M5 16 L9 22 L15 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : '';
    var rightArrow =
      arrowDir === 'down-right'
        ? '<svg class="pal-landing-peek-arrow" viewBox="0 0 38 26" fill="none"><path d="M4 5 C16 4, 25 10, 29 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M23 18 L29 22 L33 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : '';
    return (
      '<div class="pal-landing-peek ' + extraCls + '">' +
      '<span class="pal-landing-peek-label" aria-hidden="true">' + leftArrow + '<span>' + name + '</span>' + rightArrow + '</span>' +
      palMarkup(pal, 'peeking', 102, { interactive: true, ariaLabel: name + ' study pal, click to wave' }) +
      '</div>'
    );
  }

  function enhanceLandingIframe() {
    var mount = document.getElementById('zeno-mount-landing');
    if (!mount) return;
    var iframe = mount.querySelector('iframe');
    if (!iframe) return;

    function injectIntoFrame() {
      var doc;
      try {
        doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
      } catch (_) {
        return;
      }
      if (!doc || !doc.body) return;
      // If editorial landing already renders native Milo & Sora SVG peeks, do not duplicate
      if (doc.querySelector('.hero-milo, .milo-peek, [data-study-pal="milo"]')) return;

      injectStyles(doc);
      bindWaveClicks(doc);

      var heroVisual = doc.querySelector('.hero-visual');
      if (heroVisual && !doc.getElementById('zeno-landing-milo-peek')) {
        heroVisual.style.position = 'relative';
        var miloWrap = doc.createElement('div');
        miloWrap.innerHTML = buildLandingPeekHtml('milo', 'down-right', 'pal-landing-hero-peek');
        var miloEl = miloWrap.firstElementChild;
        if (miloEl) {
          miloEl.id = 'zeno-landing-milo-peek';
          heroVisual.appendChild(miloEl);
        }
      }

      var gradePanels = doc.querySelectorAll('.mini-preview-panel');
      var targetPanel = gradePanels[gradePanels.length - 1] || doc.getElementById('companion');
      if (targetPanel && !doc.getElementById('zeno-landing-sora-peek')) {
        targetPanel.style.position = 'relative';
        var soraWrap = doc.createElement('div');
        soraWrap.innerHTML = buildLandingPeekHtml('sora', 'down-left', 'pal-landing-sora-peek');
        var soraEl = soraWrap.firstElementChild;
        if (soraEl) {
          soraEl.id = 'zeno-landing-sora-peek';
          targetPanel.insertBefore(soraEl, targetPanel.firstChild);
        }
      }
    }

    iframe.addEventListener('load', injectIntoFrame);
    injectIntoFrame();
  }

  var dockBubbleOpen = true;
  var dockTipIndex = 0;

  function getActiveViewId() {
    var active = document.querySelector('section.view.active');
    if (active && active.id) return active.id.replace(/^view-/, '');
    var hash = (window.location.hash || '').replace(/^#/, '');
    return hash || 'home';
  }

  function renderFloatingDock(pal, lang, calm) {
    var viewId = getActiveViewId();
    var dock = document.getElementById('zenoFloatingPalDock');

    // Hide on Landing Page, Study Desk (home), Calm Focus Timer (focus), and Settings (which already has full cards),
    // and on Quiz/Probe-LEK when Calm Mode is ON
    var hideOnDedicatedView = viewId === 'landing' || viewId === 'home' || viewId === 'focus' || viewId === 'settings';
    var hideForCalm = calm && (viewId === 'quiz' || viewId === 'probelek');
    if (hideOnDedicatedView || hideForCalm) {
      if (dock) dock.style.display = 'none';
      return;
    }

    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'zenoFloatingPalDock';
      dock.className = 'pal-floating-dock';
      dock.setAttribute('data-testid', 'study-pal-floating-dock');
      document.body.appendChild(dock);
    }
    dock.style.display = 'flex';

    var pose =
      viewId === 'whiteboard'
        ? 'whiteboard'
        : viewId === 'quiz'
          ? 'thinking'
          : viewId === 'probelek'
            ? 'grading'
            : viewId === 'notes' || viewId === 'focus'
              ? 'reading'
              : 'waving';

    var lines = [
      viewId === 'home'
        ? computeHomeNudge(pal, lang)
        : viewId === 'whiteboard'
          ? COPY[pal].whiteboard[lang]
          : viewId === 'notes' || viewId === 'focus'
            ? COPY[pal].reading[lang]
            : viewId === 'probelek'
              ? COPY[pal].gradeDeveloping[lang]
              : viewId === 'plan'
                ? COPY[pal].emptyState[lang]
                : COPY[pal].greeting[lang],
      COPY[pal].encouragement[lang],
      COPY[pal].hint[lang],
      COPY[pal].breakLine[lang],
    ];
    var currentLine = lines[dockTipIndex % lines.length];
    var name = META[pal].name;

    var bubbleHtml = dockBubbleOpen
      ? '<div class="pal-speech-bubble" role="status" aria-live="polite" data-testid="study-pal-speech-bubble">' +
        '<span class="pal-speech-name">' + name + '</span>' +
        '<p class="pal-speech-text">' + currentLine + '</p>' +
        '<button type="button" class="pal-speech-close" data-dock-close aria-label="' +
        (lang === 'de' ? 'Sprechblase schließen' : 'Close speech bubble') + '">×</button>' +
        '</div>'
      : '';

    dock.innerHTML =
      bubbleHtml +
      '<button type="button" class="pal-floating-char-btn" data-dock-char aria-label="' +
      (lang === 'de' ? name + ': Tipp anzeigen oder winken' : name + ': show nudge or wave') + '">' +
      palMarkup(pal, pose, 92) +
      '</button>';

    var closeBtn = dock.querySelector('[data-dock-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        dockBubbleOpen = false;
        renderFloatingDock(getPal(), getLang(), getCalmMode());
      });
    }
    var charBtn = dock.querySelector('[data-dock-char]');
    if (charBtn) {
      charBtn.addEventListener('click', function () {
        dockBubbleOpen = true;
        dockTipIndex = (dockTipIndex + 1) % 4;
        renderFloatingDock(getPal(), getLang(), getCalmMode());
      });
    }
  }

  function renderAll() {
    var pal = getPal();
    var lang = getLang();
    var calm = getCalmMode();
    injectStyles(document);
    bindWaveClicks(document);
    renderSettingsPicker(pal, lang, calm);
    renderHome(pal, lang);
    renderAmbientViews(pal, lang, calm);
    renderFloatingDock(pal, lang, calm);
    enhanceLandingIframe();
  }

  function boot() {
    renderAll();

    var rootObs = new MutationObserver(function () {
      renderAll();
    });
    rootObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang', 'data-theme', 'data-motion'],
    });

    // Update floating character pose & speech bubble when switching active view
    var mainEl = document.querySelector('main') || document.body;
    if (mainEl) {
      var viewObs = new MutationObserver(function () {
        renderFloatingDock(getPal(), getLang(), getCalmMode());
      });
      viewObs.observe(mainEl, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    window.addEventListener('hashchange', function () {
      dockTipIndex = 0;
      renderFloatingDock(getPal(), getLang(), getCalmMode());
    });

    var landingMount = document.getElementById('zeno-mount-landing');
    if (landingMount) {
      var frameObs = new MutationObserver(function () {
        enhanceLandingIframe();
      });
      frameObs.observe(landingMount, { childList: true, subtree: true });
    }

    var thread = document.getElementById('homeThread');
    if (thread) {
      var syncThreadPals = function () {
        var pal = getPal();
        thread.querySelectorAll('.reply-pose-box').forEach(function (box) {
          var msg = box.closest('.chat-msg, .reply-card');
          var isThinking = !!(msg && (msg.querySelector('.typing-dots, .stream-cursor, .loading-shimmer') || msg.classList.contains('is-loading')));
          var desiredPose = isThinking ? 'thinking' : 'peeking';
          var currentPose = box.getAttribute('data-pal-pose');
          var currentPal = box.getAttribute('data-pal-id');
          if (currentPose !== desiredPose || currentPal !== pal || !box.querySelector('.study-pal-svg')) {
            box.setAttribute('data-pal-pose', desiredPose);
            box.setAttribute('data-pal-id', pal);
            box.innerHTML = palMarkup(pal, desiredPose, 36);
          }
        });
      };
      var threadObs = new MutationObserver(syncThreadPals);
      threadObs.observe(thread, { childList: true, subtree: true });
      syncThreadPals();
    }

    window.addEventListener(CHANGE_EVENT, renderAll);
    window.addEventListener(CALM_EVENT, renderAll);
    window.addEventListener('storage', function (ev) {
      if (ev.key === STORAGE_KEY || ev.key === CALM_KEY || ev.key === 'zeno-lang') renderAll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
