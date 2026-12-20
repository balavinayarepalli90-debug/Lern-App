import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Home,
  Inbox,
  BookOpen,
  FileCheck2,
  UserCheck,
  TrendingUp,
  Layers,
  CalendarClock,
  CalendarDays,
  MessageSquare,
  FolderOpen,
  FileSpreadsheet,
  Plus,
  X,
  Lock,
  ChevronRight,
  Clock,
  Play,
  Pause,
  Pin,
  PinOff,
  Sun,
  Moon,
  User,
} from 'lucide-react';
import type { LanguageMode, MainView, PlanTier, SubjectHub } from '../types/study';
import { getDaysUntilDate } from '../utils/gradingEngine';
import { safeArray } from '../lib/safeArray';

export type DailySubTabId = 'overview' | 'timetable' | 'spickzettel' | 'archive_map' | 'catchup_drive';

interface SubjectSidebarProps {
  subjects: SubjectHub[];
  activeSubjectId: string;
  activeView: MainView;
  activeDailySubTab?: DailySubTabId;
  languageMode: LanguageMode;
  strictExamLocked: boolean;
  showPowerTools: boolean;
  onTogglePowerTools: () => void;
  inboxPendingCount: number;
  planTier: PlanTier;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  tutorOpen: boolean;
  onToggleTutor: () => void;
  onOpenSources: () => void;
  activeSourceCount: number;
  onOpenTimetable: () => void;
  onOpenSpickzettel: () => void;
  onOpenDailyFlowOverview: () => void;
  onOpenInbox: () => void;
  onOpenAccount: (tab?: 'account' | 'plans') => void;
  onSelectSubject: (id: string) => void;
  onSelectView: (view: MainView) => void;
  onAddSubject: (name: string, unitName: string, accentColor: string) => void;
  onCloseMobile?: () => void;
  studyBlockLabel?: string;
  studyBlockRunning?: boolean;
  onToggleStudyBlock?: () => void;
  /** Desktop slim 54px edge rail with smooth hover/focus pop-out overlay and Pin-to-Dock */
  desktopEdgeRail?: boolean;
  /** Persisted desktop pinned state (docked beside canvas when true, floats on hover when false) */
  pinned?: boolean;
  onTogglePinned?: () => void;
}

const CUSTOM_ACCENTS = ['#3B5B7A', '#3A5F4C', '#8C5638', '#4D6660', '#8B6D38', '#52663D'];
const HOVER_ENTER_DELAY_MS = 100;
const HOVER_LEAVE_DELAY_MS = 180;

export const SubjectSidebar: React.FC<SubjectSidebarProps> = ({
  subjects,
  activeSubjectId,
  activeView,
  activeDailySubTab = 'overview',
  languageMode,
  strictExamLocked,
  inboxPendingCount,
  planTier,
  theme,
  onToggleTheme,
  tutorOpen,
  onToggleTutor,
  onOpenSources,
  activeSourceCount,
  onOpenTimetable,
  onOpenSpickzettel,
  onOpenDailyFlowOverview,
  onOpenInbox,
  onOpenAccount,
  onSelectSubject,
  onSelectView,
  onAddSubject,
  onCloseMobile,
  studyBlockLabel,
  studyBlockRunning,
  onToggleStudyBlock,
  desktopEdgeRail = false,
  pinned = false,
  onTogglePinned,
}) => {
  const isDe = languageMode === 'de_only';
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newAccent, setNewAccent] = useState(CUSTOM_ACCENTS[0]);

  // Tools group starts expanded by default for one-click access
  const [toolsExpanded, setToolsExpanded] = useState(true);

  // Desktop hover / focus-within overlay state (only used when desktopEdgeRail && !pinned)
  const [overlayOpen, setOverlayOpen] = useState(false);
  const enterTimerRef = useRef<number | null>(null);
  const leaveTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const clearTimers = useCallback(() => {
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  // If pinned is toggled on, clear any floating overlay timers
  useEffect(() => {
    if (pinned) {
      clearTimers();
      setOverlayOpen(false);
    }
  }, [pinned, clearTimers]);

  // Escape closes floating overlay (desktop) or mobile drawer
  useEffect(() => {
    if (!overlayOpen && !onCloseMobile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (overlayOpen) {
          clearTimers();
          setOverlayOpen(false);
          if (containerRef.current?.contains(document.activeElement)) {
            (document.activeElement as HTMLElement | null)?.blur?.();
          }
        }
        onCloseMobile?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlayOpen, onCloseMobile, clearTimers]);

  const handlePointerEnter = () => {
    if (!desktopEdgeRail || pinned) return;
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (overlayOpen || enterTimerRef.current !== null) return;
    enterTimerRef.current = window.setTimeout(() => {
      enterTimerRef.current = null;
      setOverlayOpen(true);
    }, HOVER_ENTER_DELAY_MS);
  };

  const handlePointerLeave = () => {
    if (!desktopEdgeRail || pinned) return;
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = window.setTimeout(() => {
      leaveTimerRef.current = null;
      setOverlayOpen(false);
    }, HOVER_LEAVE_DELAY_MS);
  };

  const handleFocusCapture = () => {
    if (!desktopEdgeRail || pinned) return;
    clearTimers();
    setOverlayOpen(true);
  };

  const handleBlurCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!desktopEdgeRail || pinned) return;
    const nextTarget = e.relatedTarget as Node | null;
    if (nextTarget && containerRef.current?.contains(nextTarget)) return;
    clearTimers();
    setOverlayOpen(false);
  };

  const closeAfterSelect = () => {
    onCloseMobile?.();
    if (desktopEdgeRail && !pinned) {
      clearTimers();
      setOverlayOpen(false);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddSubject(newName.trim(), newUnit.trim() || 'Aktuelle Unterrichtseinheit', newAccent);
    setNewName('');
    setNewUnit('');
    setAdding(false);
  };

  const isTimetableActive = activeView === 'daily_flow' && activeDailySubTab === 'timetable';
  const isSpickzettelActive = activeView === 'daily_flow' && activeDailySubTab === 'spickzettel';
  const isDailyFlowOverviewActive =
    activeView === 'daily_flow' && !isTimetableActive && !isSpickzettelActive;

  type NavItem = {
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    disabled?: boolean;
    accentRed?: boolean;
    badge?: string | number;
    onClick: () => void;
  };

  const primaryNavItems: NavItem[] = [
    {
      id: 'home',
      label: isDe ? 'Startseite' : 'Home',
      icon: <Home className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: activeView === 'home',
      disabled: strictExamLocked,
      onClick: () => {
        onSelectView('home');
        closeAfterSelect();
      },
    },
    {
      id: 'workspace',
      label: isDe ? 'Lernbereich' : 'Study Workspace',
      icon: <BookOpen className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: activeView === 'workspace',
      disabled: strictExamLocked,
      onClick: () => {
        onSelectView('workspace');
        closeAfterSelect();
      },
    },
    {
      id: 'tutor',
      label: isDe ? 'Tutor-Chat' : 'Tutor Chat',
      icon: <MessageSquare className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: tutorOpen && !strictExamLocked,
      disabled: strictExamLocked,
      onClick: () => {
        onToggleTutor();
        closeAfterSelect();
      },
    },
    {
      id: 'timetable',
      label: isDe ? 'Stundenplan' : 'Timetable',
      icon: <CalendarDays className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: isTimetableActive,
      disabled: strictExamLocked,
      onClick: () => {
        onOpenTimetable();
        closeAfterSelect();
      },
    },
    {
      id: 'practice',
      label: isDe ? 'Üben' : 'Practice',
      icon: <Layers className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: activeView === 'active_learning',
      disabled: strictExamLocked,
      onClick: () => {
        onSelectView('active_learning');
        closeAfterSelect();
      },
    },
    {
      id: 'probe_lek',
      label: 'Probe-LEK',
      icon: <FileCheck2 className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: activeView === 'probe_lek',
      accentRed: true,
      onClick: () => {
        onSelectView('probe_lek');
        closeAfterSelect();
      },
    },
    {
      id: 'sources',
      label: isDe ? 'Quellen' : 'Sources',
      icon: <FolderOpen className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: false,
      disabled: strictExamLocked,
      badge: activeSourceCount > 0 ? activeSourceCount : undefined,
      onClick: () => {
        onOpenSources();
        closeAfterSelect();
      },
    },
    {
      id: 'inbox',
      label: isDe ? 'Posteingang' : 'School Inbox',
      icon: <Inbox className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: false,
      disabled: strictExamLocked,
      badge: inboxPendingCount > 0 ? inboxPendingCount : undefined,
      onClick: () => {
        onOpenInbox();
        closeAfterSelect();
      },
    },
  ];

  const toolNavItems: NavItem[] = [
    {
      id: 'teacher_dna',
      label: isDe ? 'Lehrer-DNA' : 'Teacher DNA',
      icon: <UserCheck className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: activeView === 'teacher_dna',
      disabled: strictExamLocked,
      onClick: () => {
        onSelectView('teacher_dna');
        closeAfterSelect();
      },
    },
    {
      id: 'lek_predictor',
      label: isDe ? 'LEK-Vorhersage' : 'LEK Predictor',
      icon: <TrendingUp className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: activeView === 'lek_predictor',
      disabled: strictExamLocked,
      onClick: () => {
        onSelectView('lek_predictor');
        closeAfterSelect();
      },
    },
    {
      id: 'daily_flow',
      label: isDe ? 'Tagesplan' : 'Daily Flow',
      icon: <CalendarClock className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: isDailyFlowOverviewActive,
      disabled: strictExamLocked,
      onClick: () => {
        onOpenDailyFlowOverview();
        closeAfterSelect();
      },
    },
    {
      id: 'spickzettel',
      label: 'Spickzettel',
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" strokeWidth={1.6} />,
      active: isSpickzettelActive,
      disabled: strictExamLocked,
      onClick: () => {
        onOpenSpickzettel();
        closeAfterSelect();
      },
    },
  ];

  const renderNavRow = (item: NavItem) => {
    const activeClasses = item.accentRed
      ? 'bg-[#C62828]/[0.07] dark:bg-[#E05252]/[0.12] text-[#C62828] dark:text-[#E05252] font-medium'
      : 'bg-[#F2F0EA] dark:bg-[#2A2824] text-[#1C1B19] dark:text-[#F0EDE6] font-medium';
    const inactiveClasses =
      'text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]';

    return (
      <button
        key={item.id}
        type="button"
        disabled={item.disabled}
        onClick={item.onClick}
        aria-current={item.active ? 'page' : undefined}
        className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-[7px] rounded-[7px] text-[13px] text-left transition-colors disabled:opacity-35 ${
          item.active ? activeClasses : inactiveClasses
        }`}
      >
        {item.active && (
          <span
            aria-hidden="true"
            className={`absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r-[1px] ${
              item.accentRed
                ? 'bg-[#C62828] dark:bg-[#E05252]'
                : 'bg-[#1C1B19] dark:bg-[#F0EDE6]'
            }`}
          />
        )}
        <span className="flex items-center gap-2.5 min-w-0">
          {item.icon}
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge !== undefined && (
          <span
            className={`font-mono text-[10px] leading-none px-1.5 py-0.5 rounded-[4px] tabular-nums shrink-0 ${
              item.id === 'inbox'
                ? 'bg-[#C62828]/12 dark:bg-[#E05252]/20 text-[#C62828] dark:text-[#E05252]'
                : 'bg-[#F7F6F2] dark:bg-[#161513] border border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const renderExpandedContent = (mode: 'overlay' | 'docked' | 'mobile') => (
    <div className={`h-full flex flex-col justify-between ${mode === 'overlay' ? 'sidebar-overlay-body' : ''}`}>
      {/* Top Row: Lernheft Wordmark + Pin/Lock (desktop) or Close (mobile) */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          disabled={strictExamLocked}
          onClick={() => {
            onSelectView('home');
            closeAfterSelect();
          }}
          className="font-serif text-[15px] font-semibold tracking-tight text-[#1C1B19] dark:text-[#F0EDE6] disabled:opacity-50"
        >
          Lernheft
        </button>

        {mode === 'mobile' ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        ) : (
          onTogglePinned && (
            <button
              type="button"
              onClick={onTogglePinned}
              aria-pressed={pinned}
              aria-label={pinned ? 'Unpin sidebar' : 'Pin sidebar open'}
              title={
                pinned
                  ? isDe
                    ? 'Seitenleiste lösen (Hover-Modus)'
                    : 'Unpin sidebar (hover to expand)'
                  : isDe
                    ? 'Seitenleiste anheften'
                    : 'Pin sidebar open'
              }
              className={`w-7 h-7 rounded-[6px] flex items-center justify-center border transition-colors ${
                pinned
                  ? 'border-[#C8C3B8] dark:border-[#4A463E] bg-[#F2F0EA] dark:bg-[#2A2824] text-[#1C1B19] dark:text-[#F0EDE6]'
                  : 'border-transparent text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              {pinned ? (
                <PinOff className="w-3.5 h-3.5" strokeWidth={1.6} />
              ) : (
                <Pin className="w-3.5 h-3.5" strokeWidth={1.6} />
              )}
            </button>
          )
        )}
      </div>

      {/* Scrollable Middle: Primary Nav + Tools + Subject Hubs */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {/* Mobile Focus Timer Chip */}
        {mode === 'mobile' && onToggleStudyBlock && (
          <button
            type="button"
            onClick={onToggleStudyBlock}
            title="1-Hour Study Block: 15 min warm-up · 30 min drill/Probe-LEK · 15 min red-pen review"
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[7px] border text-xs font-mono tabular-nums ${
              studyBlockRunning
                ? 'border-[#C8C3B8] dark:border-[#524D45] bg-[#ECE9E2] dark:bg-[#2B2925] text-[#1C1B19] dark:text-[#F0EDE6]'
                : 'border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#57534C] dark:text-[#A39E93]" />
              <span>{studyBlockLabel || 'Focus · 15:00'}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-sans text-[11px] font-medium">
              {studyBlockRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{studyBlockRunning ? 'Pause' : 'Start'}</span>
            </span>
          </button>
        )}

        {/* Strict Exam Lock Notice */}
        {strictExamLocked && (
          <div className="p-2.5 rounded-[7px] border border-[#C62828]/30 dark:border-[#E05252]/40 bg-[#FDFCF9] dark:bg-[#2A1919] text-[11px] text-[#C62828] dark:text-[#E05252] flex items-start gap-2">
            <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>
              {isDe
                ? 'Prüfungsmodus aktiv: Notizen & andere Fächer bis zur Abgabe gesperrt.'
                : 'Strict Exam Mode active: notes & other subjects locked until hand-in.'}
            </span>
          </div>
        )}

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="space-y-0.5">
          {primaryNavItems.map(renderNavRow)}
        </nav>

        {/* Tools Group (Expanded by default for one-click access) */}
        <div className="pt-2.5 border-t border-[#E6E3DC] dark:border-[#33302A]">
          <button
            type="button"
            onClick={() => setToolsExpanded((v) => !v)}
            aria-expanded={toolsExpanded}
            className="w-full flex items-center justify-between px-2 py-1 rounded-[6px] text-[11px] font-medium tracking-wide uppercase text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            <span>{isDe ? 'Werkzeuge' : 'Tools'}</span>
            <ChevronRight
              className={`w-3.5 h-3.5 transition-transform duration-200 ${toolsExpanded ? 'rotate-90' : ''}`}
              strokeWidth={1.6}
            />
          </button>

          <div className="accordion-grid" data-open={toolsExpanded ? 'true' : 'false'}>
            <div className="accordion-inner">
              <nav aria-label="Study tools" className="mt-1 space-y-0.5">
                {toolNavItems.map(renderNavRow)}
              </nav>
            </div>
          </div>
        </div>

        {/* Compact Subject Hubs List */}
        <div className="pt-2.5 border-t border-[#E6E3DC] dark:border-[#33302A]">
          <div className="flex items-center justify-between px-2 mb-1.5">
            <span className="text-[11px] font-medium tracking-wide uppercase text-[#57534C] dark:text-[#A39E93]">
              {isDe ? 'Fächer' : 'Subjects'}
            </span>
            {!strictExamLocked && (
              <button
                type="button"
                onClick={() => setAdding((v) => !v)}
                aria-label="Add new subject hub"
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
              >
                <Plus className="w-3 h-3" strokeWidth={1.7} />
                <span>{isDe ? 'Neu' : 'Add'}</span>
              </button>
            )}
          </div>

          {adding && (
            <form
              onSubmit={handleCreate}
              className="mb-2.5 p-2.5 rounded-[7px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] space-y-2 animate-ink-reveal"
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Subject (e.g. Chemistry)"
                aria-label="New subject name"
                className="w-full px-2 py-1.5 text-xs rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6]"
              />
              <input
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="Current unit"
                aria-label="New subject unit"
                className="w-full px-2 py-1.5 text-xs rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6]"
              />
              <div className="flex items-center justify-between pt-0.5">
                <div className="flex items-center gap-1.5">
                  {CUSTOM_ACCENTS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewAccent(hex)}
                      aria-label={`Select accent color ${hex}`}
                      className={`w-3.5 h-3.5 rounded-full border ${
                        newAccent === hex
                          ? 'border-[#1C1B19] dark:border-[#F0EDE6] scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAdding(false)}
                    className="px-2 py-1 text-[11px] text-[#57534C] dark:text-[#A39E93]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-[11px] font-medium rounded-[5px] bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513]"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          )}

          <nav aria-label="Subject hubs" className="space-y-0.5">
            {safeArray(subjects).map((hub) => {
              const isActive = hub.id === activeSubjectId;
              const daysUntil = getDaysUntilDate(hub.upcomingLekDate);
              const isSoon = daysUntil >= 0 && daysUntil <= 3;

              return (
                <button
                  key={hub.id}
                  type="button"
                  disabled={strictExamLocked && !isActive}
                  onClick={() => {
                    onSelectSubject(hub.id);
                    if (activeView === 'home') onSelectView('workspace');
                    closeAfterSelect();
                  }}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-[6px] rounded-[7px] text-[12.5px] text-left transition-colors disabled:opacity-35 ${
                    isActive
                      ? 'bg-[#F2F0EA] dark:bg-[#2A2824] text-[#1C1B19] dark:text-[#F0EDE6] font-medium'
                      : 'text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r-[1px]"
                      style={{ backgroundColor: hub.accentColor }}
                    />
                  )}
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: hub.accentColor }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{isDe ? hub.germanName : hub.name}</span>
                  </span>
                  {isSoon && (
                    <span
                      title={`LEK in ${daysUntil} days`}
                      className="font-mono text-[10px] tabular-nums text-[#C62828] dark:text-[#E05252] shrink-0"
                    >
                      {daysUntil}d
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer: Theme Toggle + Profile / Settings Shortcut */}
      <div className="px-2.5 py-2.5 border-t border-[#E6E3DC] dark:border-[#33302A] space-y-1 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[7px] text-xs text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
        >
          <span className="inline-flex items-center gap-2">
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" strokeWidth={1.6} />
            ) : (
              <Moon className="w-3.5 h-3.5" strokeWidth={1.6} />
            )}
            <span>
              {theme === 'dark'
                ? isDe
                  ? 'Helles Papier'
                  : 'Light Paper'
                : isDe
                  ? 'Warmes Dunkel'
                  : 'Warm Dark'}
            </span>
          </span>
          <span className="font-mono text-[10px] uppercase opacity-70">
            {theme === 'dark' ? 'Dark' : 'Light'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenAccount('account');
            closeAfterSelect();
          }}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[7px] text-xs text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
        >
          <span className="inline-flex items-center gap-2">
            <User className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{isDe ? 'Profil & Einstellungen' : 'Profile & Settings'}</span>
          </span>
          <span className="font-mono text-[10px] uppercase text-[#1C1B19] dark:text-[#F0EDE6]">
            {planTier}
          </span>
        </button>
      </div>
    </div>
  );

  // =========================================================================
  // DESKTOP EDGE RAIL (>= 768px):
  //   - Pinned: 248px docked cleanly beside <main>
  //   - Unpinned: 54px fixed-width anchor + smooth 248px floating overlay on
  //               hover (100ms enter / 180ms leave) or keyboard focus-within
  // =========================================================================
  if (desktopEdgeRail) {
    if (pinned) {
      return (
        <aside
          aria-label="Primary sidebar navigation"
          className="no-print w-[248px] shrink-0 h-[calc(100vh-3rem)] sticky top-12 bg-[#FFFFFF] dark:bg-[#1F1E1B] border-r border-[#E6E3DC] dark:border-[#33302A] select-none"
        >
          {renderExpandedContent('docked')}
        </aside>
      );
    }

    const activeHub = safeArray(subjects).find((s) => s.id === activeSubjectId) ?? subjects[0];
    const showTooltips = !overlayOpen;

    return (
      <div
        ref={containerRef}
        onMouseEnter={handlePointerEnter}
        onMouseLeave={handlePointerLeave}
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
        className="no-print relative w-[54px] shrink-0 select-none"
      >
        {/* Subtle far-left edge hover trigger zone */}
        <div
          aria-hidden="true"
          className="fixed top-12 bottom-0 left-0 w-2 z-40"
          onMouseEnter={handlePointerEnter}
        />

        {/* Collapsed 54px Icon Rail (always occupies fixed 54px -> zero layout shift) */}
        <aside
          aria-label="Collapsed navigation rail"
          className="w-[54px] h-[calc(100vh-3rem)] sticky top-12 flex flex-col items-center justify-between py-2.5 bg-[#FFFFFF] dark:bg-[#1F1E1B] border-r border-[#E6E3DC] dark:border-[#33302A]"
        >
          <div className="flex flex-col items-center gap-1 w-full px-1.5">
            {primaryNavItems.map((item) => {
              const activeClass = item.accentRed
                ? 'bg-[#C62828]/[0.08] dark:bg-[#E05252]/[0.14] text-[#C62828] dark:text-[#E05252]'
                : 'bg-[#F2F0EA] dark:bg-[#2A2824] text-[#1C1B19] dark:text-[#F0EDE6]';
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={item.onClick}
                  title={showTooltips ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={item.active ? 'page' : undefined}
                  className={`relative w-9 h-9 rounded-[7px] flex items-center justify-center transition-colors disabled:opacity-35 ${
                    item.active
                      ? activeClass
                      : 'text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  {item.active && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-2 bottom-2 w-[2px] rounded-r-[1px] ${
                        item.accentRed
                          ? 'bg-[#C62828] dark:bg-[#E05252]'
                          : 'bg-[#1C1B19] dark:bg-[#F0EDE6]'
                      }`}
                    />
                  )}
                  {item.icon}
                  {item.id === 'inbox' && inboxPendingCount > 0 && (
                    <span className="absolute top-1 right-1 font-mono text-[9px] leading-none px-1 py-0.5 rounded-[4px] bg-[#C62828] dark:bg-[#E05252] text-white dark:text-[#161513] tabular-nums">
                      {inboxPendingCount}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="w-5 h-px bg-[#E6E3DC] dark:bg-[#33302A] my-1" aria-hidden="true" />

            {toolNavItems.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={item.onClick}
                title={showTooltips ? item.label : undefined}
                aria-label={item.label}
                aria-current={item.active ? 'page' : undefined}
                className={`relative w-9 h-9 rounded-[7px] flex items-center justify-center transition-colors disabled:opacity-35 ${
                  item.active
                    ? 'bg-[#F2F0EA] dark:bg-[#2A2824] text-[#1C1B19] dark:text-[#F0EDE6]'
                    : 'text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                }`}
              >
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[2px] rounded-r-[1px] bg-[#1C1B19] dark:bg-[#F0EDE6]"
                  />
                )}
                {item.icon}
              </button>
            ))}
          </div>

          {/* Bottom of Collapsed Rail: Active Subject Dot + Theme + Profile */}
          <div className="flex flex-col items-center gap-1 w-full px-1.5">
            {activeHub && (
              <button
                type="button"
                onClick={() => setOverlayOpen(true)}
                title={showTooltips ? `Subject: ${activeHub.name}` : undefined}
                aria-label={`Active subject ${activeHub.name}`}
                className="w-9 h-9 rounded-[7px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] flex flex-col items-center justify-center gap-0.5"
              >
                <span className="font-mono text-[10px] font-semibold uppercase text-[#1C1B19] dark:text-[#F0EDE6] leading-none">
                  {(isDe ? activeHub.germanName : activeHub.name).slice(0, 2)}
                </span>
                <span
                  className="w-3 h-[2px] rounded-[1px]"
                  style={{ backgroundColor: activeHub.accentColor }}
                  aria-hidden="true"
                />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              title={showTooltips ? (theme === 'dark' ? 'Switch to Light Paper' : 'Switch to Warm Dark') : undefined}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-[7px] flex items-center justify-center text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.6} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenAccount('account')}
              title={showTooltips ? `Profile & Settings (${planTier.toUpperCase()})` : undefined}
              aria-label="Profile and settings"
              className="w-9 h-9 rounded-[7px] flex items-center justify-center text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              <User className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        </aside>

        {/* Floating 248px Hover / Focus Overlay Menu (Zero Layout Shift) */}
        <div
          aria-label="Expanded navigation menu"
          aria-hidden={!overlayOpen}
          data-open={overlayOpen ? 'true' : 'false'}
          className="sidebar-hover-overlay fixed top-12 bottom-0 left-0 z-50 w-[248px] bg-[#FFFFFF] dark:bg-[#1F1E1B] border-r border-[#E6E3DC] dark:border-[#33302A] shadow-[10px_0_28px_rgba(28,27,25,0.08)] dark:shadow-[12px_0_32px_rgba(0,0,0,0.34)]"
        >
          {renderExpandedContent('overlay')}
        </div>
      </div>
    );
  }

  // =========================================================================
  // TOUCH / MOBILE SLIDE-OVER DRAWER (< 768px)
  // =========================================================================
  return (
    <aside
      aria-label="Mobile navigation drawer"
      className="no-print h-full w-[264px] max-w-[85vw] bg-[#FFFFFF] dark:bg-[#1F1E1B] border-r border-[#E6E3DC] dark:border-[#33302A] select-none shadow-[12px_0_32px_rgba(0,0,0,0.28)] animate-drawer-left"
    >
      {renderExpandedContent('mobile')}
    </aside>
  );
};
