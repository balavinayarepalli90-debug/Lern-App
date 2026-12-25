/**
 * Zeno Core: shared runtime loaded once in the shell <head> before first paint.
 * Same-origin srcdoc module iframes reuse window.parent.ZenoCore.
 */
(function (global) {
  'use strict';

  var STORAGE_KEYS = {
    theme: 'zeno-theme',
    lang: 'zeno-lang',
    sidebarMode: 'zeno-sidebar-mode',
    prefs: 'zeno-prefs-v1',
    grade: 'zeno-grade',
    overrides: 'zeno-overrides',
    widgets: 'zeno-widgets-v1',
    tests: 'zeno-test-dates-v1',
    teacherDna: 'zeno-teacher-dna-v1',
    threads: 'zeno-chat-threads-v1',
    pinnedSpick: 'zeno-pinned-spickzettel',
    customFlashcards: 'zeno-custom-flashcards',
    srState: 'zeno-sr-v1',
    probeHistory: 'zeno-probelek-history-v1',
    focusTimer: 'zeno-focus-timer-v1'
  };

  var API_ENDPOINT = (function () {
    try {
      var override = global.__ZENO_API_URL__;
      if (typeof override === 'string' && override.trim()) return override.trim();
    } catch (_) {}
    return 'https://zeno-helium-api.vercel.app/api/gemini/tutor';
  })();

  var sameOriginTutor = null;

  async function tutorEndpoint() {
    if (sameOriginTutor !== null) return sameOriginTutor ? '/api/gemini/tutor' : API_ENDPOINT;
    try {
      var health = await global.fetch('/api/health', { credentials: 'same-origin' });
      var type = String(health.headers.get('content-type') || '');
      if (health.ok && type.indexOf('json') !== -1) {
        var body = await health.json();
        sameOriginTutor = Boolean(body && body.status === 'ok');
      } else {
        sameOriginTutor = false;
      }
    } catch (_) {
      sameOriginTutor = false;
    }
    return sameOriginTutor ? '/api/gemini/tutor' : API_ENDPOINT;
  }

  function migrateStorage() {
    var ls;
    try { ls = global.localStorage; } catch (_) { return; }
    if (!ls) return;

    var pairs = [
      ['zeno-app-theme', STORAGE_KEYS.theme],
      ['zeno_lang', STORAGE_KEYS.lang],
      ['zeno-sidebar-mode-v2', STORAGE_KEYS.sidebarMode]
    ];
    for (var i = 0; i < pairs.length; i++) {
      var oldKey = pairs[i][0];
      var newKey = pairs[i][1];
      try {
        var oldVal = ls.getItem(oldKey);
        var curVal = ls.getItem(newKey);
        if (oldVal !== null && (curVal === null || curVal === '')) {
          ls.setItem(newKey, oldVal);
        }
        if (oldVal !== null) {
          if (oldKey === 'zeno-app-theme' && (oldVal === 'dark' || oldVal === 'light')) {
            try {
              var rawPrefs = ls.getItem(STORAGE_KEYS.prefs);
              var parsedPrefs = rawPrefs ? JSON.parse(rawPrefs) : {};
              if (parsedPrefs && typeof parsedPrefs === 'object' && (!parsedPrefs.themeMode || parsedPrefs.themeMode === 'system')) {
                parsedPrefs.themeMode = oldVal;
                ls.setItem(STORAGE_KEYS.prefs, JSON.stringify(parsedPrefs));
              }
            } catch (_) {}
          }
          ls.removeItem(oldKey);
        }
      } catch (_) {}
    }

    try {
      var t = ls.getItem(STORAGE_KEYS.theme);
      if (t === 'dark' || t === 'light') {
        global.document.documentElement.setAttribute('data-theme', t);
      }
      var l = ls.getItem(STORAGE_KEYS.lang);
      if (l === 'de' || l === 'en') {
        global.document.documentElement.lang = l;
      }
    } catch (_) {}
  }

  // Run migration immediately before first paint when loaded in shell.
  migrateStorage();

  var SUBJECTS = [
    { code: 'MATH', quizId: 'math', calId: 'ma', probeId: 'math', en: 'Mathematics', de: 'Mathematik', shortEn: 'Math', shortDe: 'Mathe', dot: 'slate', color: '#4A6FA5', aliases: ['math', 'maths', 'mathematics', 'mathe', 'mathematik', 'ma'] },
    { code: 'PHYS', quizId: 'physics', calId: 'ph', probeId: 'phys', en: 'Physics', de: 'Physik', shortEn: 'Physics', shortDe: 'Physik', dot: 'coral', color: '#F06449', aliases: ['phys', 'physics', 'physik', 'ph'] },
    { code: 'DEU', quizId: 'german', calId: 'deu', probeId: 'deu', en: 'German', de: 'Deutsch', shortEn: 'German', shortDe: 'Deutsch', dot: 'coral', color: '#D95D44', aliases: ['deu', 'german', 'deutsch', 'de'] },
    { code: 'BIO', quizId: 'biology', calId: 'bio', probeId: 'bio', en: 'Biology', de: 'Biologie', shortEn: 'Biology', shortDe: 'Biologie', dot: 'sage', color: '#3B7D6D', aliases: ['bio', 'biology', 'biologie'] },
    { code: 'ENG', quizId: 'english', calId: 'eng', probeId: 'eng', en: 'English', de: 'Englisch', shortEn: 'English', shortDe: 'Englisch', dot: 'sage', color: '#2F826A', aliases: ['eng', 'english', 'englisch', 'en'] },
    { code: 'HIST', quizId: 'history', calId: 'ges', probeId: 'hist', en: 'History', de: 'Geschichte', shortEn: 'History', shortDe: 'Geschichte', dot: 'amber', color: '#C98A1A', aliases: ['hist', 'history', 'geschichte', 'ges'] },
    { code: 'FRZ', quizId: 'french', calId: 'frz', probeId: 'frz', en: 'French', de: 'Französisch', shortEn: 'French', shortDe: 'Französisch', dot: 'slate', color: '#4A7BC4', aliases: ['frz', 'french', 'französisch', 'franzoesisch', 'fr'] },
    { code: 'GEO', quizId: 'geography', calId: 'geo', probeId: 'geo', en: 'Geography', de: 'Geografie', shortEn: 'Geography', shortDe: 'Geografie', dot: 'sage', color: '#3B7D6D', aliases: ['geo', 'geography', 'geografie', 'geographie', 'erdkunde'] },
    { code: 'PB', quizId: 'politics', calId: 'pb', probeId: 'pb', en: 'Politics & Civics', de: 'Politische Bildung', shortEn: 'Politics', shortDe: 'PB', dot: 'slate', color: '#4674B8', aliases: ['pb', 'politics', 'civics', 'politik', 'politische bildung'] },
    { code: 'WAT', quizId: 'economy', calId: 'wat', probeId: 'wat', en: 'Economy & Tech', de: 'Wirtschaft & Technik', shortEn: 'Economy', shortDe: 'WAT', dot: 'amber', color: '#D99B26', aliases: ['wat', 'economy', 'economics', 'tech', 'wirtschaft', 'technik'] },
    { code: 'LER', quizId: 'ethics', calId: 'ler', probeId: 'ler', en: 'Ethics & Religion', de: 'Ethik / LER', shortEn: 'Ethics', shortDe: 'LER', dot: 'charcoal', color: '#6B655F', aliases: ['ler', 'ethics', 'ethik', 'religion', 'werte'] }
  ];

  function getAllSubjectCodes() {
    return SUBJECTS.map(function (s) { return s.code; });
  }

  function findSubject(input) {
    if (!input) return null;
    var norm = String(input).trim().toLowerCase();
    if (!norm || norm === 'all' || norm === 'general' || norm === 'allgemein') return null;
    for (var i = 0; i < SUBJECTS.length; i++) {
      var s = SUBJECTS[i];
      if (
        s.code.toLowerCase() === norm ||
        s.quizId === norm ||
        s.calId === norm ||
        s.probeId === norm ||
        s.en.toLowerCase() === norm ||
        s.de.toLowerCase() === norm ||
        s.shortEn.toLowerCase() === norm ||
        s.shortDe.toLowerCase() === norm
      ) {
        return s;
      }
      if (s.aliases.indexOf(norm) !== -1) return s;
    }
    for (var j = 0; j < SUBJECTS.length; j++) {
      var sb = SUBJECTS[j];
      for (var k = 0; k < sb.aliases.length; k++) {
        var al = sb.aliases[k];
        if (al.length >= 3 && (norm.indexOf(al) !== -1 || al.indexOf(norm) !== -1)) {
          return sb;
        }
      }
    }
    return null;
  }

  function getActiveSubjectCodes() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEYS.prefs);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && Array.isArray(p.activeSubjects)) {
          var valid = p.activeSubjects
            .map(function (c) { return String(c || '').toUpperCase().trim(); })
            .filter(function (c) {
              return SUBJECTS.some(function (s) { return s.code === c; });
            });
          return valid.length ? valid : getAllSubjectCodes();
        }
      }
    } catch (_) {}
    return getAllSubjectCodes();
  }

  function getActiveSubjects(overrideCodes) {
    var codes = Array.isArray(overrideCodes) ? overrideCodes.map(function (c) { return String(c).toUpperCase(); }) : getActiveSubjectCodes();
    var filtered = SUBJECTS.filter(function (s) { return codes.indexOf(s.code) !== -1; });
    return filtered.length ? filtered : SUBJECTS.slice();
  }

  function getLang() {
    var l = (global.document && global.document.documentElement && global.document.documentElement.lang) || '';
    if (!l) {
      try { l = global.localStorage.getItem(STORAGE_KEYS.lang) || 'en'; } catch (_) { l = 'en'; }
    }
    return String(l).toLowerCase().indexOf('de') === 0 ? 'de' : 'en';
  }

  function subjectLabel(codeOrId, lang) {
    var l = (lang || getLang()) === 'de' ? 'de' : 'en';
    var s = findSubject(codeOrId);
    if (s) return s[l];
    if (String(codeOrId || '').toUpperCase() === 'GENERAL') return l === 'de' ? 'Allgemein' : 'General';
    return String(codeOrId || (l === 'de' ? 'Allgemein' : 'General'));
  }

  function subjectShort(codeOrId, lang) {
    var l = (lang || getLang()) === 'de' ? 'de' : 'en';
    var s = findSubject(codeOrId);
    if (s) return l === 'de' ? s.shortDe : s.shortEn;
    if (String(codeOrId || '').toUpperCase() === 'GENERAL') return l === 'de' ? 'Allgemein' : 'General';
    return String(codeOrId || '');
  }

  function subjectMatches(expectedCodeOrName, actualName) {
    var exp = findSubject(expectedCodeOrName);
    if (!exp) return true;
    if (!actualName) return false;
    var act = findSubject(actualName);
    if (act) return act.code === exp.code;
    var lower = String(actualName).toLowerCase();
    return exp.aliases.some(function (a) { return a.length >= 3 && lower.indexOf(a) !== -1; });
  }

  var isMac = (function () {
    try {
      var nav = global.navigator || {};
      var plat = (nav.userAgentData && nav.userAgentData.platform) || nav.platform || nav.userAgent || '';
      return /mac|iphone|ipad|ipod/i.test(plat);
    } catch (_) {
      return false;
    }
  })();

  function shortcutText(key) {
    var k = String(key || 'K').toUpperCase();
    return isMac ? ('\u2318' + k) : ('Ctrl+' + k);
  }

  function mapApiError(status, err, lang) {
    var de = (lang || getLang()) === 'de';
    if (global.navigator && global.navigator.onLine === false) {
      return de
        ? 'Du bist offline. Prüfe deine Verbindung und tippe auf Erneut versuchen.'
        : 'You appear to be offline. Check your connection and tap Retry.';
    }
    if (err && err.name === 'AbortError') {
      return de
        ? 'Die Anfrage hat zu lange gedauert oder wurde abgebrochen. Bitte versuche es erneut.'
        : 'The request timed out or was cancelled. Please try again.';
    }
    if (status === 401 || status === 403) {
      return de
        ? 'Zugriff verweigert (' + status + '). Bitte melde dich an oder versuche es erneut.'
        : 'Request was not authorized (' + status + '). Please sign in or try again.';
    }
    if (status === 429) {
      return de
        ? 'Zu viele Anfragen in kurzer Zeit (429). Bitte warte kurz und versuche es erneut.'
        : 'Too many requests right now (429). Please wait a few seconds and retry.';
    }
    if (status === 504) {
      return de
        ? 'Zeitüberschreitung beim KI-Server (504). Bitte versuche es erneut.'
        : 'The AI server timed out (504). Please try again.';
    }
    if (status >= 500) {
      return de
        ? 'Der KI-Dienst hat gerade ein vorübergehendes Problem (' + status + '). Bitte versuche es gleich noch einmal.'
        : 'The AI service hit a temporary error (' + status + '). Please retry in a moment.';
    }
    if (status >= 400) {
      return de
        ? 'Die Anfrage konnte nicht verarbeitet werden (HTTP ' + status + ').'
        : 'The request could not be processed (HTTP ' + status + ').';
    }
    return de
      ? 'Antwort konnte nicht geladen werden. Bitte prüfe deine Verbindung und versuche es erneut.'
      : 'Could not load a reply. Please check your connection and try again.';
  }

  /**
   * Centralized API helper that always executes fetch in the top-level shell window
   * (so srcdoc iframes still send a valid Origin header in every browser).
   */
  async function callTutor(payload, opts) {
    var options = opts || {};
    var timeoutMs = typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : 28000;
    var lang = options.lang || getLang();
    var hostWin = global;
    try {
      if (global.top && global.top.fetch && global.top.location.origin === global.location.origin) {
        hostWin = global.top;
      }
    } catch (_) {}

    var token = '';
    try {
      if (typeof options.token === 'string' && options.token) {
        token = options.token;
      } else if (typeof hostWin.__zenoGetAuthToken === 'function') {
        token = (await hostWin.__zenoGetAuthToken()) || '';
      }
    } catch (_) {}

    var controller = new hostWin.AbortController();
    var timedOut = false;
    var timer = hostWin.setTimeout(function () {
      timedOut = true;
      try { controller.abort(); } catch (_) {}
    }, timeoutMs);

    var onExternalAbort = function () {
      try { controller.abort(); } catch (_) {}
    };
    if (options.signal) {
      if (options.signal.aborted) {
        hostWin.clearTimeout(timer);
        return { ok: false, status: 0, data: null, error: mapApiError(0, { name: 'AbortError' }, lang), aborted: true };
      }
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      var headers = {
        'Content-Type': 'application/json',
        'x-lernheft-ai-consent': '1'
      };
      if (token) headers.Authorization = 'Bearer ' + token;

      var endpoint = await tutorEndpoint();
      var res = await hostWin.fetch(endpoint, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload || {}),
        signal: controller.signal
      });

      var rawText = '';
      try { rawText = await res.text(); } catch (_) {}

      if (!res.ok) {
        return { ok: false, status: res.status, data: null, error: mapApiError(res.status, null, lang) };
      }

      var json = null;
      try {
        json = rawText ? JSON.parse(rawText) : null;
      } catch (_) {
        return {
          ok: false,
          status: 502,
          data: null,
          error: lang === 'de'
            ? 'Ungültige Antwort vom KI-Server erhalten. Bitte versuche es erneut.'
            : 'Received an invalid response from the AI server. Please try again.'
        };
      }

      if (!json || typeof json !== 'object' || !json.data) {
        return {
          ok: false,
          status: 502,
          data: null,
          error: lang === 'de'
            ? 'Die KI-Antwort war leer. Bitte versuche es erneut.'
            : 'The AI response was empty. Please try again.'
        };
      }

      return { ok: true, status: res.status, data: json.data, error: '' };
    } catch (err) {
      var isAbort = timedOut || (err && err.name === 'AbortError');
      return {
        ok: false,
        status: 0,
        data: null,
        error: mapApiError(0, isAbort ? { name: 'AbortError' } : err, lang),
        aborted: Boolean(options.signal && options.signal.aborted && !timedOut),
        timedOut: timedOut
      };
    } finally {
      hostWin.clearTimeout(timer);
      if (options.signal) {
        try { options.signal.removeEventListener('abort', onExternalAbort); } catch (_) {}
      }
    }
  }

  // Inline SVG paths for Lucide icons used in Plan and Probe-LEK (eliminates unpkg CDN)
  var LUCIDE_PATHS = {
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevrons-up-down': '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'more-horizontal': '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'pencil': '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    'home': '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    'file-spreadsheet': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
    'pen-tool': '<path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"/><path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18"/><path d="m2.3 2.3 7.286 7.286"/><circle cx="11" cy="11" r="2"/>',
    'calendar': '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    'bar-chart-2': '<line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/>',
    'menu': '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    'maximize-2': '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'camera': '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    'pause': '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    'play': '<polygon points="6 3 20 12 6 21 6 3"/>',
    'eye': '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>'
  };

  function renderIcons(rootDoc) {
    var doc = rootDoc || global.document;
    if (!doc || !doc.querySelectorAll) return;
    var nodes = doc.querySelectorAll('i[data-lucide]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var name = el.getAttribute('data-lucide');
      var inner = LUCIDE_PATHS[name];
      if (!inner) continue;
      var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', '24');
      svg.setAttribute('height', '24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      var cls = el.getAttribute('class') || '';
      svg.setAttribute('class', ('lucide lucide-' + name + ' ' + cls).trim());
      svg.innerHTML = inner;
      if (el.parentNode) el.parentNode.replaceChild(svg, el);
    }
  }

  // Unified EN/DE Dictionary (zero em-dashes)
  var I18N = {
    en: {
      newChat: 'New Chat',
      chatHistory: 'Chat History',
      navHome: 'Tutor',
      navLibrary: 'Chat Library',
      navNotes: 'Notes & PDFs',
      groupTools: 'Study Tools',
      navBoard: 'Whiteboard',
      navQuiz: 'Quizzes & Cards',
      navPlan: 'Calendar',
      navSpick: 'Spickzettel',
      navFocus: 'Focus Timer',
      navProbe: 'Probe-LEK',
      navTeacher: 'Teacher DNA',
      navSettings: 'Settings',
      navShowcase: 'About Zeno',
      footerShowcase: 'About Zeno',
      footerPrivacy: 'Privacy',
      signIn: 'Sign in',
      signOut: 'Sign out',
      guestLabel: 'Guest',
      composerPlaceholder: 'Ask across your notes, PDFs, or the web...',
      modeAuto: 'Auto',
      modeStep: 'Step-by-Step',
      modeQuick: 'Quick',
      plusSearchNotes: 'Search Your Notes',
      plusSearchEnc: 'Search Encyclopedia',
      plusSearchWeb: 'Search Web',
      plusUpload: 'Upload material',
      plusWhiteboard: 'Open Whiteboard',
      chipZellatmung: 'Cellular respiration',
      chipPhotosynthesis: 'Photosynthesis',
      chipOhm: "Ohm's Law",
      chipPasse: 'Passé composé',
      cmdkPill: 'Quick jump...',
      cmdkPillShort: 'Search',
      cmdkPlaceholder: 'Jump to module, subject, board, exam, or action...',
      widgetExam: 'Next Exam',
      widgetFocus: 'Focus Timer',
      widgetGoal: "Today's Goal",
      widgetRecent: 'Recent Chat',
      widgetProgress: "Today's Progress",
      widgetSubject: 'Subject Shortcut',
      noTestsPlanned: 'No upcoming tests · Tap to add',
      noGoalSet: 'Tap to set a study goal',
      noRecentChat: 'No recent chats yet',
      libKicker: 'Archive',
      libTitle: 'Chat Library',
      libDesc: 'Saved explanations sorted by subject, ready to revisit before an exam.',
      libSearchPh: 'Search threads, formulas, or pages...',
      libEmpty: 'No saved chats yet. Ask Zeno a question to start your archive.',
      libNoMatch: 'No chats match your filter.',
      notesSubtabDocs: 'Notes & PDFs',
      notesSubtabSpick: 'Spickzettel Studio',
      notesTitle: 'Notes & PDFs',
      allFolders: '← All folders',
      newFolderBtn: '+ New Folder',
      deleteFolderBtn: 'Delete folder',
      uploadBtn: '+ Upload',
      noFoldersMsg: 'No folders yet. Create one for each subject you need.',
      unassignedLabel: 'Unassigned notes & PDFs',
      spickKicker: 'One-Page Sheet',
      spickTitle: 'A4 Spickzettel Studio',
      spickDesc: 'Printable warm-paper summary sheets built from your pinned terms and subject notes.',
      spickStd: 'Standard',
      spickCmp: 'Compact',
      spickPrint: 'Print A4',
      spickAddCard: '+ Add note',
      spickEmptyTitle: 'Your sheet is ready',
      spickEmptyBody: 'Pin key terms or formulas from Tutor Chat, upload notes in this subject, or add a custom card to build your printable A4 summary.',
      spickPinnedTitle: 'Pinned from Tutor Chat',
      spickNotesHeading: 'From Your Notes',
      planKicker: 'Schedule',
      planTitle: 'Calendar',
      tabCalendar: 'Calendar',
      tabTests: 'Tests',
      tabGrades: 'Grades',
      testsTitle: 'Upcoming Tests',
      testsSub: 'Chronological test dates grouped by month, synced with your calendar.',
      addTestBtn: '+ Add test date',
      testsEmpty: 'No tests yet. Add one here or pick a day in Calendar.',
      testsUpcoming: 'Upcoming',
      testsPast: 'Past',
      addTestTitle: 'Add test',
      editTestTitle: 'Edit test',
      addTestDesc: 'Saved locally and synced across Calendar and Tests.',
      testTitleLabel: 'Test title',
      testTitlePlaceholder: 'e.g. Optics LEK',
      testDateLabel: 'Date',
      testTimeLabel: 'Time / Room (optional)',
      testTimePlaceholder: 'e.g. 09:45 · Rm 204',
      testSubjectLabel: 'Subject',
      testTopicLabel: 'Topic (optional)',
      testTopicPlaceholder: 'e.g. Refraction, concave mirrors',
      testGradeLabel: 'Grade (optional, 1-6)',
      testGradePlaceholder: 'e.g. 2.0',
      testPointsLabel: 'Points (optional, 0-15)',
      testPointsPlaceholder: 'e.g. 12',
      saveTestBtn: 'Save test',
      addGradeBtn: '+ Add Grade',
      addGradeTitle: 'Add grade',
      addGradeSub: 'Stored locally. Updates your weighted average and predicted grade automatically.',
      saveGradeBtn: 'Save grade',
      gradesEmpty: 'No grades yet. Tell Zeno in chat or add one here.',
      overallAvg: 'Overall average',
      totalCredits: 'Total weight',
      predicted: 'Prediction',
      needsExam: 'Needs 1 exam',
      subjectLabel: 'Subject',
      titleLabel: 'Title',
      categoryLabel: 'Category & weight',
      customWeightLabel: 'Custom weight (optional)',
      dateLabel: 'Date',
      catExam: 'Written Exam (2.0×)',
      catOral: 'Oral / Class (1.5×)',
      catQuiz: 'Quiz / Test (1.0×)',
      catHomework: 'Homework / Project (0.5×)',
      focusKicker: 'Deep Work',
      focusTitle: 'Calm Focus Timer',
      focusDesc: 'Quiet timed blocks with no intrusive notifications.',
      focusStart: 'Start session',
      focusPause: 'Pause',
      focusResume: 'Resume',
      focusReset: 'Reset',
      focusReady: 'Ready',
      focusRunning: 'Running',
      focusPaused: 'Paused',
      focusDone: 'Session complete',
      settingsKicker: 'Configuration',
      settingsTitle: 'Settings',
      settingsDesc: 'Configure your grade, tutor behavior, appearance, and local data preferences.',
      resetGradeDefaultsBtn: 'Reset to grade defaults',
      settingsTabGrade: 'Grade & School',
      settingsTabFeatures: 'Features',
      settingsTabWidgets: 'Home Widgets',
      settingsTabTutor: 'Tutor & AI',
      settingsTabAppearance: 'Appearance',
      settingsTabPrivacy: 'Privacy & Data',
      plansTab: 'Plans',
      secGradeTitle: 'Grade & School Profile',
      secGradeDesc: 'Sets default curriculum tools, grading format, and active subject shelf.',
      gradeLevelLabel: 'Grade level (Grade 1 to 13)',
      bandPrimary: 'Primary school',
      bandMiddle: 'Middle school',
      bandUpper: 'Upper secondary',
      schoolTrackLabel: 'School track',
      schoolTrackDesc: 'Tailors exam phrasing and calendar labels.',
      gradingScaleLabel: 'Grading scale',
      gradingScaleDesc: 'Switch between German 1 to 6 grades and 0 to 15 Oberstufe points.',
      grading16: '1 to 6',
      grading015: '0 to 15 pts',
      activeSubjectsLabel: 'Active subjects (11 German school subjects)',
      activeSubjectsDesc: 'Select the subjects you are taking this term. Filters Library, Tests, Notes, Upload, and Quizzes.',
      secFeaturesTitle: 'Grade-Unlocked Features',
      secFeaturesDesc: 'Auto-enabled by grade with full manual override and instant sidebar sync.',
      secWidgetsTitle: 'Home Widgets',
      secWidgetsDesc: 'Choose up to 3 compact widgets shown at the top of your Home desk.',
      resetWidgetsBtn: 'Reset widgets to defaults',
      widgetMaxToast: 'Up to 3 Home widgets can be visible at once. Turn one off first.',
      secTutorTitle: 'Tutor & AI Behavior',
      secTutorDesc: 'Control default response style, sources, and citation density.',
      defaultReplyStyle: 'Default reply style',
      defaultReplyStyleDesc: 'Choose between guided Socratic hints or concise answers.',
      useYourNotes: 'Use Your Notes',
      useYourNotesDesc: 'Prioritize uploaded handouts and saved summaries first.',
      useEnc: 'Use Encyclopedia PDFs',
      useEncDesc: 'Pull verified references from the 11-subject shelf.',
      useWeb: 'Use Web Search',
      useWebDesc: 'Fall back to web sources when notes have no match.',
      citationFormat: 'Citation format',
      citationFormatDesc: 'Compact subject label or full page anchor tag.',
      citationCompact: 'Compact',
      citationFull: 'Full #page=N',
      explanationDepth: 'Explanation depth',
      explanationDepthDesc: 'Adjust technical detail in step summaries.',
      depthSimple: 'Simple',
      depthStandard: 'Standard',
      depthDeep: 'Deep',
      respLang: 'Response language',
      respLangDesc: 'Match prompt automatically or lock to DE or EN.',
      dnaKicker: 'Pattern Notes',
      dnaTitle: 'Teacher DNA',
      dnaDesc: 'Quiet notes on how each class grades written answers and lab steps.',
      dnaHint: 'Customize teacher emphasis and traps: Zeno applies them automatically per subject.',
      dnaAddBtn: '+ Add teacher',
      dnaModalAddTitle: 'Add Teacher DNA',
      dnaModalEditTitle: 'Edit Teacher DNA',
      dnaColClass: 'Class',
      dnaColEmphasis: 'Recurring emphasis',
      dnaColTrap: 'Deduction trap',
      dnaColActions: 'Actions',
      dnaFieldSubject: 'Subject',
      dnaFieldCustomSubject: 'Custom subject name',
      dnaFieldTeacher: 'Teacher name (optional)',
      dnaFieldEmphasis: 'Recurring emphasis',
      dnaFieldTrap: 'Common deduction trap',
      dnaEditBtn: 'Edit',
      dnaRemoveBtn: 'Remove',
      dnaSaveBtn: 'Save entry',
      secAppearTitle: 'Appearance & Accessibility',
      secAppearDesc: 'Tune color scheme, accent tone, readability, and whiteboard paper style.',
      colorThemeLabel: 'Color theme',
      colorThemeDesc: 'Follow your OS or lock light/dark paper mode.',
      themeSystem: 'System',
      themeLight: 'Light',
      themeDark: 'Dark',
      sbLabel: 'Sidebar behavior',
      sbDesc: 'Choose whether the desktop sidebar stays pinned, shows icons only, or auto-hides.',
      sbPinned: 'Pinned',
      sbIcons: 'Icons only',
      sbAutohide: 'Auto-hide',
      accentLabel: 'Accent color',
      accentDesc: 'Subtle active indicator and primary action color.',
      accentCoral: 'Coral',
      accentAmber: 'Amber',
      accentSage: 'Sage',
      accentSlate: 'Slate',
      textSizeLabel: 'Text size',
      textSizeDesc: 'Scale body copy across all workspace views.',
      sizeSmall: 'Small',
      sizeDefault: 'Default',
      sizeLarge: 'Large',
      interfaceLangLabel: 'Interface language',
      interfaceLangDesc: 'Switch workspace language between English and German across all views.',
      contrastLabel: 'High-contrast borders & text',
      contrastDesc: 'Strengthens divider lines and muted text readability.',
      dyslexicLabel: 'Dyslexic-friendly spacing',
      dyslexicDesc: 'Opens letter spacing, word spacing, and line height.',
      motionLabel: 'Reduced motion',
      motionDesc: 'Disables subtle UI transitions across the workspace.',
      wbPatternLabel: 'Whiteboard paper pattern',
      wbPatternDesc: 'Updates the full-bleed whiteboard paper texture live.',
      wbBlank: 'Blank',
      wbDots: 'Dots',
      wbRuled: 'Ruled',
      wbGrid: 'Grid',
      secPrivacyTitle: 'Privacy & Data',
      secPrivacyDesc: 'Study data stays in your browser by default. Signing in with Firebase Auth is optional.',
      accountLabel: 'Account',
      guestStorageDesc: 'Sign in with email/password or Google via Firebase Auth to use your Zeno account, or continue as a guest. Preferences, chats, grades, and test dates are saved locally in this browser and can be exported or cleared anytime.',
      dsgvoNoteTitle: 'Art. 8 DSGVO privacy note:',
      dsgvoNoteBody: 'Zeno sets no advertising or tracking cookies. In guest mode, no account credentials are collected and all study data remains in browser storage. If you choose to sign in, Firebase Authentication processes your email and sign-in token solely for account access.',
      exportBtn: 'Export settings JSON',
      clearHistBtn: 'Clear chat history',
      resetAllBtn: 'Reset all defaults',
      plansHeading: 'Plans',
      plansSub: 'Current preview: Desk. Pricing below is a placeholder with no checkout or billing.',
      planCurrentPill: 'Current preview',
      planPopularPill: 'Most popular',
      planPreviewPill: 'Preview tier',
      planClassPill: 'School / Family',
      planFreePreview: 'Free during preview',
      planPricePlaceholder: 'Coming soon',
      planDeskDesc: 'Custom subject folders, local Notes & PDFs, basic AI chat, Calendar, Tests & Whiteboard.',
      planFocusDesc: 'Unlimited uploads & silent AI database, Encyclopedia PDF page citations, A4 Spickzettel Studio, Grade & credit predictions.',
      planScholarDesc: 'Probe-LEK exam predictor & rubric grading, Teacher DNA patterns, unlimited multi-topic Whiteboard boards, priority tutor speed.',
      planClassDesc: 'Multi-student seats, shared subject folders, school-safe privacy controls (DSGVO Art. 8), teacher/parent overview.',
      uploadModalTitle: 'Upload & Index',
      uploadModalDesc: 'Files and notes are sorted automatically and indexed locally for the AI Tutor.',
      uploadContentType: 'Content type',
      uploadSubjectFolder: 'Subject folder',
      uploadTitleLabel: 'Title (optional)',
      uploadNoteContent: 'Note content',
      uploadSelectFile: 'Select file',
      uploadDropLabel: 'Click to choose a file or drop it here',
      uploadDropSub: 'Metadata is saved locally in your browser.',
      uploadSaveBtn: 'Save & Index',
      signInTitle: 'Sign in to Zeno',
      newFolderTitle: 'New subject folder',
      newFolderDesc: 'Create a calm folder for any subject you study. It stays saved locally in your browser.',
      newFolderNameLabel: 'Folder name',
      newFolderNamePlaceholder: 'e.g. Biology, Latin, Computer Science',
      newFolderCodeLabel: 'Short code (optional)',
      newFolderCodePlaceholder: 'Auto-suggested, e.g. BIO',
      newFolderColorLabel: 'Dot color',
      newFolderSubmit: 'Create folder',
      closeBtn: 'Close',
      cancelBtn: 'Cancel',
      deleteBtn: 'Delete',
      clearChatBtn: 'Clear chat',
      allSubjects: 'All subjects',
      calAllShownHint: 'All subjects shown',
      globalSubjectToast: 'Workspace set to {subject}',
      globalSubjectCleared: 'Showing all subjects',
      menuLabel: 'Menu',
      weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    },
    de: {
      newChat: 'Neuer Chat',
      chatHistory: 'Chatverlauf',
      navHome: 'Tutor',
      navLibrary: 'Chat-Verlauf',
      navNotes: 'Notizen & PDFs',
      groupTools: 'Lernwerkzeuge',
      navBoard: 'Whiteboard',
      navQuiz: 'Quiz & Karten',
      navPlan: 'Kalender',
      navSpick: 'Spickzettel',
      navFocus: 'Fokus-Timer',
      navProbe: 'Probe-LEK',
      navTeacher: 'Teacher DNA',
      navSettings: 'Einstellungen',
      navShowcase: 'Über Zeno',
      footerShowcase: 'Über Zeno',
      footerPrivacy: 'Datenschutz',
      signIn: 'Anmelden',
      signOut: 'Abmelden',
      guestLabel: 'Gast',
      composerPlaceholder: 'Frag deine Notizen, PDFs oder das Web...',
      modeAuto: 'Auto',
      modeStep: 'Schritt für Schritt',
      modeQuick: 'Kurz',
      plusSearchNotes: 'In deinen Notizen suchen',
      plusSearchEnc: 'Lexikon durchsuchen',
      plusSearchWeb: 'Web durchsuchen',
      plusUpload: 'Material hochladen',
      plusWhiteboard: 'Whiteboard öffnen',
      chipZellatmung: 'Zellatmung',
      chipPhotosynthesis: 'Fotosynthese',
      chipOhm: 'Ohmsches Gesetz',
      chipPasse: 'Passé composé',
      cmdkPill: 'Suchen...',
      cmdkPillShort: 'Suchen',
      cmdkPlaceholder: 'Zu Modul, Fach, Board, Prüfung oder Aktion springen...',
      widgetExam: 'Nächste Prüfung',
      widgetFocus: 'Fokus-Timer',
      widgetGoal: 'Heutiges Ziel',
      widgetRecent: 'Letzter Chat',
      widgetProgress: 'Heutiger Fortschritt',
      widgetSubject: 'Fach-Schnellzugriff',
      noTestsPlanned: 'Keine Tests geplant · Tippen zum Hinzufügen',
      noGoalSet: 'Tippen, um ein Lernziel festzulegen',
      noRecentChat: 'Noch keine Chats vorhanden',
      libKicker: 'Archiv',
      libTitle: 'Chat-Bibliothek',
      libDesc: 'Gespeicherte Erklärungen nach Fach sortiert, bereit zur Wiederholung vor Prüfungen.',
      libSearchPh: 'Chats, Formeln oder Seiten durchsuchen...',
      libEmpty: 'Noch keine gespeicherten Chats. Stelle Zeno eine Frage, um dein Archiv zu starten.',
      libNoMatch: 'Keine Chats passen zu deinem Filter.',
      notesSubtabDocs: 'Notizen & PDFs',
      notesSubtabSpick: 'Spickzettel Studio',
      notesTitle: 'Notizen & PDFs',
      allFolders: '← Alle Ordner',
      newFolderBtn: '+ Neuer Ordner',
      deleteFolderBtn: 'Ordner löschen',
      uploadBtn: '+ Hochladen',
      noFoldersMsg: 'Noch keine Ordner. Erstelle für jedes Fach einen eigenen Ordner.',
      unassignedLabel: 'Nicht zugeordnete Notizen & PDFs',
      spickKicker: 'Einzelseite',
      spickTitle: 'A4 Spickzettel Studio',
      spickDesc: 'Druckbare Übersichtsblätter auf warmem Papier aus deinen angehefteten Begriffen und Notizen.',
      spickStd: 'Standard',
      spickCmp: 'Kompakt',
      spickPrint: 'A4 drucken',
      spickAddCard: '+ Notiz hinzufügen',
      spickEmptyTitle: 'Dein Blatt ist bereit',
      spickEmptyBody: 'Hefte Begriffe oder Formeln aus dem Tutor-Chat an, lade Notizen hoch oder füge eine eigene Karte hinzu.',
      spickPinnedTitle: 'Aus dem Tutor-Chat angeheftet',
      spickNotesHeading: 'Aus deinen Notizen',
      planKicker: 'Zeitplan',
      planTitle: 'Kalender',
      tabCalendar: 'Kalender',
      tabTests: 'Prüfungen',
      tabGrades: 'Noten',
      testsTitle: 'Bevorstehende Prüfungen',
      testsSub: 'Chronologische Testtermine nach Monat sortiert und mit dem Kalender synchronisiert.',
      addTestBtn: '+ Testtermin hinzufügen',
      testsEmpty: 'Noch keine Tests. Füge hier einen hinzu oder wähle einen Tag im Kalender.',
      testsUpcoming: 'Bevorstehend',
      testsPast: 'Vergangen',
      addTestTitle: 'Test hinzufügen',
      editTestTitle: 'Test bearbeiten',
      addTestDesc: 'Wird lokal gespeichert und mit Kalender und Prüfungen synchronisiert.',
      testTitleLabel: 'Titel des Tests',
      testTitlePlaceholder: 'z. B. Optik LEK',
      testDateLabel: 'Datum',
      testTimeLabel: 'Uhrzeit / Raum (optional)',
      testTimePlaceholder: 'z. B. 09:45 · R. 204',
      testSubjectLabel: 'Fach',
      testTopicLabel: 'Thema (optional)',
      testTopicPlaceholder: 'z. B. Lichtbrechung, Linsen',
      testGradeLabel: 'Note (optional, 1-6)',
      testGradePlaceholder: 'z. B. 2,0',
      testPointsLabel: 'Punkte (optional, 0-15)',
      testPointsPlaceholder: 'z. B. 12',
      saveTestBtn: 'Test speichern',
      addGradeBtn: '+ Note hinzufügen',
      addGradeTitle: 'Note hinzufügen',
      addGradeSub: 'Lokal gespeichert. Aktualisiert Durchschnitt und Prognose automatisch.',
      saveGradeBtn: 'Note speichern',
      gradesEmpty: 'Noch keine Noten. Sag es Zeno im Chat oder füge hier eine hinzu.',
      overallAvg: 'Gesamtschnitt',
      totalCredits: 'Gesamtgewicht',
      predicted: 'Prognose',
      needsExam: '1 Klausur offen',
      subjectLabel: 'Fach',
      titleLabel: 'Titel',
      categoryLabel: 'Kategorie & Gewicht',
      customWeightLabel: 'Eigenes Gewicht (optional)',
      dateLabel: 'Datum',
      catExam: 'Klassenarbeit / LEK (2,0×)',
      catOral: 'Mündlich / Unterricht (1,5×)',
      catQuiz: 'Test / Quiz (1,0×)',
      catHomework: 'Hausaufgabe / Projekt (0,5×)',
      focusKicker: 'Fokussiertes Lernen',
      focusTitle: 'Ruhiger Fokus-Timer',
      focusDesc: 'Stille Lernblöcke ohne störende Benachrichtigungen.',
      focusStart: 'Sitzung starten',
      focusPause: 'Pause',
      focusResume: 'Fortsetzen',
      focusReset: 'Zurücksetzen',
      focusReady: 'Bereit',
      focusRunning: 'Läuft',
      focusPaused: 'Pausiert',
      focusDone: 'Sitzung beendet',
      settingsKicker: 'Konfiguration',
      settingsTitle: 'Einstellungen',
      settingsDesc: 'Passe Klassenstufe, Tutor-Verhalten, Darstellung und lokale Daten an.',
      resetGradeDefaultsBtn: 'Auf Klassen-Standard zurücksetzen',
      settingsTabGrade: 'Klasse & Schule',
      settingsTabFeatures: 'Funktionen',
      settingsTabWidgets: 'Start-Widgets',
      settingsTabTutor: 'Tutor & KI',
      settingsTabAppearance: 'Darstellung',
      settingsTabPrivacy: 'Datenschutz & Daten',
      plansTab: 'Pläne',
      secGradeTitle: 'Klasse & Schulprofil',
      secGradeDesc: 'Legt Standardwerkzeuge, Notenskala und aktive Fächer fest.',
      gradeLevelLabel: 'Klassenstufe (Klasse 1 bis 13)',
      bandPrimary: 'Grundschule',
      bandMiddle: 'Mittelstufe',
      bandUpper: 'Oberstufe / Abitur',
      schoolTrackLabel: 'Schulform',
      schoolTrackDesc: 'Passt Prüfungsformulierungen und Kalenderbezeichnungen an.',
      gradingScaleLabel: 'Notenskala',
      gradingScaleDesc: 'Wechsle zwischen deutschen Schulnoten (1-6) und Oberstufenpunkten (0-15).',
      grading16: '1 bis 6',
      grading015: '0 bis 15 Pkt.',
      activeSubjectsLabel: 'Aktive Fächer (11 deutsche Schulfächer)',
      activeSubjectsDesc: 'Wähle die Fächer, die du aktuell belegst. Filtert Bibliothek, Tests, Notizen, Upload und Quizze.',
      secFeaturesTitle: 'Nach Klasse freigeschaltete Funktionen',
      secFeaturesDesc: 'Automatisch nach Klasse aktiviert, jederzeit manuell anpassbar.',
      secWidgetsTitle: 'Start-Widgets',
      secWidgetsDesc: 'Wähle bis zu 3 kompakte Widgets für deinen Startbereich.',
      resetWidgetsBtn: 'Widgets zurücksetzen',
      widgetMaxToast: 'Es können höchstens 3 Start-Widgets gleichzeitig sichtbar sein. Schalte zuerst eines aus.',
      secTutorTitle: 'Tutor- & KI-Verhalten',
      secTutorDesc: 'Steuere Antwortstil, Quellen und Zitierdichte.',
      defaultReplyStyle: 'Standard-Antwortstil',
      defaultReplyStyleDesc: 'Wähle zwischen sokratischen Hinweisen oder kurzen Antworten.',
      useYourNotes: 'Eigene Notizen nutzen',
      useYourNotesDesc: 'Hochgeladene Arbeitsblätter und Zusammenfassungen zuerst verwenden.',
      useEnc: 'Lexikon-PDFs nutzen',
      useEncDesc: 'Geprüfte Quellen aus dem 11-Fächer-Regal nutzen.',
      useWeb: 'Websuche nutzen',
      useWebDesc: 'Auf Webquellen zurückgreifen, wenn in Notizen nichts passt.',
      citationFormat: 'Zitierformat',
      citationFormatDesc: 'Kurzes Fachlabel oder vollständige Seitenangabe.',
      citationCompact: 'Kompakt',
      citationFull: 'Vollständig #page=N',
      explanationDepth: 'Erklärungstiefe',
      explanationDepthDesc: 'Fachliche Tiefe in Schritt-Zusammenfassungen anpassen.',
      depthSimple: 'Einfach',
      depthStandard: 'Standard',
      depthDeep: 'Ausführlich',
      respLang: 'Antwortsprache',
      respLangDesc: 'Automatisch an die Frage anpassen oder auf DE bzw. EN festlegen.',
      dnaKicker: 'Musternotizen',
      dnaTitle: 'Teacher DNA',
      dnaDesc: 'Ruhige Notizen dazu, wie jeder Kurs schriftliche Antworten und Rechenwege bewertet.',
      dnaHint: 'Passe Schwerpunkte und Stolperfallen an: Zeno wendet sie automatisch pro Fach an.',
      dnaAddBtn: '+ Lehrkraft hinzufügen',
      dnaModalAddTitle: 'Teacher DNA hinzufügen',
      dnaModalEditTitle: 'Teacher DNA bearbeiten',
      dnaColClass: 'Kurs',
      dnaColEmphasis: 'Wiederkehrender Schwerpunkt',
      dnaColTrap: 'Punktabzug-Falle',
      dnaColActions: 'Aktionen',
      dnaFieldSubject: 'Fach',
      dnaFieldCustomSubject: 'Eigener Fachname',
      dnaFieldTeacher: 'Lehrkraft (optional)',
      dnaFieldEmphasis: 'Wiederkehrender Schwerpunkt',
      dnaFieldTrap: 'Typische Punktabzug-Falle',
      dnaEditBtn: 'Bearbeiten',
      dnaRemoveBtn: 'Entfernen',
      dnaSaveBtn: 'Eintrag speichern',
      secAppearTitle: 'Darstellung & Barrierefreiheit',
      secAppearDesc: 'Passe Farbschema, Akzentfarbe, Lesbarkeit und Whiteboard-Papier an.',
      colorThemeLabel: 'Farbschema',
      colorThemeDesc: 'Folgt dem System oder legt hellen/dunklen Papiermodus fest.',
      themeSystem: 'System',
      themeLight: 'Hell',
      themeDark: 'Dunkel',
      sbLabel: 'Seitenleiste',
      sbDesc: 'Lege fest, ob die Desktop-Seitenleiste angeheftet bleibt, nur Symbole zeigt oder ausblendet.',
      sbPinned: 'Angeheftet',
      sbIcons: 'Nur Symbole',
      sbAutohide: 'Auto-Ausblenden',
      accentLabel: 'Akzentfarbe',
      accentDesc: 'Dezente Farbe für aktive Elemente und Hauptaktionen.',
      accentCoral: 'Koralle',
      accentAmber: 'Bernstein',
      accentSage: 'Salbei',
      accentSlate: 'Schiefer',
      textSizeLabel: 'Schriftgröße',
      textSizeDesc: 'Skaliert die Schriftgröße in allen Ansichten.',
      sizeSmall: 'Klein',
      sizeDefault: 'Standard',
      sizeLarge: 'Groß',
      interfaceLangLabel: 'Sprache der Oberfläche',
      interfaceLangDesc: 'Wechselt die Sprache der gesamten Oberfläche zwischen Englisch und Deutsch.',
      contrastLabel: 'Kontrastreiche Rahmen & Schrift',
      contrastDesc: 'Verstärkt Trennlinien und gedämpften Text.',
      dyslexicLabel: 'Abstände für Legasthenie',
      dyslexicDesc: 'Vergrößert Buchstaben-, Wort- und Zeilenabstand.',
      motionLabel: 'Weniger Bewegung',
      motionDesc: 'Reduziert dezente Übergänge in der Oberfläche.',
      wbPatternLabel: 'Whiteboard-Papiermuster',
      wbPatternDesc: 'Ändert das Whiteboard-Papiermuster sofort.',
      wbBlank: 'Leer',
      wbDots: 'Punkte',
      wbRuled: 'Liniert',
      wbGrid: 'Kariert',
      secPrivacyTitle: 'Datenschutz & Daten',
      secPrivacyDesc: 'Deine Lerndaten bleiben standardmäßig lokal im Browser. Die Anmeldung per Firebase Auth ist optional.',
      accountLabel: 'Konto',
      guestStorageDesc: 'Melde dich mit E-Mail/Passwort oder Google über Firebase Auth an, um dein Zeno-Konto zu nutzen, oder fahre als Gast fort. Einstellungen, Chats, Noten und Testtermine bleiben lokal in diesem Browser gespeichert und lassen sich jederzeit exportieren oder löschen.',
      dsgvoNoteTitle: 'Hinweis zu Art. 8 DSGVO:',
      dsgvoNoteBody: 'Zeno setzt keine Werbe- oder Tracking-Cookies. Im Gastmodus werden keine Zugangsdaten erfasst und alle Lerndaten bleiben im Browserspeicher. Bei freiwilliger Anmeldung verarbeitet Firebase Authentication deine E-Mail-Adresse und deinen Anmelde-Token ausschließlich für den Kontozugang.',
      exportBtn: 'Einstellungen exportieren',
      clearHistBtn: 'Chatverlauf leeren',
      resetAllBtn: 'Alles zurücksetzen',
      plansHeading: 'Pläne',
      plansSub: 'Aktuelle Vorschau: Desk. Die Preise sind Platzhalter ohne Checkout oder Abrechnung.',
      planCurrentPill: 'Aktuelle Vorschau',
      planPopularPill: 'Beliebt',
      planPreviewPill: 'Vorschau-Tarif',
      planClassPill: 'Schule / Familie',
      planFreePreview: 'Kostenlos in der Vorschau',
      planPricePlaceholder: 'Demnächst verfügbar',
      planDeskDesc: 'Eigene Fachordner, lokale Notizen & PDFs, Basis-KI-Chat, Kalender, Tests & Whiteboard.',
      planFocusDesc: 'Unbegrenzte Uploads & stille KI-Datenbank, Lexikon-PDF-Seitenzitate, A4 Spickzettel Studio, Noten- & Credit-Prognosen.',
      planScholarDesc: 'Probe-LEK-Vorhersage & Bewertungsraster, Teacher-DNA-Muster, unbegrenzte Whiteboard-Boards, höhere Tutor-Geschwindigkeit.',
      planClassDesc: 'Mehrere Schülerplätze, geteilte Fachordner, schulsicherer Datenschutz (DSGVO Art. 8), Lehrer-/Eltern-Übersicht.',
      uploadModalTitle: 'Hochladen & Indizieren',
      uploadModalDesc: 'Dateien und Notizen werden automatisch einsortiert und lokal für den KI-Tutor indiziert.',
      uploadContentType: 'Inhaltstyp',
      uploadSubjectFolder: 'Fachordner',
      uploadTitleLabel: 'Titel (optional)',
      uploadNoteContent: 'Inhalt der Notiz',
      uploadSelectFile: 'Datei auswählen',
      uploadDropLabel: 'Klicke, um eine Datei zu wählen, oder ziehe sie hierher',
      uploadDropSub: 'Die Angaben werden lokal in deinem Browser gespeichert.',
      uploadSaveBtn: 'Speichern & indizieren',
      signInTitle: 'Bei Zeno anmelden',
      newFolderTitle: 'Neuer Fachordner',
      newFolderDesc: 'Erstelle einen ruhigen Ordner für jedes Fach, das du lernst. Er bleibt lokal in deinem Browser gespeichert.',
      newFolderNameLabel: 'Ordnername',
      newFolderNamePlaceholder: 'z. B. Biologie, Latein, Informatik',
      newFolderCodeLabel: 'Kürzel (optional)',
      newFolderCodePlaceholder: 'Automatisch, z. B. BIO',
      newFolderColorLabel: 'Punktfarbe',
      newFolderSubmit: 'Ordner erstellen',
      closeBtn: 'Schließen',
      cancelBtn: 'Abbrechen',
      deleteBtn: 'Löschen',
      clearChatBtn: 'Chat leeren',
      allSubjects: 'Alle Fächer',
      calAllShownHint: 'Alle Fächer angezeigt',
      globalSubjectToast: 'Bereich auf {subject} gestellt',
      globalSubjectCleared: 'Alle Fächer angezeigt',
      menuLabel: 'Menü',
      weekdays: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
    }
  };

  function t(key, lang) {
    var l = (lang || getLang()) === 'de' ? 'de' : 'en';
    if (I18N[l] && I18N[l][key] !== undefined) return I18N[l][key];
    if (I18N.en && I18N.en[key] !== undefined) return I18N.en[key];
    return key;
  }

  function applyI18n(doc, lang) {
    var d = doc || global.document;
    var l = (lang || getLang()) === 'de' ? 'de' : 'en';
    if (!d) return;
    d.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      var val = t(k, l);
      if (typeof val === 'string' && val !== k) el.textContent = val;
    });
    d.querySelectorAll('[data-i18n-ext]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-ext');
      var val = t(k, l);
      if (typeof val === 'string' && val !== k) el.textContent = val;
    });
    d.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-placeholder');
      var val = t(k, l);
      if (typeof val === 'string' && val !== k) el.setAttribute('placeholder', val);
    });
    d.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      var val = t(k, l);
      if (typeof val === 'string' && val !== k) el.setAttribute('aria-label', val);
    });
  }

  global.ZenoCore = {
    STORAGE_KEYS: STORAGE_KEYS,
    API_ENDPOINT: API_ENDPOINT,
    migrateStorage: migrateStorage,
    SUBJECTS: SUBJECTS,
    getAllSubjectCodes: getAllSubjectCodes,
    getActiveSubjectCodes: getActiveSubjectCodes,
    getActiveSubjects: getActiveSubjects,
    findSubject: findSubject,
    subjectLabel: subjectLabel,
    subjectShort: subjectShort,
    subjectMatches: subjectMatches,
    isMac: isMac,
    shortcutText: shortcutText,
    callTutor: callTutor,
    mapApiError: mapApiError,
    renderIcons: renderIcons,
    I18N: I18N,
    t: t,
    applyI18n: applyI18n,
    getLang: getLang
  };
})(window);
