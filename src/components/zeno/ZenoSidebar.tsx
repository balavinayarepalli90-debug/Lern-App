import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Brain,
  Calendar,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  LayoutGrid,
  MessageSquare,
  PenLine,
  Settings,
  Sparkles,
} from 'lucide-react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import { isFeatureEnabled, type FeatureOverrides, type ZenoFeatureId } from '../../lib/zenoFeatures';
import { loadString, saveString, zenoKeys } from '../../lib/zenoStorage';
import type { ZenoFolder, ZenoView } from './types';
import { StudyPal } from '../study-pal/StudyPal';
import { useStudyPal } from '../../context/StudyPalContext';
import { STUDY_PAL_META } from '../../lib/studyPal';

export type SidebarMode = 'pinned' | 'icons' | 'autohide';

const SIDEBAR_MODES: SidebarMode[] = ['pinned', 'icons', 'autohide'];

export interface ZenoChatThread {
  id: string;
  title: string;
  pinned?: boolean;
  messages?: Array<{ id: string; role: 'user' | 'zeno'; text: string; mode?: string }>;
}

export interface ZenoSidebarProps {
  lang: AppLang;
  grade: number;
  featureOverrides: FeatureOverrides;
  view: ZenoView;
  onNavigate: (view: ZenoView) => void;
  threads?: ZenoChatThread[];
  activeChatId?: string | null;
  onChatSelect?: (id: string) => void;
  onNewChat?: () => void;
  folders: ZenoFolder[];
  globalSubject: string;
  onGlobalSubjectChange: (code: string) => void;
  isSignedIn: boolean;
  userLabel?: string;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onOpenSettings?: () => void;
  sidebarMode?: SidebarMode;
  onSidebarModeChange?: (mode: SidebarMode) => void;
}

function modeShort(mode: SidebarMode, lang: AppLang): string {
  if (mode === 'pinned') return lang === 'de' ? 'Fest' : 'Pinned';
  if (mode === 'icons') return 'Icons';
  return 'Auto';
}

function modeLabel(mode: SidebarMode, lang: AppLang): string {
  if (mode === 'pinned') return t(lang, 'sbPinned');
  if (mode === 'icons') return t(lang, 'sbIcons');
  return t(lang, 'sbAutohide');
}

function nextMode(current: SidebarMode): SidebarMode {
  const i = SIDEBAR_MODES.indexOf(current);
  return SIDEBAR_MODES[(i + 1) % SIDEBAR_MODES.length]!;
}

export function ZenoSidebar({
  lang,
  grade,
  featureOverrides,
  view,
  onNavigate,
  threads = [],
  activeChatId,
  onChatSelect,
  onNewChat,
  folders,
  globalSubject,
  onGlobalSubjectChange,
  isSignedIn,
  userLabel,
  onSignIn,
  onSignOut,
  onOpenSettings,
  sidebarMode: sidebarModeProp,
  onSidebarModeChange,
}: ZenoSidebarProps) {
  const { pal } = useStudyPal();
  const [internalMode, setInternalMode] = useState<SidebarMode>(() => {
    const saved = loadString(zenoKeys.sidebarMode, 'pinned');
    return SIDEBAR_MODES.includes(saved as SidebarMode) ? (saved as SidebarMode) : 'pinned';
  });
  const sidebarMode = sidebarModeProp ?? internalMode;

  const setSidebarMode = useCallback(
    (mode: SidebarMode) => {
      if (onSidebarModeChange) onSidebarModeChange(mode);
      else setInternalMode(mode);
      saveString(zenoKeys.sidebarMode, mode);
    },
    [onSidebarModeChange]
  );

  const [hoverOpen, setHoverOpen] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const openHover = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 640) return;
    if (sidebarMode === 'pinned') return;
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setHoverOpen(true);
  }, [sidebarMode]);

  const scheduleCloseHover = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 640) return;
    if (sidebarMode === 'pinned') return;
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setHoverOpen(false), 200);
  }, [sidebarMode]);

  useEffect(() => {
    if (sidebarMode === 'pinned') setHoverOpen(false);
  }, [sidebarMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showFeature = (id: ZenoFeatureId) => isFeatureEnabled(id, grade, featureOverrides);

  const navItem = (
    target: ZenoView,
    featureId: ZenoFeatureId | null,
    icon: React.ReactNode,
    labelKey: Parameters<typeof t>[1]
  ) => {
    if (featureId && !showFeature(featureId)) return null;
    return (
      <button
        type="button"
        className={`nav-item${view === target ? ' active' : ''}`}
        onClick={() => {
          onNavigate(target);
          setMobileOpen(false);
        }}
      >
        {icon}
        <span className="nav-text">{t(lang, labelKey)}</span>
      </button>
    );
  };

  const sortedThreads = [...threads].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  const sidebarClass = [
    'sidebar',
    hoverOpen ? 'hover-open' : '',
    mobileOpen ? 'mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <input
        type="checkbox"
        id="zeno-sidebar-mode-storage"
        hidden
        readOnly
        aria-hidden
      />
      <div
        className={`drawer-backdrop${mobileOpen ? ' open' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden={!mobileOpen}
      />
      {sidebarMode === 'autohide' && (
        <div
          className="sidebar-edge-trigger"
          onMouseEnter={openHover}
          aria-hidden
        />
      )}
      <aside
        className={sidebarClass}
        onMouseEnter={openHover}
        onMouseLeave={scheduleCloseHover}
        aria-label={lang === 'de' ? 'Seitenleiste' : 'Sidebar'}
      >
        <div className="sidebar-top">
          <button
            type="button"
            className="brand"
            onClick={() => onNavigate('home')}
            aria-label="Zeno"
          >
            <img
              className="brand-logo brand-logo-light"
              src="/assets/zeno/zeno-logo-light.webp"
              alt=""
              width={24}
              height={24}
            />
            <img
              className="brand-logo brand-logo-dark"
              src="/assets/zeno/zeno-logo-dark.webp"
              alt=""
              width={24}
              height={24}
            />
            <span className="brand-text">Zeno</span>
          </button>
          <button
            type="button"
            className="sidebar-mode-btn"
            data-active-mode={sidebarMode}
            title={
              lang === 'de'
                ? `Seitenleiste: ${modeLabel(sidebarMode, lang)} (klicken zum Wechseln)`
                : `Sidebar: ${modeLabel(sidebarMode, lang)} (click to switch)`
            }
            onClick={() => setSidebarMode(nextMode(sidebarMode))}
          >
            <span>{modeShort(sidebarMode, lang)}</span>
          </button>
        </div>

        <SidebarHistory
          lang={lang}
          threads={sortedThreads}
          activeChatId={activeChatId}
          onChatSelect={onChatSelect}
          onNewChat={onNewChat}
        />

        <nav className="nav-scroll" aria-label={t(lang, 'groupTools')}>
          <SidebarGroupLabel text={lang === 'de' ? 'Schreibtisch' : 'Desk'} />
          {navItem('home', null, <MessageSquare size={17} />, 'navHome')}
          {navItem('notes', null, <FileText size={17} />, 'navNotes')}

          <SidebarGroupLabel text={t(lang, 'groupTools')} />
          {navItem('whiteboard', 'whiteboard', <PenLine size={17} />, 'navBoard')}
          {navItem('quiz', 'quiz', <Brain size={17} />, 'navQuiz')}
          {navItem('plan', 'plan', <Calendar size={17} />, 'navPlan')}
          {navItem('spickzettel', 'spickzettel', <ClipboardList size={17} />, 'navSpick')}
          {navItem('focus', 'focus', <Clock size={17} />, 'navFocus')}
          {navItem('probelek', 'probelek', <GraduationCap size={17} />, 'navProbe')}
          {navItem('teacherdna', 'teacherdna', <Sparkles size={17} />, 'navTeacher')}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-subject-box">
            <select
              className="sidebar-subject-select"
              value={globalSubject}
              onChange={(e) => onGlobalSubjectChange(e.target.value)}
              aria-label={t(lang, 'allSubjects')}
            >
              <option value="ALL">{t(lang, 'allSubjects')}</option>
              {folders.map((f) => (
                <option key={f.code} value={f.code}>
                  {f.name} ({f.code})
                </option>
              ))}
            </select>
            {globalSubject !== 'ALL' && (
              <span
                className={`folder-dot dot-${folders.find((f) => f.code === globalSubject)?.dot ?? 'coral'}`}
                id="globalSubjectDot"
                aria-hidden
              />
            )}
          </div>
          <button
            type="button"
            className="pal-sidebar-peek"
            onClick={() => {
              onOpenSettings?.();
              onNavigate('settings');
              setMobileOpen(false);
            }}
            aria-label={
              lang === 'de'
                ? `Lernbegleiter: ${STUDY_PAL_META[pal].name}. In Einstellungen wechseln.`
                : `Study pal: ${STUDY_PAL_META[pal].name}. Switch in Settings.`
            }
          >
            <StudyPal pose="peeking" size={28} variant="svg" decorative />
            <span className="nav-text">
              {STUDY_PAL_META[pal].name} · {lang === 'de' ? 'Begleiter' : 'Study Pal'}
            </span>
          </button>
          <button
            type="button"
            className={`nav-item${view === 'settings' ? ' active' : ''}`}
            onClick={() => {
              onOpenSettings?.();
              onNavigate('settings');
              setMobileOpen(false);
            }}
          >
            <Settings size={17} />
            <span className="nav-text">{t(lang, 'navSettings')}</span>
          </button>
          <button
            type="button"
            className="signin-btn nav-item"
            onClick={() => (isSignedIn ? onSignOut?.() : onSignIn?.())}
          >
            <span className="signin-text">
              {isSignedIn ? userLabel ?? (lang === 'de' ? 'Schüler' : 'Student') : t(lang, 'signIn')}
            </span>
          </button>
          {isSignedIn && (
            <button type="button" className="rail-signout-btn text-link" onClick={() => onSignOut?.()}>
              {t(lang, 'signOut')}
            </button>
          )}
        </div>
      </aside>

      <header className="mobile-bar">
        <button
          type="button"
          className="mobile-btn"
          aria-expanded={mobileOpen}
          aria-label={lang === 'de' ? 'Menü' : 'Menu'}
          onClick={() => setMobileOpen(true)}
        >
          <LayoutGrid size={18} />
          <span>{lang === 'de' ? 'Menü' : 'Menu'}</span>
        </button>
        <span className="brand-text" style={{ fontWeight: 700 }}>
          Zeno
        </span>
        <span style={{ width: 44 }} aria-hidden />
      </header>
    </>
  );
}

function SidebarGroupLabel({ text }: { text: string }) {
  return <div className="nav-group-label">{text}</div>;
}

function SidebarHistory({
  lang,
  threads,
  activeChatId,
  onChatSelect,
  onNewChat,
}: {
  lang: AppLang;
  threads: ZenoChatThread[];
  activeChatId?: string | null;
  onChatSelect?: (id: string) => void;
  onNewChat?: () => void;
}) {
  return (
    <div className="sidebar-history">
      <div className="sidebar-history-head">
        <span className="sidebar-history-label">{t(lang, 'chatHistory')}</span>
        <button
          type="button"
          className="icon-btn sidebar-history-new"
          title={t(lang, 'newChat')}
          aria-label={t(lang, 'newChat')}
          onClick={() => onNewChat?.()}
        >
          +
        </button>
      </div>
      <div className="sidebar-history-list">
        {threads.length === 0 ? (
          <p className="sidebar-history-empty">{lang === 'de' ? 'Noch keine Chats' : 'No chats yet'}</p>
        ) : (
          threads.map((th) => (
            <button
              key={th.id}
              type="button"
              className={`sidebar-history-item${activeChatId === th.id ? ' active' : ''}`}
              onClick={() => onChatSelect?.(th.id)}
            >
              <BookOpen size={14} aria-hidden />
              <span className="sidebar-history-title">{th.title}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}