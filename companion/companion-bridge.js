/**
 * Companion bridge: Firebase sign-in + optional live Gemini tutor.
 * Live AI requires a signed-in account (Bearer token). Guests keep local rich demos.
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';

const DEMO_HINTS = ['ohm', 'zellatmung', 'photosynth', 'fotosynth', 'pass', 'être', 'avoir', 'linear', 'gleichung'];

let auth = null;
let currentUser = null;
let firebaseReady = false;

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

function isDe() {
  return (document.documentElement.lang || 'en').toLowerCase().startsWith('de');
}

function looksLikeLocalDemo(q) {
  const lower = String(q || '').toLowerCase();
  return DEMO_HINTS.some((h) => lower.includes(h));
}

async function loadFirebase() {
  try {
    const res = await fetch('/api/firebase-config', { credentials: 'same-origin' });
    if (!res.ok) return null;
    const cfg = await res.json();
    if (!cfg?.apiKey || !cfg?.projectId) return null;
    const app = initializeApp(cfg);
    auth = getAuth(app);
    firebaseReady = true;
    onAuthStateChanged(auth, (user) => {
      currentUser = user;
      syncAuthChrome();
    });
    return auth;
  } catch {
    return null;
  }
}

function syncAuthChrome() {
  const signedIn = Boolean(currentUser);
  const label = document.getElementById('railAuthLabel');
  const signInBtn = document.getElementById('openSignInBtn');
  const signOutBtn = document.getElementById('railSignOutBtn');
  const previewIn = document.getElementById('previewSignInBtn');
  const previewOut = document.getElementById('previewSignOutBtn');
  const desc = document.getElementById('signInDesc');

  if (label) {
    label.textContent = signedIn
      ? currentUser.email || currentUser.displayName || (isDe() ? 'Angemeldet' : 'Signed in')
      : isDe()
        ? 'Gast'
        : 'Guest';
  }
  if (signInBtn) signInBtn.style.display = signedIn ? 'none' : '';
  if (signOutBtn) signOutBtn.style.display = signedIn ? '' : 'none';
  if (previewIn) previewIn.style.display = signedIn || !firebaseReady ? 'none' : '';
  if (previewOut) previewOut.style.display = signedIn ? '' : 'none';
  if (desc && firebaseReady) {
    desc.textContent = isDe()
      ? 'Melde dich an, um Live-KI freizuschalten. Ohne Konto bleiben lokale Demo-Antworten nutzbar.'
      : 'Sign in to unlock live AI. Without an account, local demo answers still work.';
  }
}

function ensureAuthForm() {
  const modal = document.getElementById('signInModal');
  if (!modal || document.getElementById('zenoAuthForm')) return;
  const card = modal.querySelector('.modal-card');
  if (!card) return;
  const form = document.createElement('form');
  form.id = 'zenoAuthForm';
  form.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin:12px 0;';
  form.innerHTML = `
    <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;">
      <span>${isDe() ? 'E-Mail' : 'Email'}</span>
      <input id="zenoAuthEmail" type="email" required autocomplete="username" style="min-height:44px;padding:8px 10px;border:1px solid var(--hairline);border-radius:8px;background:var(--surface);" />
    </label>
    <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;">
      <span>${isDe() ? 'Passwort' : 'Password'}</span>
      <input id="zenoAuthPass" type="password" required minlength="6" autocomplete="current-password" style="min-height:44px;padding:8px 10px;border:1px solid var(--hairline);border-radius:8px;background:var(--surface);" />
    </label>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button class="btn btn-primary" type="submit" id="zenoAuthSignIn">${isDe() ? 'Anmelden' : 'Sign in'}</button>
      <button class="btn" type="button" id="zenoAuthSignUp">${isDe() ? 'Konto erstellen' : 'Create account'}</button>
    </div>
    <p id="zenoAuthError" style="color:var(--accent);font-size:0.82rem;min-height:1.2em;margin:0;"></p>
  `;
  const actions = card.querySelector('.modal-actions');
  card.insertBefore(form, actions || null);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await doEmailAuth(false);
  });
  document.getElementById('zenoAuthSignUp')?.addEventListener('click', () => doEmailAuth(true));
}

async function doEmailAuth(signUp) {
  const errEl = document.getElementById('zenoAuthError');
  const email = document.getElementById('zenoAuthEmail')?.value?.trim() || '';
  const password = document.getElementById('zenoAuthPass')?.value || '';
  if (!auth) {
    if (errEl) errEl.textContent = isDe() ? 'Anmeldung ist gerade nicht verfügbar.' : 'Sign-in is temporarily unavailable.';
    return;
  }
  try {
    if (signUp) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: email.split('@')[0] }).catch(() => undefined);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    document.getElementById('signInModal')?.classList.remove('open');
    toast(isDe() ? 'Angemeldet.' : 'Signed in.');
  } catch (err) {
    if (errEl) errEl.textContent = err?.message || (isDe() ? 'Anmeldung fehlgeschlagen.' : 'Sign-in failed.');
  }
}

async function callLiveTutor(question) {
  if (!currentUser) {
    toast(isDe() ? 'Für Live-KI bitte anmelden.' : 'Sign in required for live AI.');
    document.getElementById('signInModal')?.classList.add('open');
    return null;
  }
  const token = await currentUser.getIdToken();
  const languageMode = isDe() ? 'de_only' : 'en_de';
  const mode = (window.homeMode === 'Quick' || window.homeMode === 'Kurz') ? 'quick_answer' : 'guide_me';
  const res = await fetch('/api/gemini/tutor', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'x-lernheft-ai-consent': '1',
    },
    body: JSON.stringify({
      question,
      mode,
      languageMode,
      subjectName: 'General',
      unitName: 'Tutor',
      sources: [],
    }),
  });
  if (res.status === 401) {
    toast(isDe() ? 'Für Live-KI bitte anmelden.' : 'Sign in required for live AI.');
    document.getElementById('signInModal')?.classList.add('open');
    return null;
  }
  if (!res.ok) {
    toast(isDe() ? 'KI-Antwort fehlgeschlagen.' : 'Live AI request failed.');
    return null;
  }
  const json = await res.json();
  return json?.data?.reply || json?.data?.text || null;
}

function wrapRunPrompt() {
  const orig = window.runPrompt;
  if (typeof orig !== 'function' || window.__zenoBridgeWrapped) return;
  window.__zenoBridgeWrapped = true;
  window.runPrompt = async function bridgedRunPrompt(raw) {
    const q = String(raw || '').trim();
    if (!q) return;
    if (!currentUser || looksLikeLocalDemo(q)) {
      return orig.call(this, raw);
    }
    const reply = await callLiveTutor(q);
    if (!reply) {
      return orig.call(this, raw);
    }
    // Fall back to local renderer path by injecting a temporary demo-like message via orig for UX consistency
    // when the prototype expects local token markup; otherwise append as plain assistant text if helper exists.
    if (typeof window.zenoAppendLiveAssistantReply === 'function') {
      window.zenoAppendLiveAssistantReply(q, reply);
      return;
    }
    return orig.call(this, raw);
  };
}

function wireSignOut() {
  document.getElementById('railSignOutBtn')?.addEventListener('click', async () => {
    if (auth) await signOut(auth);
    toast(isDe() ? 'Abgemeldet.' : 'Signed out.');
  });
  document.getElementById('previewSignOutBtn')?.addEventListener('click', async () => {
    if (auth) await signOut(auth);
  });
}

function addLegalFooterLinks() {
  const footer = document.querySelector('.zeno-sidebar-footer-links');
  if (!footer || footer.dataset.legalWired) return;
  footer.dataset.legalWired = '1';
  const impressum = document.createElement('a');
  impressum.href = '/impressum';
  impressum.textContent = 'Impressum';
  impressum.style.cssText = 'font-size:0.72rem;color:var(--muted);text-decoration:none;';
  const privacy = document.createElement('a');
  privacy.href = '/datenschutz';
  privacy.textContent = isDe() ? 'Datenschutz' : 'Privacy';
  privacy.style.cssText = 'font-size:0.72rem;color:var(--muted);text-decoration:none;margin-left:10px;';
  footer.appendChild(impressum);
  footer.appendChild(privacy);
}

async function boot() {
  await loadFirebase();
  ensureAuthForm();
  syncAuthChrome();
  wrapRunPrompt();
  wireSignOut();
  addLegalFooterLinks();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
