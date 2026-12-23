import React, { useEffect } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FileText,
  Home,
  Inbox,
  LayoutGrid,
  Pin,
  PinOff,
  Presentation,
  Search,
  Settings,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { LanguageMode, MainView } from '../types/study';
import { ZenoLogo } from './brand/ZenoLogo';

export interface SidebarNavItem {
  id: MainView;
  section: 'core' | 'exam' | 'system';
  label: string;
  labelDe: string;
  icon: React.ReactNode;
  badge?: number;
  matchesViews?: MainView[];
}

interface SubjectSidebarProps {
  activeView: MainView;
  languageMode: LanguageMode;
  strictExamLocked: boolean;
  inboxCount: number;
  subjectCount: number;
  pinned?: boolean;
  onTogglePinned?: () => void;
  onSelectView: (view: MainView) => void;
  onOpenCommandPalette?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const SubjectSidebar: React.FC<SubjectSidebarProps> = ({
  activeView,
  languageMode,
  strictExamLocked,
  inboxCount,
  subjectCount,
  pinned = false,
  onTogglePinned,
  onSelectView,
  onOpenCommandPalette,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const isDe = languageMode === 'de_only';

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const navItems: SidebarNavItem[] = [
    {
      id: 'home',
      section: 'core',
      label: 'Home',
      labelDe: 'Startseite',
      icon: <Home aria-hidden="true" />,
    },
    {
      id: 'overview',
      section: 'core',
      label: 'Overview',
      labelDe: 'Übersicht',
      icon: <LayoutGrid aria-hidden="true" />,
    },
    {
      id: 'inbox',
      section: 'core',
      label: 'School Dump Inbox',
      labelDe: 'Posteingang',
      icon: <Inbox aria-hidden="true" />,
      badge: inboxCount,
    },
    {
      id: 'subjects',
      section: 'core',
      label: `${subjectCount} Subjects`,
      labelDe: `${subjectCount} Fächer`,
      icon: <BookOpen aria-hidden="true" />,
      matchesViews: ['subjects', 'workspace', 'active_learning'],
    },
    {
      id: 'whiteboard',
      section: 'core',
      label: 'Whiteboard',
      labelDe: 'Whiteboard',
      icon: <Presentation aria-hidden="true" />,
    },
    {
      id: 'probe_lek',
      section: 'exam',
      label: 'Probe-LEK & Grader',
      labelDe: 'Probe-LEK & Korrektur',
      icon: <FileText aria-hidden="true" />,
    },
    {
      id: 'quiz',
      section: 'exam',
      label: 'Practice Quiz',
      labelDe: 'Übungs-Quiz',
      icon: <CheckCircle2 aria-hidden="true" />,
    },
    {
      id: 'teacher_dna',
      section: 'exam',
      label: 'Teacher DNA',
      labelDe: 'Lehrer-DNA',
      icon: <Users aria-hidden="true" />,
    },
    {
      id: 'lek_predictor',
      section: 'exam',
      label: 'LEK Predictor',
      labelDe: 'LEK-Vorhersage',
      icon: <TrendingUp aria-hidden="true" />,
    },
    {
      id: 'timetable',
      section: 'exam',
      label: 'Timetable',
      labelDe: 'Stundenplan',
      icon: <CalendarDays aria-hidden="true" />,
      matchesViews: ['timetable', 'daily_flow'],
    },
    {
      id: 'settings',
      section: 'system',
      label: 'Account & Scales',
      labelDe: 'Konto & Noten',
      icon: <Settings aria-hidden="true" />,
      matchesViews: ['settings', 'login', 'legal_impressum', 'legal_datenschutz'],
    },
  ];

  const isItemActive = (item: SidebarNavItem) => {
    if (item.matchesViews) return item.matchesViews.includes(activeView);
    return activeView === item.id;
  };

  const renderSection = (section: SidebarNavItem['section'], title: string, isMobile: boolean) => {
    const items = navItems.filter((item) => item.section === section);
    return (
      <React.Fragment key={section}>
        <div
          className={isMobile ? 'px-2.5 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.08em]' : 'lh-rail-sec-label'}
          style={isMobile ? { color: 'var(--subtle)' } : undefined}
        >
          {title}
        </div>
        {items.map((item) => {
          const active = isItemActive(item);
          const disabled = strictExamLocked && item.id !== 'probe_lek';
          const label = isDe ? item.labelDe : item.label;
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              title={label}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                onSelectView(item.id);
                if (isMobile) onCloseMobile?.();
              }}
              className={`lh-nav-btn ${active ? 'active' : ''}`}
              style={isMobile ? { minHeight: '44px' } : undefined}
            >
              {item.icon}
              <span className="lh-nav-lbl truncate">{label}</span>
              {item.badge !== undefined && (
                <>
                  <span className="lh-nav-count" aria-label={`${item.badge} items in inbox`}>
                    {item.badge}
                  </span>
                  {!isMobile && item.badge > 0 && <span className="lh-nav-dot-badge" aria-hidden="true" />}
                </>
              )}
            </button>
          );
        })}
      </React.Fragment>
    );
  };

  if (mobileOpen) {
    return (
      <div
        className="lh-drawer no-print animate-backdrop-in"
        role="dialog"
        aria-modal="true"
        aria-label="Zeno Navigation"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCloseMobile?.();
        }}
      >
        <div className="lh-drawer-panel animate-drawer-left">
          <div
            className="flex items-center justify-between pb-3 mb-2 border-b"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-2.5">
              <ZenoLogo variant="icon" size={28} />
              <div className="leading-tight">
                <strong className="block font-serif text-[16px]" style={{ color: 'var(--ink)' }}>
                  Zeno
                </strong>
                <span className="block text-[11px]" style={{ color: 'var(--subtle)' }}>
                  {isDe ? 'Ruhiger Lernplatz' : 'Calm Study Desk'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close menu"
              className="icon-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenCommandPalette();
              }}
              className="lh-btn sm w-full justify-start mb-2"
              style={{ minHeight: '44px', color: 'var(--muted)' }}
            >
              <Search className="w-4 h-4" />
              <span>{isDe ? 'Schreibtisch durchsuchen…' : 'Search desk...'}</span>
            </button>
          )}

          <nav aria-label="Mobile Zeno navigation" className="flex-1 overflow-y-auto flex flex-col gap-0.5">
            {renderSection('core', isDe ? 'Start' : 'Core', true)}
            {renderSection('exam', isDe ? 'Prüfung' : 'Exam Tools', true)}
            {renderSection('system', isDe ? 'System' : 'System', true)}
          </nav>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label="Zeno Navigation"
      className={`lh-rail no-print ${pinned ? 'pinned' : ''}`}
    >
      <button
        type="button"
        disabled={strictExamLocked}
        onClick={() => onSelectView('home')}
        className="lh-brand-row w-full text-left bg-transparent border-0"
        title="Zeno Home"
      >
        <ZenoLogo variant="icon" size={28} />
        <div className="lh-brand-txt">
          <strong>Zeno</strong>
          <span>{isDe ? 'Ruhiger Lernplatz' : 'Calm Study Desk'}</span>
        </div>
      </button>

      <nav aria-label="Primary navigation" className="lh-rail-nav">
        {renderSection('core', isDe ? 'Start' : 'Core', false)}
        {renderSection('exam', isDe ? 'Prüfung' : 'Exam Tools', false)}
        {renderSection('system', isDe ? 'System' : 'System', false)}
      </nav>

      <div className="lh-rail-foot">
        {onTogglePinned && (
          <button
            type="button"
            onClick={onTogglePinned}
            aria-pressed={pinned}
            aria-label={pinned ? 'Unpin sidebar' : 'Pin sidebar'}
            title={pinned ? 'Unpin sidebar' : 'Pin sidebar'}
            className="lh-nav-btn"
          >
            {pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
            <span className="lh-nav-lbl">{pinned ? (isDe ? 'Leiste lösen' : 'Unpin Sidebar') : (isDe ? 'Anheften' : 'Pin Sidebar')}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
