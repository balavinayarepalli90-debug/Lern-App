import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  FileText,
  Menu,
  BookOpen,
  Sun,
  Moon,
  HelpCircle,
  MessageSquare,
  Maximize2,
  Minimize2,
  Eye,
  User,
  Battery,
  SlidersHorizontal,
  MoreHorizontal,
  ShieldCheck,
} from 'lucide-react';
import type {
  AccessibilityPrefs,
  AdaptiveMode,
  ComplexityOverride,
  EnergyLevel,
  LanguageMode,
  MainView,
  PlanTier,
  SubjectHub,
  UserProfile,
} from '../types/study';
import { RevealLabel } from './common/RevealLabel';

interface TopBarProps {
  subject: SubjectHub;
  activeView: MainView;
  languageMode: LanguageMode;
  onToggleLanguage: (mode: LanguageMode) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectView: (view: MainView) => void;
  studyBlockLabel: string;
  studyBlockRunning: boolean;
  onToggleStudyBlock: () => void;
  onOpenMobileNav: () => void;
  onOpenMobileSources: () => void;
  strictExamLocked: boolean;
  userProfile: UserProfile;
  adaptiveMode: AdaptiveMode;
  complexityOverride: ComplexityOverride;
  onChangeComplexity: (val: ComplexityOverride) => void;
  energyLevel: EnergyLevel;
  onChangeEnergy: (val: EnergyLevel) => void;
  accessibility: AccessibilityPrefs;
  onUpdateAccessibility: (patch: Partial<AccessibilityPrefs>) => void;
  planTier: PlanTier;
  distractionFree: boolean;
  onToggleDistractionFree: () => void;
  tutorOpen: boolean;
  onToggleTutor: () => void;
  onOpenShortcuts: () => void;
  onOpenAccount: (tab?: 'account' | 'plans') => void;
  onOpenConsent?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  subject,
  activeView,
  languageMode,
  onToggleLanguage,
  theme,
  onToggleTheme,
  onSelectView,
  studyBlockLabel,
  studyBlockRunning,
  onToggleStudyBlock,
  onOpenMobileNav,
  onOpenMobileSources,
  strictExamLocked,
  userProfile,
  adaptiveMode,
  complexityOverride,
  onChangeComplexity,
  energyLevel,
  onChangeEnergy,
  accessibility,
  onUpdateAccessibility,
  distractionFree,
  onToggleDistractionFree,
  tutorOpen,
  onToggleTutor,
  onOpenShortcuts,
  onOpenAccount,
  onOpenConsent,
}) => {
  const [a11yOpen, setA11yOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const overflowRef = useRef<HTMLDivElement | null>(null);

  const isDe = languageMode === 'de_only';
  const adaptiveLabel =
    adaptiveMode === 'explorer'
      ? 'Explorer'
      : adaptiveMode === 'builder'
      ? 'Builder'
      : 'Focus';

  useEffect(() => {
    if (!a11yOpen && !overflowOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setA11yOpen(false);
        setOverflowOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (a11yOpen && popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setA11yOpen(false);
      }
      if (overflowOpen && overflowRef.current && !overflowRef.current.contains(e.target as Node)) {
        setOverflowOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [a11yOpen, overflowOpen]);

  return (
    <header className="no-print sticky top-0 z-30 min-h-[52px] lg:h-12 border-b border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] px-2.5 sm:px-4 flex items-center justify-between gap-2 max-w-full overflow-x-clip">
      {/* Zone 1: Editorial Serif Wordmark & Active Subject Context */}
      <div className="flex items-center gap-2 min-w-0 shrink">
        {!distractionFree && (
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label={isDe ? 'Fächernavigation öffnen' : 'Open subject navigation'}
            className="md:hidden relative z-20 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => !strictExamLocked && onSelectView('home')}
            disabled={strictExamLocked}
            className="inline-flex items-center gap-2 min-h-[44px] lg:min-h-[32px] px-1 text-left shrink-0 group disabled:opacity-60"
          >
            <span className="font-serif font-semibold text-[16px] tracking-tight text-[#1C1B19] dark:text-[#F0EDE6] whitespace-nowrap">
              Lernheft
            </span>
          </button>
          {activeView !== 'home' && (
            <>
              <span className="hidden sm:inline text-[#E6E3DC] dark:text-[#33302A] shrink-0" aria-hidden="true">
                /
              </span>
              <span className="hidden sm:inline text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] truncate max-w-[140px] lg:max-w-[200px]">
                {isDe ? subject.germanName : subject.name}
              </span>
            </>
          )}
          <span className="hidden xl:inline text-[#E6E3DC] dark:text-[#33302A] shrink-0" aria-hidden="true">
            ·
          </span>
          <RevealLabel
            text={activeView === 'home' ? adaptiveLabel : subject.unitName}
            className="hidden xl:inline-block text-xs text-[#57534C] dark:text-[#A39E93] max-w-[240px] min-w-0"
          />
        </div>
      </div>

      {/* Zone 2 & 3: Responsive Controls — clean overflow on < 1024px, full bar on >= 1024px */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Focus Timer — hidden on phone (< 768px), cleanly aligned on tablet/desktop */}
        <button
          type="button"
          onClick={onToggleStudyBlock}
          title={
            isDe
              ? '1-Stunden-Lernblock: 15 Min Warm-up · 30 Min Übung · 15 Min Korrektur'
              : '1-Hour Study Block: 15 min warm-up · 30 min drill/Probe-LEK · 15 min red-pen review'
          }
          className={`hidden md:inline-flex items-center justify-center gap-1.5 px-2.5 min-h-[44px] lg:min-h-0 lg:h-8 rounded-[6px] border text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
            studyBlockRunning
              ? 'border-[#1C1B19] bg-[#1C1B19] text-[#F7F6F2] dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
              : 'border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40'
          }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span className="leading-none">{studyBlockLabel}</span>
        </button>

        {/* Bilingual Fachbegriffe Toggle (Desktop >= 1024px) */}
        <div
          role="group"
          aria-label="Language mode"
          className="hidden lg:inline-flex items-center p-0.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] shrink-0"
        >
          <button
            type="button"
            onClick={() => onToggleLanguage('en_de')}
            aria-pressed={languageMode === 'en_de'}
            title="English + German terminology (Fachbegriffe)"
            className={`px-2 py-1 text-[11px] font-mono rounded-[4px] whitespace-nowrap ${
              languageMode === 'en_de'
                ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#33302A] dark:text-[#F0EDE6] font-medium'
                : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
            }`}
          >
            EN+DE
          </button>
          <button
            type="button"
            onClick={() => onToggleLanguage('de_only')}
            aria-pressed={languageMode === 'de_only'}
            title="Deutsch (Original-Lernheft)"
            className={`px-2 py-1 text-[11px] font-mono rounded-[4px] whitespace-nowrap ${
              languageMode === 'de_only'
                ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#33302A] dark:text-[#F0EDE6] font-medium'
                : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
            }`}
          >
            DE
          </button>
        </div>

        {/* Grounded AI Tutor Button */}
        <button
          type="button"
          onClick={onToggleTutor}
          disabled={strictExamLocked}
          aria-pressed={tutorOpen}
          aria-label={isDe ? 'KI-Tutor öffnen' : 'Open Grounded AI Tutor'}
          title="Grounded AI Tutor Chat (T)"
          className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 lg:h-8 px-2.5 rounded-[6px] border text-xs font-medium shrink-0 disabled:opacity-40 ${
            tutorOpen
              ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513]'
              : 'border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
          }`}
        >
          <MessageSquare className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          <span className="hidden sm:inline">Tutor</span>
        </button>

        {/* Adaptive Display, Energy & Accessibility Popover (Desktop >= 1024px) */}
        <div className="relative hidden lg:block" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setA11yOpen((v) => !v)}
            aria-expanded={a11yOpen}
            aria-haspopup="dialog"
            aria-label="Adaptive display, energy and accessibility settings"
            title="Display, Energy, Complexity & Accessibility"
            className={`inline-flex items-center justify-center w-8 h-8 rounded-[6px] border text-xs shrink-0 ${
              accessibility.readingRulerActive ||
              accessibility.dyslexiaSpacing ||
              complexityOverride !== 'my_grade' ||
              energyLevel !== 'normal'
                ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#1C1B19] dark:bg-[#33302A] text-[#F7F6F2] dark:text-[#F0EDE6]'
                : 'border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          {a11yOpen && (
            <div
              role="dialog"
              aria-label="Display, Energy and Accessibility Settings"
              className="absolute right-0 mt-2 w-72 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 space-y-4 z-50 animate-red-pen-note"
            >
              {/* Manual Complexity Override */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#57534C] dark:text-[#A39E93] mb-1.5">
                  <span>{isDe ? 'Tiefe' : 'Depth'}</span>
                  <span className="font-mono tabular-nums text-[#1C1B19] dark:text-[#F0EDE6]">
                    {adaptiveLabel}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513]">
                  {(
                    [
                      ['simpler', 'Simpler'],
                      ['my_grade', 'My Grade'],
                      ['deeper', 'Go Deeper'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onChangeComplexity(val)}
                      className={`py-1.5 px-1.5 rounded-[4px] text-[11px] font-medium ${
                        complexityOverride === val
                          ? 'bg-[#1C1B19] dark:bg-[#33302A] text-[#F7F6F2] dark:text-[#F0EDE6]'
                          : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-Tap Energy Check-In (softened neutral active pill) */}
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#57534C] dark:text-[#A39E93] mb-1.5">
                  <Battery className="w-3.5 h-3.5" />
                  <span>{isDe ? 'Energie-Check' : 'Energy Check-In'}</span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513]">
                  {(
                    [
                      ['fresh', 'Fresh'],
                      ['normal', 'Normal'],
                      ['fried', 'Fried'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onChangeEnergy(val)}
                      className={`py-1.5 px-1.5 rounded-[4px] text-[11px] font-medium ${
                        energyLevel === val
                          ? 'bg-[#E6E3DC] dark:bg-[#33302A] text-[#1C1B19] dark:text-[#F0EDE6] border border-[#D4CFC5] dark:border-[#4A463E]'
                          : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {energyLevel === 'fried' && (
                  <p className="mt-1.5 text-[11px] text-[#3A5F4C] dark:text-[#86C79C]">
                    Fried mode active: light audio recaps & quick visual wins prioritized.
                  </p>
                )}
              </div>

              {/* Reading Ruler & Accessibility Presets (5 descriptive aria-labeled checkboxes) */}
              <div className="space-y-1.5 pt-2 border-t border-[#E6E3DC] dark:border-[#33302A]">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#57534C] dark:text-[#A39E93] mb-1">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reading & Accessibility</span>
                </div>
                {(
                  [
                    ['readingRulerActive', 'Reading Ruler Spotlight', 'Toggle Reading Ruler Spotlight'],
                    ['dyslexiaSpacing', 'Dyslexia-Friendly Spacing', 'Toggle Dyslexia-Friendly Spacing'],
                    ['highContrastInk', 'High-Contrast Ink', 'Toggle High-Contrast Ink'],
                    ['reducedMotion', 'Reduced Motion', 'Toggle Reduced Motion'],
                    ['largeButtons', 'Larger Tap Targets', 'Toggle Larger Tap Targets'],
                  ] as const
                ).map(([key, label, ariaLabel]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between text-xs text-[#1C1B19] dark:text-[#F0EDE6] py-1 cursor-pointer"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      aria-label={ariaLabel}
                      checked={Boolean(accessibility[key])}
                      onChange={(e) => onUpdateAccessibility({ [key]: e.target.checked })}
                      className="rounded border-[#E6E3DC] dark:border-[#33302A] accent-[#1C1B19] dark:accent-[#F0EDE6]"
                    />
                  </label>
                ))}
              </div>

              {/* Quiet Focus & Profile quick links */}
              <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setA11yOpen(false);
                    onToggleDistractionFree();
                  }}
                  className="inline-flex items-center gap-1.5 text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
                >
                  {distractionFree ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>Focus Canvas (F)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setA11yOpen(false);
                    onOpenAccount('account');
                  }}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
                >
                  <User className="w-3 h-3" />
                  <span>{userProfile.country} · Guest</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Light Paper / Editorial Warm Dark Toggle (Desktop >= 1024px) */}
        <button
          type="button"
          data-testid="theme-toggle"
          onClick={onToggleTheme}
          aria-pressed={theme === 'dark'}
          aria-label={theme === 'dark' ? 'Switch to light paper mode' : 'Switch to warm dark mode'}
          title={theme === 'dark' ? 'Light Paper Mode (#F7F6F2)' : 'Warm Dark Mode (#161513)'}
          className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        {/* Compact desktop-only ? Shortcuts Modal Trigger */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          aria-label="Keyboard shortcuts and help"
          title="Keyboard Shortcuts (?)"
          className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>

        {/* Sources Drawer Toggle (Desktop >= 1024px) */}
        {!distractionFree && (
          <button
            type="button"
            onClick={onOpenMobileSources}
            aria-label="Open grounded sources drawer"
            disabled={strictExamLocked}
            title="Grounded Sources"
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] disabled:opacity-40 shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Overflow Menu for < 1024px (Phone & Tablet) */}
        <div className="relative lg:hidden" ref={overflowRef}>
          <button
            type="button"
            onClick={() => setOverflowOpen((v) => !v)}
            aria-expanded={overflowOpen}
            aria-haspopup="dialog"
            aria-label={isDe ? 'Weitere Optionen' : 'More controls'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {overflowOpen && (
            <div
              role="dialog"
              aria-label={isDe ? 'Weitere Einstellungen' : 'More display and workspace controls'}
              className="fixed right-3 top-14 w-72 max-w-[calc(100vw-24px)] rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-3.5 space-y-3 z-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#57534C] dark:text-[#A39E93]">
                  {isDe ? 'Sprache' : 'Language'}
                </span>
                <div className="inline-flex items-center p-0.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513]">
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('en_de')}
                    aria-pressed={languageMode === 'en_de'}
                    className={`min-h-[36px] px-2.5 text-xs font-mono rounded-[4px] ${
                      languageMode === 'en_de'
                        ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#33302A] dark:text-[#F0EDE6]'
                        : 'text-[#57534C] dark:text-[#A39E93]'
                    }`}
                  >
                    EN+DE
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('de_only')}
                    aria-pressed={languageMode === 'de_only'}
                    className={`min-h-[36px] px-2.5 text-xs font-mono rounded-[4px] ${
                      languageMode === 'de_only'
                        ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#33302A] dark:text-[#F0EDE6]'
                        : 'text-[#57534C] dark:text-[#A39E93]'
                    }`}
                  >
                    DE
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                >
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{theme === 'dark' ? 'Light Paper' : 'Warm Dark'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOverflowOpen(false);
                    onOpenMobileSources();
                  }}
                  disabled={strictExamLocked}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs text-[#1C1B19] dark:text-[#F0EDE6] disabled:opacity-40"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{isDe ? 'Quellen' : 'Sources'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onToggleStudyBlock();
                }}
                className="md:hidden w-full inline-flex items-center justify-between min-h-[44px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-mono tabular-nums text-[#1C1B19] dark:text-[#F0EDE6]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{studyBlockLabel}</span>
                </span>
                <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  {studyBlockRunning ? 'Pause' : 'Start'}
                </span>
              </button>

              <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setOverflowOpen(false);
                    onOpenAccount('account');
                  }}
                  className="w-full inline-flex items-center gap-2 min-h-[44px] px-2.5 rounded-[6px] text-xs text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{isDe ? 'Profil & Gast-Modus' : 'Profile & Guest Mode'}</span>
                </button>
                {onOpenConsent && (
                  <button
                    type="button"
                    onClick={() => {
                      setOverflowOpen(false);
                      onOpenConsent();
                    }}
                    className="w-full inline-flex items-center gap-2 min-h-[44px] px-2.5 rounded-[6px] text-xs text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{isDe ? 'DSGVO & Einwilligung' : 'Privacy & Art. 8 Consent'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Primary Action: Probe-LEK (World B) — never clipped */}
        <button
          type="button"
          onClick={() =>
            onSelectView(activeView === 'probe_lek' && !strictExamLocked ? 'workspace' : 'probe_lek')
          }
          className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-0 lg:h-8 px-3 rounded-[6px] text-xs font-semibold whitespace-nowrap shrink-0 ${
            activeView === 'probe_lek'
              ? 'bg-[#1C1B19] text-[#F7F6F2] hover:bg-[#33312E] dark:bg-[#F0EDE6] dark:text-[#161513] dark:hover:bg-[#E2DDD4]'
              : 'bg-[#C62828] text-white hover:bg-[#A61E1E] dark:bg-[#E05252] dark:text-[#161513] dark:hover:bg-[#CE4444]'
          }`}
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>{activeView === 'probe_lek' ? 'Study Desk' : 'Probe-LEK'}</span>
        </button>
      </div>
    </header>
  );
};
