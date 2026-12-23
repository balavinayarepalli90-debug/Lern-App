export type AuthFormMode = 'signin' | 'signup';

export interface AuthValidationResult {
  valid: boolean;
  fieldErrors: {
    email?: string;
    password?: string;
    confirmPassword?: string;
  };
  summary?: string;
}

export interface FriendlyAuthError {
  message: string;
  code: string;
  needsBrowserFallback: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function validateAuthForm(params: {
  mode: AuthFormMode;
  email: string;
  password: string;
  confirmPassword?: string;
  isDe: boolean;
}): AuthValidationResult {
  const { mode, isDe } = params;
  const email = (params.email ?? '').trim();
  const password = params.password ?? '';
  const confirmPassword = params.confirmPassword ?? '';
  const fieldErrors: AuthValidationResult['fieldErrors'] = {};

  if (!email) {
    fieldErrors.email = isDe
      ? 'Bitte gib deine E-Mail-Adresse ein.'
      : 'Please enter your email address.';
  } else if (!EMAIL_RE.test(email)) {
    fieldErrors.email = isDe
      ? 'Bitte gib eine gültige E-Mail-Adresse ein.'
      : 'Please enter a valid email address.';
  }

  if (!password) {
    fieldErrors.password = isDe
      ? 'Bitte gib dein Passwort ein.'
      : 'Please enter your password.';
  } else if (mode === 'signup') {
    const hasLetter = /[a-zA-ZäöüÄÖÜ]/.test(password);
    const hasNumber = /\d/.test(password);
    if (password.length < 8 || !hasLetter || !hasNumber) {
      fieldErrors.password = isDe
        ? 'Wähle ein Passwort mit mindestens 8 Zeichen, Buchstaben und mindestens einer Zahl.'
        : 'Use at least 8 characters including letters and a number.';
    }
  }

  if (mode === 'signup' && params.confirmPassword !== undefined && password && confirmPassword !== password) {
    fieldErrors.confirmPassword = isDe
      ? 'Die beiden Passwörter stimmen nicht überein.'
      : 'The passwords do not match.';
  }

  const firstError =
    fieldErrors.email || fieldErrors.password || fieldErrors.confirmPassword;

  return {
    valid: !firstError,
    fieldErrors,
    summary: firstError,
  };
}

function extractAuthCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const raw = String((err as { code: unknown }).code || '').trim();
    if (raw) return raw;
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const match = msg.match(/\((auth\/[a-z0-9-]+)\)/i);
  return match ? match[1].toLowerCase() : 'auth/unknown';
}

export function mapFirebaseAuthError(err: unknown, isDe: boolean): FriendlyAuthError {
  const code = extractAuthCode(err).toLowerCase();
  const embedded = isEmbeddedIframe();

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'E-Mail oder Passwort stimmt nicht. Bitte prüfe deine Eingabe oder nutze den Gast-Modus.'
          : 'That email or password does not match. Please double-check or continue as a guest.',
      };
    case 'auth/email-already-in-use':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'Für diese E-Mail-Adresse gibt es schon ein Konto. Melde dich bitte einfach an.'
          : 'An account already exists for this email. Please switch to Sign In.',
      };
    case 'auth/weak-password':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'Dieses Passwort ist zu schwach. Nutze mindestens 8 Zeichen mit Buchstaben und einer Zahl.'
          : 'This password is too weak. Please use at least 8 characters with letters and a number.',
      };
    case 'auth/invalid-email':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'Bitte gib eine gültige E-Mail-Adresse ein.'
          : 'Please enter a valid email address.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'Zu viele Anmeldeversuche. Bitte warte kurz und versuche es gleich noch einmal.'
          : 'Too many sign-in attempts. Please wait a moment and try again.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        needsBrowserFallback: true,
        message: isDe
          ? 'Dein Browser hat das Anmeldefenster blockiert. Bitte erlaube Pop-ups oder öffne Lernheft in einem eigenen Browser-Tab.'
          : 'Your browser blocked the sign-in window. Please allow pop-ups or open Lernheft in its own browser tab.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        needsBrowserFallback: embedded,
        message: isDe
          ? 'Die Anmeldung wurde abgebrochen. Du kannst es jederzeit erneut versuchen oder als Gast weiterlernen.'
          : 'Sign-in was cancelled. You can try again anytime or keep studying as a guest.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        needsBrowserFallback: true,
        message: isDe
          ? 'Die Anmeldung ist für diese Adresse noch nicht freigegeben. Öffne die Hauptadresse oder lerne lokal als Gast weiter.'
          : 'Sign-in is not yet enabled for this address. Open the live app URL or continue locally as a guest.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'Die Anmeldung per E-Mail und Passwort ist auf diesem Server noch nicht aktiviert. Bitte nutze aktuell Google oder den Gast-Modus.'
          : 'Email and password sign-in is not enabled on this deployment yet. Please use Google Sign-In or continue as a guest for now.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'Keine Verbindung zum Anmeldedienst. Deine Notizen funktionieren lokal im Gast-Modus weiter.'
          : 'Could not reach the sign-in service right now. You can keep studying locally as a guest.',
      };
    case 'auth/user-disabled':
      return {
        code,
        needsBrowserFallback: false,
        message: isDe
          ? 'Dieses Konto wurde deaktiviert. Bitte nutze ein anderes Konto oder den Gast-Modus.'
          : 'This account has been disabled. Please use another account or continue as a guest.',
      };
    default:
      return {
        code,
        needsBrowserFallback: embedded,
        message: isDe
          ? 'Die Anmeldung hat gerade nicht geklappt. Bitte versuche es noch einmal oder lerne lokal als Gast weiter.'
          : 'Sign-in did not go through just now. Please try again or continue locally as a guest.',
      };
  }
}
