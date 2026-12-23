import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { LanguageMode, MainView } from '../types/study';
import type { CloudSyncStatus, CloudUserProfile } from '../services/cloudSync';
import { AuthPanel } from './AuthPanel';
import { ZenoLogo } from './brand/ZenoLogo';

interface LoginViewProps {
  languageMode: LanguageMode;
  authReady: boolean;
  cloudUser: CloudUserProfile | null;
  cloudStatus: CloudSyncStatus;
  cloudLastSyncedAt: string | null;
  cloudError: string | null;
  cloudNeedsBrowserLink: boolean;
  standaloneUrl: string;
  isEmbeddedIframe: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<boolean>;
  onSignUpEmail: (email: string, password: string, displayName: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onClearError: () => void;
  onSelectView: (view: MainView) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  languageMode,
  authReady,
  cloudUser,
  cloudStatus,
  cloudLastSyncedAt,
  cloudError,
  cloudNeedsBrowserLink,
  standaloneUrl,
  isEmbeddedIframe,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
  onSignOut,
  onSyncNow,
  onClearError,
  onSelectView,
}) => {
  const isDe = languageMode === 'de_only';

  return (
    <section
      aria-label={isDe ? 'Anmeldung und Cloud-Sicherung' : 'Sign in and cloud backup'}
      className="max-w-[460px] mx-auto py-4 sm:py-8 space-y-5 animate-page-enter"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectView('home')}
          className="lh-btn sm min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isDe ? 'Zurück zur Startseite' : 'Back to Home'}</span>
        </button>
      </div>

      <div className="lh-card space-y-4">
        <div className="space-y-2">
          <ZenoLogo variant="wordmark" size={28} />
          <div className="eyebrow">{isDe ? 'Optionale Anmeldung' : 'Optional Sign-In'}</div>
          <h2 className="font-serif text-[26px] leading-tight m-0" style={{ color: 'var(--ink)' }}>
            {cloudUser
              ? isDe
                ? 'Dein Lernkonto'
                : 'Your Study Account'
              : isDe
                ? 'Bei Zeno anmelden'
                : 'Sign in to Zeno'}
          </h2>
          <p className="text-[13.5px] leading-relaxed m-0" style={{ color: 'var(--muted)' }}>
            {isDe
              ? 'Du brauchst kein Konto, um Zeno, das Whiteboard oder deine Notizen zu nutzen. Melde dich nur an, wenn du deine Hefte auf mehreren Geräten sichern möchtest.'
              : 'You never need an account to browse Home, use the Whiteboard, or study locally. Sign in only if you want to back up your notebooks across devices.'}
          </p>
        </div>

        <AuthPanel
          languageMode={languageMode}
          authReady={authReady}
          cloudUser={cloudUser}
          cloudStatus={cloudStatus}
          cloudLastSyncedAt={cloudLastSyncedAt}
          cloudError={cloudError}
          cloudNeedsBrowserLink={cloudNeedsBrowserLink}
          standaloneUrl={standaloneUrl}
          isEmbeddedIframe={isEmbeddedIframe}
          onSignInGoogle={onSignInGoogle}
          onSignInEmail={onSignInEmail}
          onSignUpEmail={onSignUpEmail}
          onSignOut={onSignOut}
          onSyncNow={onSyncNow}
          onContinueAsGuest={() => onSelectView('home')}
          onClearError={onClearError}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs" style={{ color: 'var(--muted)' }}>
        <a
          href="/whiteboard"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('whiteboard');
          }}
          className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-[6px] underline underline-offset-2 hover:text-[#292524] dark:hover:text-[#FFF8F0]"
        >
          Whiteboard
        </a>
        <a
          href="/impressum"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('legal_impressum');
          }}
          className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-[6px] underline underline-offset-2 hover:text-[#292524] dark:hover:text-[#FFF8F0]"
        >
          Impressum
        </a>
        <a
          href="/datenschutz"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('legal_datenschutz');
          }}
          className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-[6px] underline underline-offset-2 hover:text-[#292524] dark:hover:text-[#FFF8F0]"
        >
          Datenschutz
        </a>
      </div>
    </section>
  );
};
