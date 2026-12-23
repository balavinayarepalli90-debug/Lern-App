import React from 'react';
import type { LanguageMode, MainView } from '../types/study';

interface LegalFooterProps {
  languageMode: LanguageMode;
  isSignedIn: boolean;
  onSelectView: (view: MainView) => void;
  onOpenConsent: () => void;
}

export const LegalFooter: React.FC<LegalFooterProps> = ({
  languageMode,
  isSignedIn,
  onSelectView,
  onOpenConsent,
}) => {
  const isDe = languageMode === 'de_only';

  return (
    <footer
      aria-label={isDe ? 'Rechtliche Hinweise' : 'Legal links'}
      className="no-print border-t px-4 sm:px-6 py-2.5 mt-auto"
      style={{
        borderColor: 'var(--border)',
        background: 'var(--bg)',
      }}
    >
      <div className="max-w-[1140px] mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12px]" style={{ color: 'var(--muted)' }}>
        <span className="whitespace-nowrap">
          Lernheft · {isDe ? 'Lokaler Gast-Modus aktiv' : 'Local-first study desk'}
        </span>

        <nav aria-label={isDe ? 'Pflichtangaben' : 'Legal navigation'} className="flex flex-wrap items-center gap-x-1 gap-y-1">
          <a
            href="/impressum"
            onClick={(e) => {
              e.preventDefault();
              onSelectView('legal_impressum');
            }}
            className="inline-flex items-center min-h-[44px] sm:min-h-[32px] px-2 rounded-[6px] underline-offset-2 hover:underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            Impressum
          </a>
          <a
            href="/datenschutz"
            onClick={(e) => {
              e.preventDefault();
              onSelectView('legal_datenschutz');
            }}
            className="inline-flex items-center min-h-[44px] sm:min-h-[32px] px-2 rounded-[6px] underline-offset-2 hover:underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            Datenschutz
          </a>
          <button
            type="button"
            onClick={onOpenConsent}
            className="inline-flex items-center min-h-[44px] sm:min-h-[32px] px-2 rounded-[6px] bg-transparent border-0 text-[12px] underline-offset-2 hover:underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            style={{ color: 'var(--muted)' }}
          >
            {isDe ? 'Datenschutz-Einstellungen' : 'Privacy Settings'}
          </button>
          {!isSignedIn && (
            <a
              href="/login"
              onClick={(e) => {
                e.preventDefault();
                onSelectView('login');
              }}
              className="inline-flex items-center min-h-[44px] sm:min-h-[32px] px-2 rounded-[6px] underline-offset-2 hover:underline hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              {isDe ? 'Anmelden' : 'Sign In'}
            </a>
          )}
        </nav>
      </div>
    </footer>
  );
};
