import React from 'react';
import { Accessibility, Cloud, Menu, Moon, Search, Sun } from 'lucide-react';
import type { CountryCode, LanguageMode, MainView, SubjectHub } from '../types/study';
import type { CloudSyncStatus, CloudUserProfile } from '../services/cloudSync';

interface TopBarProps {
  activeView: MainView;
  subject: SubjectHub;
  subjectCount: number;
  country: CountryCode;
  languageMode: LanguageMode;
  theme: 'light' | 'dark';
  strictExamLocked: boolean;
  authReady?: boolean;
  cloudUser?: CloudUserProfile | null;
  cloudStatus?: CloudSyncStatus;
  onToggleTheme: () => void;
  onOpenMobileNav: () => void;
  onOpenCommandPalette: () => void;
  onOpenSpickzettel: () => void;
  onOpenAccessibility: () => void;
  onSelectView: (view: MainView) => void;
}

const SCALE_LABELS: Record<CountryCode, string> = {
  DE: 'DE Scale (1–6)',
  US: 'US Scale (A–F)',
  UK: 'UK Scale (9–1)',
  FR: 'FR Scale (0–20)',
  CH: 'CH Scale (1–6)',
  IN: 'IN Scale (A1–E)',
};

export function getViewTitle(view: MainView, subject: SubjectHub, subjectCount: number, isDe: boolean): string {
  switch (view) {
    case 'home':
      return isDe ? 'Startseite' : 'Home';
    case 'not_found':
      return isDe ? 'Nicht gefunden' : 'Not found';
    case 'overview':
      return isDe ? 'Übersicht' : 'Overview';
    case 'inbox':
      return isDe ? 'Posteingang' : 'School Dump Inbox';
    case 'subjects':
      return isDe ? `${subjectCount} Fächer` : `${subjectCount} Subjects`;
    case 'workspace':
      return isDe ? subject.germanName : subject.name;
    case 'active_learning':
      return isDe ? `Üben · ${subject.germanName}` : `Practice · ${subject.name}`;
    case 'whiteboard':
      return 'Whiteboard';
    case 'probe_lek':
      return isDe ? 'Probe-LEK & Korrektur' : 'Probe-LEK & Grader';
    case 'quiz':
      return isDe ? 'Übungs-Quiz' : 'Practice Quiz';
    case 'teacher_dna':
      return isDe ? 'Lehrer-DNA' : 'Teacher DNA';
    case 'lek_predictor':
      return isDe ? 'LEK-Vorhersage' : 'LEK Predictor';
    case 'timetable':
      return isDe ? 'Stundenplan' : 'Week Timetable';
    case 'daily_flow':
      return isDe ? 'Tagesplan' : 'Daily Flow';
    case 'settings':
      return isDe ? 'Konto & Noten' : 'Account & Scales';
    case 'login':
      return isDe ? 'Anmelden' : 'Sign In';
    case 'legal_impressum':
      return 'Impressum';
    case 'legal_datenschutz':
      return 'Datenschutz';
    default:
      return 'Zeno';
  }
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  subject,
  subjectCount,
  country,
  languageMode,
  theme,
  strictExamLocked,
  authReady = true,
  cloudUser = null,
  cloudStatus = 'guest',
  onToggleTheme,
  onOpenMobileNav,
  onOpenCommandPalette,
  onOpenSpickzettel,
  onOpenAccessibility,
  onSelectView,
}) => {
  const isDe = languageMode === 'de_only';
  const title = getViewTitle(activeView, subject, subjectCount, isDe);
  const scaleBadge = SCALE_LABELS[country] ?? `${country} Scale`;

  const cloudBtnLabel = !authReady
    ? '···'
    : cloudStatus === 'syncing' || cloudStatus === 'connecting'
      ? isDe
        ? 'Sichert…'
        : 'Syncing…'
      : cloudUser
        ? isDe
          ? 'Cloud'
          : 'Cloud'
        : isDe
          ? 'Anmelden'
          : 'Sign In';

  return (
    <header className="lh-topbar no-print">
      <div className="top-l">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label={isDe ? 'Menü öffnen' : 'Open menu'}
          className="icon-btn mobile-menu"
        >
          <Menu className="w-[18px] h-[18px]" strokeWidth={2} />
        </button>

        <div className="crumbs">
          <h1>{title}</h1>
          <button
            type="button"
            disabled={strictExamLocked}
            onClick={() => onSelectView('settings')}
            data-compact-target="true"
            title={isDe ? 'Notenskala ändern' : 'Change country grading scale'}
            className="crumb-tag disabled:opacity-50"
          >
            {scaleBadge}
          </button>
        </div>
      </div>

      <div className="top-r">
        <button
          type="button"
          disabled={strictExamLocked}
          onClick={onOpenCommandPalette}
          data-compact-target="true"
          title={isDe ? 'Schnellsuche (⌘K)' : 'Quick Search (Cmd+K)'}
          className="cmd-trigger disabled:opacity-45"
        >
          <Search className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
          <span>{isDe ? 'Suchen...' : 'Search desk...'}</span>
          <span className="cmd-kbd">&#8984;K</span>
        </button>

        <button
          type="button"
          disabled={strictExamLocked || !authReady}
          onClick={() => onSelectView(cloudUser ? 'settings' : 'login')}
          data-testid="topbar-auth-btn"
          title={
            cloudUser
              ? isDe
                ? `Angemeldet als ${cloudUser.displayName || cloudUser.email} — Konto & Cloud-Sicherung öffnen`
                : `Signed in as ${cloudUser.displayName || cloudUser.email} — Open account & cloud backup`
              : isDe
                ? 'Optional anmelden'
                : 'Optional sign in'
          }
          aria-label={
            cloudUser
              ? isDe
                ? `Konto: ${cloudUser.displayName || cloudUser.email}`
                : `Account: ${cloudUser.displayName || cloudUser.email}`
              : isDe
                ? 'Anmelden'
                : 'Sign In'
          }
          className="lh-btn sm topbar-cloud disabled:opacity-50"
        >
          <Cloud className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
          <span className="topbar-cloud-lbl">{cloudBtnLabel}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSpickzettel}
          className="lh-btn sm topbar-spick"
        >
          Spickzettel
        </button>

        <button
          type="button"
          onClick={onOpenAccessibility}
          title={isDe ? 'Barrierefreiheit' : 'Accessibility'}
          aria-label={isDe ? 'Barrierefreiheit' : 'Accessibility'}
          className="icon-btn"
        >
          <Accessibility className="w-[17px] h-[17px]" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          data-testid="theme-toggle"
          onClick={onToggleTheme}
          aria-pressed={theme === 'dark'}
          title={
            theme === 'dark'
              ? isDe
                ? 'Zu hellem Design wechseln'
                : 'Switch to Light theme'
              : isDe
                ? 'Zu dunklem Design wechseln'
                : 'Switch to Dark theme'
          }
          aria-label={
            theme === 'dark'
              ? isDe
                ? 'Zu hellem Design wechseln'
                : 'Switch to light theme'
              : isDe
                ? 'Zu dunklem Design wechseln'
                : 'Switch to dark theme'
          }
          className="icon-btn"
        >
          {theme === 'dark' ? (
            <Sun className="w-[17px] h-[17px]" strokeWidth={1.9} />
          ) : (
            <Moon className="w-[17px] h-[17px]" strokeWidth={1.9} />
          )}
        </button>
      </div>
    </header>
  );
};
