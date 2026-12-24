export const AUTH_REQUIRED_EVENT = 'lernheft-auth-required';

function isGermanUi(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const stored = window.localStorage.getItem('zeno-lang');
    if (stored === 'de' || stored === 'en') return stored === 'de';
  } catch {
    // ignore
  }
  return (document.documentElement.lang || '').toLowerCase().startsWith('de');
}

export function liveAiSignInPromptMessage(isDe = isGermanUi()): string {
  return isDe
    ? 'Bitte melde dich an, um Live-KI zu nutzen.'
    : 'Please sign in to use live AI.';
}

export function notifyLiveAiAuthRequired(isDe = isGermanUi()): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(AUTH_REQUIRED_EVENT, {
        detail: { reason: 'live_ai', message: liveAiSignInPromptMessage(isDe) },
      })
    );
  } catch {
    // ignore
  }
}
