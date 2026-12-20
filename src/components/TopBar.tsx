import React, { useState } from 'react';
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
  // V2.0 additions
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
  planTier,
  distractionFree,
  onToggleDistractionFree,
  tutorOpen,
  onToggleTutor,
  onOpenShortcuts,
  onOpenAccount,
}) => {
  const [a11yOpen, setA11yOpen] = useState(false);

  const adaptiveLabel =
    adaptiveMode === 'explorer'
      ? 'Explorer'
      : adaptiveMode === 'builder'
      ? 'Builder'
      : 'Focus';

  return (
    <header className="no-print sticky top-0 z-30 h-12 border-b border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] px-3 sm:px-4 flex items-center justify-between gap-2">
      {/* Zone 1: Editorial Serif Wordmark & Active Subject Context */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        {!distractionFree && (
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open subject navigation"
            className="md:hidden relative z-20 inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => !strictExamLocked && onSelectView('home')}
            disabled={strictExamLocked}
            className="flex items-center gap-2 text-left shrink-0 group disabled:opacity-60"
          >
            <span className="font-serif font-semibold text-[15px] tracking-tight text-[#1C1B19] dark:text-[#F0EDE6] whitespace-nowrap">
              Lernheft
            </span>
          </button>
          {activeView !== 'home' && (
            <>
              <span className="text-[#E6E3DC] dark:text-[#33302A] shrink-0" aria-hidden="true">
                /
              </span>
              <span className="text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] whitespace-nowrap shrink-0">
                {languageMode === 'de_only' ? subject.germanName : subject.name}
              </span>
            </>
          )}
          <span className="hidden xl:inline text-[#E6E3DC] dark:text-[#33302A] shrink-0" aria-hidden="true">
            ·
          </span>
          <RevealLabel
            text={
              activeView === 'home'
                ? `${userProfile.school} · Grade ${userProfile.classGrade} (${adaptiveLabel})`
                : subject.unitName
            }
            className="hidden xl:inline-block text-xs text-[#57534C] dark:text-[#A39E93] max-w-[240px] min-w-0"
          />
        </div>
      </div>

      {/* Zone 2 & 3: Ultra-Minimal Hairline Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Cleanly labeled Focus Timer */}
        <button
          type="button"
          onClick={onToggleStudyBlock}
          title="1-Hour Study Block: 15 min warm-up · 30 min drill/Probe-LEK · 15 min red-pen review"
          className={`hidden md:inline-flex items-center gap-1.5 px-2.5 h-7 rounded-[6px] border text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
            studyBlockRunning
              ? 'border-[#1C1B19] bg-[#1C1B19] text-[#F7F6F2] dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
              : 'border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40'
          }`}
        >
          <Clock className="w-3 h-3" />
          <span>{studyBlockLabel}</span>
        </button>

        {/* Bilingual Fachbegriffe Toggle (G) */}
        <div
          role="group"
          aria-label="Language mode"
          className="inline-flex items-center p-0.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] shrink-0"
        >
          <button
            type="button"
            onClick={() => onToggleLanguage('en_de')}
            aria-pressed={languageMode === 'en_de'}
            className={`px-2 py-0.5 text-[11px] font-mono rounded-[4px] whitespace-nowrap ${
              languageMode === 'en_de'
                ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513] font-medium'
                : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
            }`}
          >
            EN+DE
          </button>
          <button
            type="button"
            onClick={() => onToggleLanguage('de_only')}
            aria-pressed={languageMode === 'de_only'}
            className={`px-2 py-0.5 text-[11px] font-mono rounded-[4px] whitespace-nowrap ${
              languageMode === 'de_only'
                ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513] font-medium'
                : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
            }`}
          >
            DE
          </button>
        </div>

        {/* Grounded AI Tutor Button (F38) */}
        <button
          type="button"
          onClick={onToggleTutor}
          disabled={strictExamLocked}
          aria-pressed={tutorOpen}
          title="Grounded AI Tutor Chat (Shortcut: T)"
          className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-[6px] border text-xs font-medium shrink-0 disabled:opacity-40 ${
            tutorOpen
              ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513]'
              : 'border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Tutor</span>
        </button>

        {/* Adaptive Display, Energy & Accessibility Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setA11yOpen((v) => !v)}
            aria-expanded={a11yOpen}
            aria-label="Adaptive display, energy and accessibility settings"
            title="Display, Energy, Grade Complexity & Accessibility"
            className={`inline-flex items-center justify-center w-7 h-7 rounded-[6px] border text-xs shrink-0 ${
              accessibility.readingRulerActive ||
              accessibility.dyslexiaSpacing ||
              complexityOverride !== 'my_grade' ||
              energyLevel !== 'normal'
                ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513]'
                : 'border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          {a11yOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 space-y-4 z-50 animate-red-pen-note">
              {/* Manual Complexity Override (F85) */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#57534C] dark:text-[#A39E93] mb-1.5">
                  <span>Depth</span>
                  <span className="font-mono tabular-nums text-[#1C1B19] dark:text-[#F0EDE6]">
                    Grade {userProfile.classGrade} · {adaptiveLabel}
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
                      className={`py-1 px-1.5 rounded-[4px] text-[11px] font-medium ${
                        complexityOverride === val
                          ? 'bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513]'
                          : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-Tap Energy Check-In (F76) */}
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#57534C] dark:text-[#A39E93] mb-1.5">
                  <Battery className="w-3.5 h-3.5" />
                  <span>Energy Check-In</span>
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
                      className={`py-1 px-1.5 rounded-[4px] text-[11px] font-medium ${
                        energyLevel === val
                          ? 'bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513]'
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

              {/* Reading Ruler & Accessibility Presets (F86, F88) */}
              <div className="space-y-1.5 pt-2 border-t border-[#E6E3DC] dark:border-[#33302A]">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#57534C] dark:text-[#A39E93] mb-1">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reading & Accessibility</span>
                </div>
                {(
                  [
                    ['readingRulerActive', 'Reading Ruler Spotlight'],
                    ['dyslexiaSpacing', 'Dyslexia-Friendly Spacing'],
                    ['highContrastInk', 'High-Contrast Ink'],
                    ['reducedMotion', 'Reduced Motion'],
                    ['largeButtons', 'Larger Tap Targets'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between text-xs text-[#1C1B19] dark:text-[#F0EDE6] py-1 cursor-pointer"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(accessibility[key])}
                      onChange={(e) => onUpdateAccessibility({ [key]: e.target.checked })}
                      className="rounded border-[#E6E3DC] dark:border-[#33302A] accent-[#1C1B19] dark:accent-[#F0EDE6]"
                    />
                  </label>
                ))}
              </div>

              {/* Quiet Focus & Profile quick links inside popover */}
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
                  <span>{userProfile.country} · {planTier.toUpperCase()}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Light Paper / Editorial Warm Dark Toggle (F83) */}
        <button
          type="button"
          data-testid="theme-toggle"
          onClick={onToggleTheme}
          aria-pressed={theme === 'dark'}
          aria-label={theme === 'dark' ? 'Switch to light paper mode' : 'Switch to warm dark mode'}
          title={theme === 'dark' ? 'Light Paper Mode (#F7F6F2)' : 'Warm Graphite Dark Mode (#161513)'}
          className="inline-flex items-center justify-center w-7 h-7 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        {/* Compact desktop-only ? Shortcuts Modal Trigger */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          aria-label="Keyboard shortcuts and help"
          title="Keyboard Shortcuts (?)"
          className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-transparent text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>

        {/* Sources Drawer Toggle */}
        {!distractionFree && (
          <button
            type="button"
            onClick={onOpenMobileSources}
            aria-label="Open grounded sources drawer"
            disabled={strictExamLocked}
            title="Grounded Sources"
            className={`${
              activeView === 'probe_lek' || activeView === 'home'
                ? 'inline-flex'
                : 'xl:hidden inline-flex'
            } items-center justify-center w-7 h-7 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] disabled:opacity-40 shrink-0`}
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Primary Action: Probe-LEK (World B) */}
        <button
          type="button"
          onClick={() =>
            onSelectView(activeView === 'probe_lek' && !strictExamLocked ? 'workspace' : 'probe_lek')
          }
          className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-[6px] text-[11px] font-semibold whitespace-nowrap shrink-0 ${
            activeView === 'probe_lek'
              ? 'bg-[#1C1B19] text-[#F7F6F2] hover:bg-[#33312E] dark:bg-[#F0EDE6] dark:text-[#161513] dark:hover:bg-[#E2DDD4]'
              : 'bg-[#C62828] text-white hover:bg-[#A61E1E] dark:bg-[#E05252] dark:text-[#161513] dark:hover:bg-[#CE4444]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{activeView === 'probe_lek' ? 'Study Desk' : 'Probe-LEK'}</span>
        </button>
      </div>
    </header>
  );
};
