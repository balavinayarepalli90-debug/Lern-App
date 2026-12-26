/**
 * Companion bridge: Firebase sign-in (with validation, Forgot Password, Guest CTA & DE/EN errors)
 * + centralized Zeno AI tutor client (structured JSON, settings, history, Teacher DNA, retry).
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GREETING_RE = /^(?:hey+|hi+|hello+|hallo+|moin+|servus+|yo+|sup+|na+|guten\s+(?:morgen|tag|abend)|good\s+(?:morning|afternoon|evening)|thanks?(?:\s+you)?|danke(?:\s+sch[öo]n)?|thx|ok(?:ay)?|cool|nice|great|super|alles\s+klar|bye|tsch[üu]ss?|ciao|wie\s+geht'?s|how\s+are\s+you)[\s!.,?]*$/i;

let auth = null;
let currentUser = null;
let activeAbortController = null;
let authBusy = false;

function isDe() {
  return (document.documentElement.lang || 'en').toLowerCase().startsWith('de');
}

function isLocalDevPreview() {
  try {
    const h = window.location.hostname;
    const isLocal = h === 'localhost' || h === '127.0.0.1';
    return isLocal && new URLSearchParams(window.location.search).get('devAuth') === '1';
  } catch {
    return false;
  }
}

function isCasualGreeting(raw) {
  const q = String(raw || '').trim();
  if (!q) return false;
  if (q.length > 42) return false;
  return GREETING_RE.test(q);
}

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

function sanitizePossibleJsonReply(raw) {
  const t = String(raw || '').trim();
  if (!t.startsWith('{') && !t.includes('"answer_parts"')) return t;
  try {
    const parsed = JSON.parse(t);
    if (Array.isArray(parsed.answer_parts)) {
      return parsed.answer_parts.map((p) => String(p?.content || '').trim()).filter(Boolean).join(' ');
    }
  } catch (err) { console.warn('[zeno-bridge] Failed to parse structured JSON reply:', err); }
  const out = [];
  const re = /"content"\s*:\s*"((?:[^"\\]|\\.)*)(?:"|$)/g;
  let m;
  while ((m = re.exec(t)) !== null) {
    const piece = m[1].replace(/\\n/g, ' ').replace(/\\"/g, '"').trim();
    if (piece) out.push(piece);
  }
  return out.length ? out.join(' ') : t.replace(/[{}\[\]"]/g, ' ').replace(/\s+/g, ' ').trim();
}

function formatZenoReply(raw, opts) {
  const isGreeting = Boolean(opts && opts.isGreeting);
  raw = sanitizePossibleJsonReply(raw);
  let text = String(raw || '').replace(/\r/g, '');
  text = text.replace(/^#{1,6}\s+/gm, '');
  text = text.replace(/^\s*---+\s*$/gm, '');
  if (isGreeting) {
    text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
    text = text.replace(/\b(?:Step|Schritt)\s*\d+\s*[:.)]\s*/gi, '');
    text = text.replace(/\{\{(?:def|tip|formula):([^}]+)\}\}/g, '$1');
    text = text.replace(/\u2014/g, ', ');
    return text.trim();
  }
  text = text.replace(/\*\*([^*]+)\*\*/g, '{{def:$1}}');
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, '$1');
  text = text.replace(/\$([^$\n]+)\$/g, '$1');
  text = text.replace(/\\text\{([^}]*)\}/g, '$1');
  text = text.replace(/\\rightarrow/g, '→');
  text = text.replace(/_\{([^}]+)\}/g, '$1');
  text = text.replace(/\^\{([^}]+)\}/g, '$1');
  text = text.replace(/\\,/g, ' ');
  text = text.replace(/\u2014/g, ', ');
  return text.trim();
}

function mapFirebaseAuthError(err) {
  const de = isDe();
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return de ? 'Bitte gib eine gültige E-Mail-Adresse ein.' : 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return de ? 'E-Mail oder Passwort stimmt nicht. Bitte prüfe deine Eingabe.' : 'Incorrect email or password. Please check your details.';
    case 'auth/email-already-in-use':
      return de ? 'Diese E-Mail-Adresse wird bereits verwendet. Melde dich stattdessen an.' : 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return de ? 'Das Passwort muss mindestens 6 Zeichen lang sein.' : 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return de ? 'Zu viele Versuche. Bitte warte einen Moment und versuche es erneut.' : 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return de ? 'Netzwerkfehler. Bitte prüfe deine Internetverbindung.' : 'Network error. Please check your internet connection.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return de ? 'Diese Anmeldemethode ist noch nicht freigeschaltet.' : 'This sign-in method is not enabled yet.';
    default:
      return de ? 'Anmeldung fehlgeschlagen. Bitte versuche es erneut.' : 'Sign-in failed. Please try again.';
  }
}

window.__zenoGetAuthToken = async function () {
  if (!currentUser) return '';
  try {
    return await currentUser.getIdToken();
  } catch (err) {
    console.warn('[zeno-bridge] Failed to retrieve Firebase ID token:', err);
    return '';
  }
};

window.__zenoIsSignedIn = function () {
  return Boolean(currentUser);
};

async function loadFirebase() {
  for (const url of ['/api/firebase-config', '/__/firebase/init.json']) {
    try {
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok) continue;
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('json')) continue;
      const cfg = await res.json();
      if (!cfg?.apiKey || !cfg?.projectId) continue;
      const app = initializeApp(cfg);
      auth = getAuth(app);
      onAuthStateChanged(auth, (user) => {
        currentUser = user;
        syncAuthChrome();
      });
      return auth;
    } catch (err) {
      console.warn('[zeno-bridge] Firebase config probe failed for', url, err);
      continue;
    }
  }
  return null;
}

function syncAuthChrome() {
  const de = isDe();
  const signedIn = Boolean(currentUser);
  const railRow = document.querySelector('.auth-rail-row');
  const signInBtn = document.getElementById('openSignInBtn');
  const signOutBtn = document.getElementById('railSignOutBtn');
  const settingsBtn = document.getElementById('settingsSignInBtn');
  const previewIn = document.getElementById('previewSignInBtn');
  const previewOut = document.getElementById('previewSignOutBtn');
  const desc = document.getElementById('signInDesc');

  // Keep only the single active auth button in the DOM / visible state with consistent casing.
  if (signInBtn) {
    signInBtn.hidden = signedIn;
    signInBtn.style.display = signedIn ? 'none' : 'inline-flex';
    const lbl = document.getElementById('railAuthLabel');
    if (lbl) lbl.textContent = de ? 'Anmelden' : 'Sign in';
    else signInBtn.textContent = de ? 'Anmelden' : 'Sign in';
  }
  if (signOutBtn) {
    signOutBtn.hidden = !signedIn;
    signOutBtn.style.display = signedIn ? 'inline-flex' : 'none';
    signOutBtn.textContent = de ? 'Abmelden' : 'Sign out';
  }
  if (settingsBtn) {
    settingsBtn.textContent = signedIn ? (de ? 'Abmelden' : 'Sign out') : (de ? 'Anmelden' : 'Sign in');
  }
  if (railRow) {
    railRow.setAttribute('data-auth-state', signedIn ? 'signed-in' : 'guest');
  }

  // Gate Preview Signed-In strictly behind local dev + ?devAuth=1.
  if (previewIn) {
    if (isLocalDevPreview() && !signedIn) {
      previewIn.hidden = false;
      previewIn.style.display = 'inline-flex';
    } else {
      previewIn.hidden = true;
      previewIn.style.display = 'none';
    }
  }
  if (previewOut) {
    previewOut.hidden = !signedIn;
    previewOut.style.display = signedIn ? 'inline-flex' : 'none';
    previewOut.textContent = de ? 'Abmelden' : 'Sign out';
  }

  if (desc) {
    desc.textContent = de
      ? 'Melde dich optional mit E-Mail/Passwort oder Google über Firebase Auth an, oder nutze Zeno direkt als Gast. Einstellungen, Chats, Noten und Testtermine bleiben lokal in diesem Browser gespeichert.'
      : 'Sign in optionally with email/password or Google via Firebase Auth, or continue as a guest. Preferences, chats, grades, and test dates remain saved locally in this browser.';
  }
  localizeAuthForm();
}

function localizeAuthForm() {
  const de = isDe();
  const emailLbl = document.getElementById('zenoAuthEmailLabel');
  const passLbl = document.getElementById('zenoAuthPassLabel');
  const emailInp = document.getElementById('zenoAuthEmail');
  const passInp = document.getElementById('zenoAuthPass');
  const signInBtn = document.getElementById('zenoAuthSignIn');
  const signUpBtn = document.getElementById('zenoAuthSignUp');
  const googleBtn = document.getElementById('zenoGoogleBtn');
  const forgotBtn = document.getElementById('zenoForgotPassBtn');
  const guestBtn = document.getElementById('zenoContinueGuestBtn');
  const guestHint = document.getElementById('zenoGuestHint');
  if (emailLbl) emailLbl.textContent = de ? 'E-Mail' : 'Email';
  if (passLbl) passLbl.textContent = de ? 'Passwort' : 'Password';
  if (emailInp) emailInp.placeholder = de ? 'name@beispiel.de' : 'name@example.com';
  if (passInp) passInp.placeholder = de ? 'Mindestens 6 Zeichen' : 'At least 6 characters';
  if (signInBtn && !authBusy) signInBtn.textContent = de ? 'Anmelden' : 'Sign in';
  if (signUpBtn && !authBusy) signUpBtn.textContent = de ? 'Konto erstellen' : 'Create account';
  if (googleBtn && !authBusy) googleBtn.textContent = de ? 'Mit Google fortfahren' : 'Continue with Google';
  if (forgotBtn) forgotBtn.textContent = de ? 'Passwort vergessen?' : 'Forgot password?';
  if (guestBtn) guestBtn.textContent = de ? 'Als Gast fortfahren' : 'Continue as guest';
  if (guestHint) {
    guestHint.textContent = de
      ? 'Gastmodus erfasst keine Zugangsdaten und speichert Lerndaten lokal im Browser. Export oder Löschen jederzeit unter Einstellungen · Datenschutz & Daten.'
      : 'Guest mode collects no account credentials and stores study data locally in this browser. Export or clear anytime in Settings · Privacy & Data.';
  }
}

function setFieldError(inputId, errId, msg) {
  const inp = document.getElementById(inputId);
  const errEl = document.getElementById(errId);
  if (errEl) {
    errEl.textContent = msg || '';
    errEl.style.display = msg ? 'block' : 'none';
  }
  if (inp) {
    inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
    inp.style.borderColor = msg ? 'var(--accent)' : 'var(--hairline)';
  }
}

function setAuthLoading(loading, signUp) {
  authBusy = loading;
  const de = isDe();
  const signInBtn = document.getElementById('zenoAuthSignIn');
  const signUpBtn = document.getElementById('zenoAuthSignUp');
  const googleBtn = document.getElementById('zenoGoogleBtn');
  const forgotBtn = document.getElementById('zenoForgotPassBtn');
  const emailInp = document.getElementById('zenoAuthEmail');
  const passInp = document.getElementById('zenoAuthPass');
  [signInBtn, signUpBtn, googleBtn, forgotBtn, emailInp, passInp].forEach((el) => {
    if (el) el.disabled = loading;
  });
  if (loading) {
    if (signUp && signUpBtn) {
      signUpBtn.textContent = de ? 'Konto wird erstellt...' : 'Creating account...';
    } else if (!signUp && signInBtn) {
      signInBtn.textContent = de ? 'Wird angemeldet...' : 'Signing in...';
    }
  } else {
    localizeAuthForm();
  }
}

async function handleForgotPassword() {
  if (authBusy) return;
  const de = isDe();
  const errEl = document.getElementById('zenoAuthError');
  const emailInp = document.getElementById('zenoAuthEmail');
  const email = (emailInp?.value || '').trim();
  if (errEl) {
    errEl.style.color = 'var(--accent)';
    errEl.textContent = '';
  }
  setFieldError('zenoAuthEmail', 'zenoAuthEmailErr', '');

  if (!email) {
    setFieldError('zenoAuthEmail', 'zenoAuthEmailErr', de ? 'Gib zuerst deine E-Mail-Adresse ein, um das Passwort zurückzusetzen.' : 'Enter your email address first to reset your password.');
    emailInp?.focus();
    return;
  }
  if (!EMAIL_RE.test(email)) {
    setFieldError('zenoAuthEmail', 'zenoAuthEmailErr', de ? 'Bitte gib eine gültige E-Mail-Adresse ein.' : 'Please enter a valid email address.');
    emailInp?.focus();
    return;
  }
  if (!auth) {
    if (errEl) errEl.textContent = de ? 'Passwort-Zurücksetzung ist gerade nicht verfügbar.' : 'Password reset is temporarily unavailable.';
    return;
  }
  setAuthLoading(true, false);
  try {
    await sendPasswordResetEmail(auth, email);
    if (errEl) {
      errEl.style.color = '#2B5E52';
      errEl.textContent = de
        ? 'Falls ein Konto existiert, wurde ein Link zum Zurücksetzen an ' + email + ' gesendet.'
        : 'If an account exists for ' + email + ', a password reset email has been sent.';
    }
    toast(de ? 'Passwort-Reset-E-Mail gesendet.' : 'Password reset email sent.');
  } catch (err) {
    if (errEl) {
      errEl.style.color = 'var(--accent)';
      errEl.textContent = mapFirebaseAuthError(err);
    }
  } finally {
    setAuthLoading(false, false);
  }
}

function ensureAuthForm() {
  const modal = document.getElementById('signInModal');
  if (!modal || document.getElementById('zenoAuthForm')) return;
  const card = modal.querySelector('.modal-card');
  if (!card) return;
  const form = document.createElement('form');
  form.id = 'zenoAuthForm';
  form.noValidate = true;
  form.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin:12px 0;';
  form.innerHTML = `
    <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;">
      <span id="zenoAuthEmailLabel">${isDe() ? 'E-Mail' : 'Email'}</span>
      <input id="zenoAuthEmail" type="email" autocomplete="username" placeholder="${isDe() ? 'name@beispiel.de' : 'name@example.com'}" style="min-height:44px;padding:8px 10px;border:1px solid var(--hairline);border-radius:8px;background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box;" />
      <span id="zenoAuthEmailErr" role="alert" style="display:none;color:var(--accent);font-size:0.78rem;"></span>
    </label>
    <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;">
      <span style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span id="zenoAuthPassLabel">${isDe() ? 'Passwort' : 'Password'}</span>
        <button type="button" id="zenoForgotPassBtn" style="background:none;border:none;padding:4px 0;min-height:32px;color:var(--accent);font-size:0.78rem;font-weight:600;cursor:pointer;text-decoration:underline;">${isDe() ? 'Passwort vergessen?' : 'Forgot password?'}</button>
      </span>
      <input id="zenoAuthPass" type="password" autocomplete="current-password" placeholder="${isDe() ? 'Mindestens 6 Zeichen' : 'At least 6 characters'}" style="min-height:44px;padding:8px 10px;border:1px solid var(--hairline);border-radius:8px;background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box;" />
      <span id="zenoAuthPassErr" role="alert" style="display:none;color:var(--accent);font-size:0.78rem;"></span>
    </label>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button class="btn btn-primary" type="submit" id="zenoAuthSignIn" style="flex:1 1 120px;min-height:44px;">${isDe() ? 'Anmelden' : 'Sign in'}</button>
      <button class="btn" type="button" id="zenoAuthSignUp" style="flex:1 1 120px;min-height:44px;">${isDe() ? 'Konto erstellen' : 'Create account'}</button>
    </div>
    <p id="zenoAuthError" role="alert" style="color:var(--accent);font-size:0.82rem;min-height:1.2em;margin:0;"></p>
  `;
  const actions = card.querySelector('.modal-actions');
  card.insertBefore(form, actions || null);

  const guestBox = document.createElement('div');
  guestBox.style.cssText = 'display:flex;flex-direction:column;gap:6px;padding-top:10px;border-top:1px solid var(--hairline);margin-top:4px;';
  guestBox.innerHTML = `
    <button type="button" class="btn" id="zenoContinueGuestBtn" style="min-height:44px;width:100%;">${isDe() ? 'Als Gast fortfahren' : 'Continue as guest'}</button>
    <p id="zenoGuestHint" style="margin:0;font-size:0.76rem;color:var(--muted);line-height:1.45;"></p>
  `;
  card.insertBefore(guestBox, actions || null);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await doEmailAuth(false);
  });
  document.getElementById('zenoAuthSignUp')?.addEventListener('click', () => doEmailAuth(true));
  document.getElementById('zenoForgotPassBtn')?.addEventListener('click', () => handleForgotPassword());
  document.getElementById('zenoContinueGuestBtn')?.addEventListener('click', () => {
    modal.classList.remove('open');
    if (typeof window.showView === 'function') window.showView('home');
    toast(isDe() ? 'Gastmodus aktiv: Daten bleiben lokal in diesem Browser.' : 'Continuing as guest: data stays local in this browser.');
  });
  document.getElementById('zenoAuthEmail')?.addEventListener('input', () => setFieldError('zenoAuthEmail', 'zenoAuthEmailErr', ''));
  document.getElementById('zenoAuthPass')?.addEventListener('input', () => setFieldError('zenoAuthPass', 'zenoAuthPassErr', ''));
}

async function doEmailAuth(signUp) {
  if (authBusy) return;
  const de = isDe();
  const errEl = document.getElementById('zenoAuthError');
  const emailInp = document.getElementById('zenoAuthEmail');
  const passInp = document.getElementById('zenoAuthPass');
  const email = (emailInp?.value || '').trim();
  const password = passInp?.value || '';

  if (errEl) {
    errEl.style.color = 'var(--accent)';
    errEl.textContent = '';
  }
  setFieldError('zenoAuthEmail', 'zenoAuthEmailErr', '');
  setFieldError('zenoAuthPass', 'zenoAuthPassErr', '');

  let valid = true;
  if (!email) {
    setFieldError('zenoAuthEmail', 'zenoAuthEmailErr', de ? 'Bitte gib deine E-Mail-Adresse ein.' : 'Please enter your email address.');
    valid = false;
  } else if (!EMAIL_RE.test(email)) {
    setFieldError('zenoAuthEmail', 'zenoAuthEmailErr', de ? 'Bitte gib eine gültige E-Mail-Adresse ein.' : 'Please enter a valid email address.');
    valid = false;
  }
  if (!password) {
    setFieldError('zenoAuthPass', 'zenoAuthPassErr', de ? 'Bitte gib ein Passwort ein.' : 'Please enter a password.');
    valid = false;
  } else if (signUp && password.length < 6) {
    setFieldError('zenoAuthPass', 'zenoAuthPassErr', de ? 'Das Passwort muss mindestens 6 Zeichen lang sein.' : 'Password must be at least 6 characters.');
    valid = false;
  }
  if (!valid) return;

  if (!auth) {
    if (errEl) errEl.textContent = de ? 'Anmeldung ist gerade nicht verfügbar.' : 'Sign-in is temporarily unavailable.';
    return;
  }

  setAuthLoading(true, signUp);
  try {
    if (signUp) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: email.split('@')[0] }).catch(() => undefined);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    document.getElementById('signInModal')?.classList.remove('open');
    toast(de ? 'Angemeldet.' : 'Signed in.');
  } catch (err) {
    if (errEl) errEl.textContent = mapFirebaseAuthError(err);
  } finally {
    setAuthLoading(false, signUp);
  }
}

function getTeacherDnaForSubject(subjectCode, subjectName) {
  const code = String(subjectCode || '').toUpperCase();
  const name = String(subjectName || '').toLowerCase();
  const aliases = {
    PHYS: ['physik', 'physics'],
    DEU: ['deutsch', 'german'],
    FRZ: ['französisch', 'franzoesisch', 'french'],
    BIO: ['biologie', 'biology'],
    MATH: ['mathematik', 'math', 'mathe'],
    ENG: ['englisch', 'english'],
    HIST: ['geschichte', 'history'],
    GEO: ['geografie', 'geographie', 'geography'],
    PB: ['politische bildung', 'politics', 'civics'],
    WAT: ['wirtschaft', 'economy', 'wat'],
    LER: ['ethik', 'ethics', 'ler'],
  };
  const needles = [...(aliases[code] || []), name].filter(Boolean);

  try {
    const saved = JSON.parse(localStorage.getItem('zeno-teacher-dna-v1') || 'null');
    if (Array.isArray(saved)) {
      for (const item of saved) {
        const subj = String(item.subject || '').toLowerCase();
        if (needles.some((n) => n && subj.includes(n))) {
          return {
            teacher: String(item.teacher || '').trim(),
            emphasis: String(item.emphasis || '').trim(),
            deductionTrap: String(item.trap || '').trim(),
          };
        }
      }
    }
  } catch (err) { console.warn('[zeno-bridge] Failed to read Teacher DNA from localStorage:', err); }
  return null;
}

async function callLiveTutor(question, ctx, externalSignal) {
  const greeting = isCasualGreeting(question);
  const de = isDe();
  const core = window.ZenoCore;

  // Give calm, instant natural reply for pure casual greetings (no Step 1/2/3 scaffolding or coral underlines).
  if (greeting) {
    const qLower = question.toLowerCase();
    let replyText;
    if (/thanks|danke|thx/i.test(qLower)) {
      replyText = de ? 'Gerne! Sag einfach Bescheid, wenn du die nächste Frage hast.' : 'You are welcome! Ask anytime you want to tackle the next topic.';
    } else if (/bye|tsch[üu]ss?|ciao/i.test(qLower)) {
      replyText = de ? 'Bis bald und viel Erfolg beim Lernen!' : 'See you soon and good luck with studying!';
    } else if (/how\s+are\s+you|wie\s+geht/i.test(qLower)) {
      replyText = de ? 'Mir geht es gut, danke! Wobei kann ich dir heute beim Lernen helfen?' : 'Doing well, thanks! What topic or question should we look at today?';
    } else {
      replyText = de
        ? 'Hey! Ich bin Zeno. Stell mir einfach eine Frage zu einem Fach, einer Formel oder deinen Notizen.'
        : 'Hey! I am Zeno. Ask me about a school topic, formula, or your notes whenever you are ready.';
    }
    return { ok: true, reply: replyText, structured: null, isGreeting: true };
  }

  const languageMode = de ? 'de_only' : 'en_de';
  const encyclopediaOn = ctx?.settings?.srcEnc !== false;
  const encyclopedia = encyclopediaOn && window.ZenoEncyclopedia
    ? await window.ZenoEncyclopedia.lookup({
        subjectCode: ctx?.subjectCode,
        subjectName: ctx?.subjectName,
        query: question,
        languageMode,
      }).catch(() => null)
    : null;

  const encyclopediaSources = encyclopedia && Array.isArray(encyclopedia.hits)
    ? encyclopedia.hits.slice(0, 3).map((hit) => ({
        bucket: 'encyclopedia',
        title: window.ZenoEncyclopedia.citationFor(hit, languageMode),
        anchor: 'S. ' + hit.page,
        snippet: hit.excerpt || '',
      }))
    : [];

  const activePal = (function () {
    try {
      const m = localStorage.getItem('zeno.studyPal');
      if (m === 'milo' || m === 'sora') return m;
      return localStorage.getItem('zeno.studyPalSpeaker') === 'milo' ? 'milo' : 'sora';
    } catch (_) {
      return 'sora';
    }
  })();

  const payload = {
    question,
    languageMode,
    mode: ctx?.settings?.replyStyle === 'Quick' ? 'quick_answer' : 'guide_me',
    studyPal: activePal,
    subjectName: ctx?.subjectName || 'General',
    subjectCode: ctx?.subjectCode || 'GENERAL',
    subjectId: encyclopedia?.subjectId || ctx?.subjectCode || '',
    settings: ctx?.settings || {},
    teacherDna: ctx?.teacherDna || null,
    sources: encyclopediaSources.concat(Array.isArray(ctx?.sources) ? ctx.sources : []),
    history: Array.isArray(ctx?.history) ? ctx.history : [],
  };

  if (!core || typeof core.callTutor !== 'function') {
    return encyclopediaFallback(question, encyclopedia, ctx, de, de ? 'KI-Client nicht bereit.' : 'AI client is not ready.');
  }

  const res = await core.callTutor(payload, { timeoutMs: 32000, signal: externalSignal, lang: de ? 'de' : 'en' });
  if (!res.ok) {
    return encyclopediaFallback(question, encyclopedia, ctx, de, res.error, res.status);
  }
  const structured = res.data?.structured || null;
  const rawReply = res.data?.reply || res.data?.text || '';
  let reply = rawReply ? formatZenoReply(rawReply, { isGreeting: false }) : '';
  const grounded = groundEncyclopediaReply(question, reply, structured, encyclopedia, ctx, languageMode);
  reply = grounded.reply;
  if (!reply && !grounded.structured) {
    return { ok: false, status: 502, error: core.mapApiError(502, null, de ? 'de' : 'en') };
  }
  return { ok: true, reply, structured: grounded.structured, isGreeting: false };
}

function notesForCheck(question, ctx) {
  const notes = (ctx?.sources || []).filter((source) => source && source.bucket === 'notes');
  if (notes.length) return notes;
  if (window.ZenoEncyclopedia && window.ZenoEncyclopedia.isNotesCheck(question)) {
    return [{ text: question, bucket: 'notes' }];
  }
  return notes;
}

function groundEncyclopediaReply(question, reply, structured, encyclopedia, ctx, languageMode) {
  if (!encyclopedia || !encyclopedia.citation) return { reply, structured };
  const next = structured && typeof structured === 'object' ? { ...structured } : {};
  next.source = { label: encyclopedia.citation, anchor: encyclopedia.citation, grounded: true };
  let nextReply = reply;
  if (window.ZenoEncyclopedia && window.ZenoEncyclopedia.isNotesCheck(question)) {
    const checked = window.ZenoEncyclopedia.crossCheckNotes(notesForCheck(question, ctx), encyclopedia.hits, languageMode);
    nextReply = (reply ? reply + '\n\n' : '') + checked.summary;
  }
  return { reply: nextReply, structured: next };
}

function encyclopediaFallback(question, encyclopedia, ctx, de, error, status) {
  const defaultMsg = de
    ? 'Live-KI-Server ist gerade nicht erreichbar. Bitte versuche es später erneut.'
    : 'Live AI backend is currently unavailable. Please try again later.';
  const message = error || defaultMsg;
  const hasExcerpt = Boolean(encyclopedia && encyclopedia.excerpt);
  const languageMode = de ? 'de_only' : 'en_de';
  let offlineExcerpt = '';
  if (hasExcerpt) {
    offlineExcerpt = encyclopedia.excerpt;
    if (window.ZenoEncyclopedia && window.ZenoEncyclopedia.isNotesCheck(question)) {
      offlineExcerpt += '\n\n' + window.ZenoEncyclopedia.crossCheckNotes(notesForCheck(question, ctx), encyclopedia.hits, languageMode).summary;
    }
  }
  // Never fabricate ok: true / grounded: true when the live AI endpoint fails or returns HTML.
  return {
    ok: false,
    grounded: false,
    offlineFallback: true,
    status: status || 0,
    error: hasExcerpt
      ? (de
          ? message + ' (Hinweis: Offline-Auszug ohne KI-Prüfung verfügbar.)'
          : message + ' (Note: unverified offline excerpt available below.)')
      : message,
    offlineExcerpt: offlineExcerpt || null,
    structured: hasExcerpt && encyclopedia.citation
      ? { source: { label: encyclopedia.citation, anchor: encyclopedia.citation, grounded: false, offlineFallback: true } }
      : null,
    isGreeting: false,
  };
}

async function executeLiveTurn(question, existingAssistantIdx) {
  if (activeAbortController) {
    activeAbortController.abort();
  }
  activeAbortController = new AbortController();
  const signal = activeAbortController.signal;

  const ctx = typeof window.__zenoGetTutorContext === 'function'
    ? window.__zenoGetTutorContext(question)
    : { settings: {}, history: [], sources: [], subjectName: 'General', subjectCode: 'GENERAL' };

  if (!ctx.teacherDna && ctx.subjectCode && ctx.subjectCode !== 'GENERAL') {
    ctx.teacherDna = getTeacherDnaForSubject(ctx.subjectCode, ctx.subjectName);
  }

  let msgIdx = existingAssistantIdx;
  if (typeof msgIdx !== 'number' && typeof window.__zenoStartLiveTurn === 'function') {
    msgIdx = window.__zenoStartLiveTurn(question, isCasualGreeting(question) ? 'GENERAL' : (ctx.subjectCode || 'GENERAL'));
  }

  const result = await callLiveTutor(question, ctx, signal);
  if (activeAbortController?.signal === signal) {
    activeAbortController = null;
  }

  if (typeof window.__zenoResolveLiveTurn === 'function') {
    window.__zenoResolveLiveTurn(msgIdx, question, result);
  }
}

function wrapRunPrompt() {
  if (window.__zenoBridgeWrapped) return;
  window.__zenoBridgeWrapped = true;

  window.__zenoAbortLiveRequest = function () {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
  };

  window.__zenoRetryLiveTurn = function (msgIdx, question) {
    if (!question) return;
    if (typeof window.__zenoResetTurnLoading === 'function') {
      window.__zenoResetTurnLoading(msgIdx);
    }
    executeLiveTurn(question, msgIdx);
  };

  window.runPrompt = async function bridgedRunPrompt(raw) {
    const q = String(raw || '').trim();
    if (!q) return;
    if (typeof window.__zenoTryGradeLog === 'function' && window.__zenoTryGradeLog(q)) {
      return;
    }
    await executeLiveTurn(q);
  };
}

function followUpPrompt(term, action, customQ) {
  const de = isDe();
  if (action === 'simpler') return de ? `Erkläre „${term}“ einfacher, in kurzen Sätzen.` : `Explain "${term}" more simply, in short sentences.`;
  if (action === 'example') return de ? `Gib ein konkretes Beispiel für „${term}“.` : `Give a concrete example of "${term}".`;
  if (action === 'quiz') return de ? `Stell mir eine kurze Quizfrage zu „${term}“. Gib die Lösung noch nicht.` : `Ask me one short quiz question about "${term}". Do not give the answer yet.`;
  return de ? `Zu „${term}“: ${customQ}` : `About "${term}": ${customQ}`;
}

function wrapFollowUps() {
  if (window.__zenoFollowWrapped) return;
  window.__zenoFollowWrapped = true;
  window.zenoTriggerTermFollowUp = async function (term, kind, subj, action, customQ) {
    if (typeof window.zenoClosePopover === 'function') window.zenoClosePopover();
    const prompt = followUpPrompt(term, action, customQ);
    await executeLiveTurn(prompt);
  };
}

function wireSignOut() {
  document.getElementById('railSignOutBtn')?.addEventListener('click', async () => {
    if (auth) await signOut(auth);
    toast(isDe() ? 'Abgemeldet.' : 'Signed out.');
  });
  document.getElementById('previewSignOutBtn')?.addEventListener('click', async () => {
    if (auth) await signOut(auth);
    toast(isDe() ? 'Abgemeldet.' : 'Signed out.');
  });
  document.getElementById('settingsSignInBtn')?.addEventListener('click', async () => {
    if (currentUser && auth) {
      await signOut(auth);
      toast(isDe() ? 'Abgemeldet.' : 'Signed out.');
    } else {
      document.getElementById('signInModal')?.classList.add('open');
    }
  });
}

function addLegalFooterLinks() {
  const footer = document.querySelector('.zeno-sidebar-footer-links');
  if (!footer || footer.dataset.legalWired) return;
  footer.dataset.legalWired = '1';
  const impressum = document.createElement('a');
  impressum.href = '/impressum';
  impressum.className = 'zeno-legal-link';
  impressum.textContent = 'Impressum';
  const privacy = document.createElement('a');
  privacy.href = '/datenschutz';
  privacy.id = 'zenoPrivacyFooterLink';
  privacy.className = 'zeno-legal-link';
  privacy.textContent = isDe() ? 'Datenschutz' : 'Privacy';
  footer.appendChild(impressum);
  footer.appendChild(privacy);
}

async function signInWithGoogle() {
  if (!auth) {
    toast(isDe() ? 'Anmeldung ist gerade nicht verfügbar.' : 'Sign-in is temporarily unavailable.');
    return;
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
    document.getElementById('signInModal')?.classList.remove('open');
    if (typeof window.showView === 'function') window.showView('home');
    toast(isDe() ? 'Mit Google angemeldet.' : 'Signed in with Google.');
  } catch (err) {
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    const msg = code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found'
      ? (isDe() ? 'Google-Anmeldung ist noch nicht freigeschaltet.' : 'Google sign-in is not enabled yet.')
      : mapFirebaseAuthError(err);
    const errEl = document.getElementById('zenoAuthError');
    if (errEl) errEl.textContent = msg;
    toast(msg);
  }
}

function ensureGoogleButton() {
  const form = document.getElementById('zenoAuthForm');
  if (!form || document.getElementById('zenoGoogleBtn')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'zenoGoogleBtn';
  btn.className = 'btn';
  btn.textContent = isDe() ? 'Mit Google fortfahren' : 'Continue with Google';
  btn.style.minHeight = '44px';
  form.appendChild(btn);
  btn.addEventListener('click', () => signInWithGoogle());
}

window.addEventListener('message', (event) => {
  if (typeof window.__zenoIsTrustedMessage === 'function' && !window.__zenoIsTrustedMessage(event)) return;
  if (event?.data?.type === 'zeno:google-signin') signInWithGoogle();
});

window.addEventListener('zeno:lang-change', () => {
  syncAuthChrome();
  const priv = document.getElementById('zenoPrivacyFooterLink');
  if (priv) priv.textContent = isDe() ? 'Datenschutz' : 'Privacy';
});

async function boot() {
  await loadFirebase();
  ensureAuthForm();
  ensureGoogleButton();
  window.__zenoSyncAuthChrome = syncAuthChrome;
  syncAuthChrome();
  wrapRunPrompt();
  wrapFollowUps();
  wireSignOut();
  addLegalFooterLinks();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
