import React, { useState } from 'react';
import { Cloud, CloudOff, ExternalLink, Eye, EyeOff, Loader2, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import type { LanguageMode } from '../types/study';
import type { CloudSyncStatus, CloudUserProfile } from '../services/cloudSync';
import { validateAuthForm, type AuthFormMode } from '../services/authErrors';

interface AuthPanelProps {
  languageMode: LanguageMode;
  authReady: boolean;
  cloudUser: CloudUserProfile | null;
  cloudStatus: CloudSyncStatus;
  cloudLastSyncedAt: string | null;
  cloudError: string | null;
  cloudNeedsBrowserLink: boolean;
  standaloneUrl: string;
  isEmbeddedIframe: boolean;
  showGuestButton?: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<boolean>;
  onSignUpEmail: (email: string, password: string, displayName: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onContinueAsGuest?: () => void;
  onClearError?: () => void;
}

export const AuthPanel: React.FC<AuthPanelProps> = ({
  languageMode,
  authReady,
  cloudUser,
  cloudStatus,
  cloudLastSyncedAt,
  cloudError,
  cloudNeedsBrowserLink,
  standaloneUrl,
  isEmbeddedIframe,
  showGuestButton = true,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
  onSignOut,
  onSyncNow,
  onContinueAsGuest,
  onClearError,
}) => {
  const isDe = languageMode === 'de_only';
  const [mode, setMode] = useState<AuthFormMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  if (!authReady) {
    return (
      <div
        aria-busy="true"
        aria-label={isDe ? 'Anmeldestatus wird geprüft' : 'Checking sign-in status'}
        className="space-y-3 py-2"
      >
        <div className="h-5 w-40 rounded bg-[#E6E3DC]/70 dark:bg-[#2F2D28]" />
        <div className="h-11 w-full rounded-[8px] bg-[#E6E3DC]/60 dark:bg-[#2F2D28]" />
        <div className="h-11 w-full rounded-[8px] bg-[#E6E3DC]/50 dark:bg-[#2F2D28]" />
      </div>
    );
  }

  if (cloudUser) {
    const statusLabel =
      cloudStatus === 'syncing' || cloudStatus === 'connecting'
        ? isDe
          ? 'Wird gesichert…'
          : 'Backing up…'
        : cloudStatus === 'error'
          ? isDe
            ? 'Nur lokal aktiv'
            : 'Saved locally'
          : isDe
            ? 'Cloud-Sicherung aktiv'
            : 'Cloud backup active';

    return (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="font-semibold text-[14.5px] truncate" style={{ color: 'var(--ink)' }}>
              {cloudUser.displayName}
            </div>
            {cloudUser.email && (
              <div className="text-[12.5px] truncate" style={{ color: 'var(--muted)' }}>
                {cloudUser.email}
              </div>
            )}
          </div>
          <span className={`lh-badge ${cloudStatus === 'error' ? 'amber' : 'sage'} inline-flex items-center gap-1`}>
            {cloudStatus === 'error' ? <CloudOff className="w-3 h-3" /> : <Cloud className="w-3 h-3" />}
            <span>{statusLabel}</span>
          </span>
        </div>

        {cloudLastSyncedAt && (
          <p className="text-[12px] m-0" style={{ color: 'var(--muted)' }}>
            {isDe ? 'Zuletzt gesichert:' : 'Last backed up:'}{' '}
            {new Date(cloudLastSyncedAt).toLocaleTimeString(isDe ? 'de-DE' : 'en-GB', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        )}

        {cloudError && (
          <div
            role="alert"
            className="rounded-[8px] border border-[#C62828]/35 bg-[#FDF2F2] dark:bg-[#2A1B1B] px-3 py-2 text-xs text-[#7F1D1D] dark:text-[#F5B5B5]"
          >
            {cloudError}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={cloudStatus === 'syncing' || cloudStatus === 'connecting'}
            onClick={() => void onSyncNow()}
            className="lh-btn sm min-h-[44px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`} />
            <span>{isDe ? 'Jetzt sichern' : 'Back up now'}</span>
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="lh-btn red sm min-h-[44px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isDe ? 'Abmelden' : 'Sign Out'}</span>
          </button>
        </div>
      </div>
    );
  }

  const handleSwitchMode = (next: AuthFormMode) => {
    setMode(next);
    setFieldErrors({});
    onClearError?.();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearError?.();
    const check = validateAuthForm({
      mode,
      email,
      password,
      confirmPassword: mode === 'signup' ? confirmPassword : undefined,
      isDe,
    });
    setFieldErrors(check.fieldErrors);
    if (!check.valid) return;

    setSubmitting(true);
    try {
      const ok =
        mode === 'signin'
          ? await onSignInEmail(email, password)
          : await onSignUpEmail(email, password, displayName);
      if (ok) {
        setPassword('');
        setConfirmPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    onClearError?.();
    setFieldErrors({});
    setGoogleBusy(true);
    try {
      await onSignInGoogle();
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div className="space-y-3.5">
      <div
        role="tablist"
        aria-label={isDe ? 'Anmeldeart' : 'Account action'}
        className="grid grid-cols-2 gap-1 rounded-[8px] border p-1"
        style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          onClick={() => handleSwitchMode('signin')}
          className="min-h-[40px] rounded-[6px] text-xs font-semibold transition-colors"
          style={
            mode === 'signin'
              ? { background: 'var(--ink)', color: 'var(--bg)' }
              : { color: 'var(--muted)' }
          }
        >
          {isDe ? 'Anmelden' : 'Sign In'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          onClick={() => handleSwitchMode('signup')}
          className="min-h-[40px] rounded-[6px] text-xs font-semibold transition-colors"
          style={
            mode === 'signup'
              ? { background: 'var(--ink)', color: 'var(--bg)' }
              : { color: 'var(--muted)' }
          }
        >
          {isDe ? 'Konto erstellen' : 'Create Account'}
        </button>
      </div>

      {cloudError && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#C62828]/35 bg-[#FDF2F2] dark:bg-[#2A1B1B] px-3 py-2.5 text-xs leading-relaxed text-[#7F1D1D] dark:text-[#F5B5B5]"
        >
          {cloudError}
        </div>
      )}

      {(cloudNeedsBrowserLink || isEmbeddedIframe) && standaloneUrl && (
        <a
          href={standaloneUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="lh-btn sm w-full min-h-[44px] justify-center"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{isDe ? 'Im Browser öffnen zum Anmelden' : 'Open in Browser to Sign In'}</span>
        </a>
      )}

      <button
        type="button"
        disabled={googleBusy || submitting}
        onClick={() => void handleGoogle()}
        className="lh-btn w-full min-h-[44px] justify-center"
      >
        {googleBusy ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        )}
        <span>{isDe ? 'Mit Google fortfahren' : 'Continue with Google'}</span>
      </button>

      <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--muted)' }}>
        <span className="flex-1 h-px" style={{ background: 'var(--border)' }} />
        <span>{isDe ? 'oder mit E-Mail' : 'or with email'}</span>
        <span className="flex-1 h-px" style={{ background: 'var(--border)' }} />
      </div>

      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
        {mode === 'signup' && (
          <label className="flex flex-col gap-1 text-xs">
            <span style={{ color: 'var(--muted)' }}>
              {isDe ? 'Anzeigename (optional)' : 'Display name (optional)'}
            </span>
            <input
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={isDe ? 'z. B. Lernprofil' : 'e.g. Study Profile'}
              className="subj-select w-full"
              style={{ minHeight: '44px', fontSize: '14px' }}
            />
          </label>
        )}

        <label className="flex flex-col gap-1 text-xs">
          <span style={{ color: 'var(--muted)' }}>{isDe ? 'E-Mail-Adresse' : 'Email address'}</span>
          <input
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder="name@example.de"
            className="subj-select w-full"
            style={{
              minHeight: '44px',
              fontSize: '14px',
              borderColor: fieldErrors.email ? 'var(--red)' : undefined,
            }}
          />
          {fieldErrors.email && (
            <span id="auth-email-error" role="alert" className="text-[12px]" style={{ color: 'var(--red)' }}>
              {fieldErrors.email}
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-xs">
          <span style={{ color: 'var(--muted)' }}>{isDe ? 'Passwort' : 'Password'}</span>
          <div className="relative flex items-center">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }}
              placeholder={
                mode === 'signup'
                  ? isDe
                    ? 'Mind. 8 Zeichen, Buchstaben & Zahl'
                    : 'Min. 8 chars, letters & number'
                  : '••••••••'
              }
              className="subj-select w-full pr-12"
              style={{
                minHeight: '44px',
                fontSize: '14px',
                borderColor: fieldErrors.password ? 'var(--red)' : undefined,
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? isDe
                    ? 'Passwort verbergen'
                    : 'Hide password'
                  : isDe
                    ? 'Passwort anzeigen'
                    : 'Show password'
              }
              className="absolute right-0 top-0 bottom-0 min-w-[44px] inline-flex items-center justify-center rounded-r-[7px]"
              style={{ color: 'var(--muted)' }}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <span id="auth-password-error" role="alert" className="text-[12px]" style={{ color: 'var(--red)' }}>
              {fieldErrors.password}
            </span>
          )}
        </label>

        {mode === 'signup' && (
          <label className="flex flex-col gap-1 text-xs">
            <span style={{ color: 'var(--muted)' }}>
              {isDe ? 'Passwort bestätigen' : 'Confirm password'}
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? 'auth-confirm-error' : undefined}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
              placeholder="••••••••"
              className="subj-select w-full"
              style={{
                minHeight: '44px',
                fontSize: '14px',
                borderColor: fieldErrors.confirmPassword ? 'var(--red)' : undefined,
              }}
            />
            {fieldErrors.confirmPassword && (
              <span id="auth-confirm-error" role="alert" className="text-[12px]" style={{ color: 'var(--red)' }}>
                {fieldErrors.confirmPassword}
              </span>
            )}
          </label>
        )}

        <button
          type="submit"
          disabled={submitting || googleBusy}
          className="lh-btn primary w-full min-h-[44px] justify-center"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {mode === 'signin'
              ? isDe
                ? 'Mit E-Mail anmelden'
                : 'Sign in with Email'
              : isDe
                ? 'Konto erstellen'
                : 'Create Account'}
          </span>
        </button>
      </form>

      {showGuestButton && onContinueAsGuest && (
        <button
          type="button"
          onClick={onContinueAsGuest}
          className="lh-btn w-full min-h-[44px] justify-center"
        >
          <ShieldCheck className="w-4 h-4" style={{ color: 'var(--sage)' }} />
          <span>{isDe ? 'Als Gast fortfahren (nur lokal)' : 'Continue as Guest (local-only)'}</span>
        </button>
      )}
    </div>
  );
};
