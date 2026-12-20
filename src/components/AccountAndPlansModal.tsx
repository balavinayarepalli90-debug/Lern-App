import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Globe,
  ShieldCheck,
  Target,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  CountryCode,
  LanguageMode,
  PlanTier,
  SubjectHub,
  UserProfile,
} from '../types/study';
import {
  computeReportCardTarget,
  deriveAdaptiveMode,
} from '../utils/gradingEngine';

interface AccountAndPlansModalProps {
  userProfile: UserProfile;
  planTier: PlanTier;
  subjects: SubjectHub[];
  languageMode: LanguageMode;
  initialTab?: 'account' | 'plans';
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSelectPlan: (tier: PlanTier) => void;
  onOpenLegal?: (page: 'impressum' | 'datenschutz') => void;
  onOpenConsent?: () => void;
  onClose: () => void;
}

const COUNTRY_OPTIONS: { code: CountryCode; name: string; scale: string }[] = [
  { code: 'DE', name: 'Germany (DE)', scale: '1 (best) → 6 · Oberstufe 15 → 0 P.' },
  { code: 'US', name: 'United States (US)', scale: 'A → F / 4.0 GPA' },
  { code: 'UK', name: 'United Kingdom (UK)', scale: 'GCSE 9 → 1 · A-Level A* → E' },
  { code: 'FR', name: 'France (FR)', scale: '20 → 0 · Pass 10/20' },
  { code: 'CH', name: 'Switzerland (CH)', scale: '6 (best) → 1 (reversed vs DE)' },
  { code: 'IN', name: 'India (IN)', scale: 'CBSE A1 → E / 10.0 CGPA' },
];

export const AccountAndPlansModal: React.FC<AccountAndPlansModalProps> = ({
  userProfile,
  subjects,
  languageMode,
  onUpdateProfile,
  onOpenLegal,
  onOpenConsent,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';
  const [tab, setTab] = useState<'account' | 'plans'>('account');
  const [plannerCurrent, setPlannerCurrent] = useState(
    userProfile.country === 'DE' ? 2.2 : userProfile.country === 'US' ? 3.2 : 14
  );
  const [plannerTarget, setPlannerTarget] = useState(
    userProfile.country === 'DE' ? 1.8 : userProfile.country === 'US' ? 3.6 : 16
  );
  const [completedCount, setCompletedCount] = useState(2);
  const [remainingCount, setRemainingCount] = useState(2);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const derivedMode = deriveAdaptiveMode(userProfile.classGrade);

  const targetResult = useMemo(
    () =>
      computeReportCardTarget({
        currentAverage: plannerCurrent,
        completedAssessments: completedCount,
        remainingAssessments: remainingCount,
        targetAverage: plannerTarget,
        country: userProfile.country,
        useOberstufePoints: userProfile.useOberstufePoints,
      }),
    [plannerCurrent, completedCount, remainingCount, plannerTarget, userProfile.country, userProfile.useOberstufePoints]
  );

  const handleCountryChange = (code: CountryCode) => {
    onUpdateProfile({ country: code });
    if (code === 'DE') {
      setPlannerCurrent(2.2);
      setPlannerTarget(1.8);
    } else if (code === 'US') {
      setPlannerCurrent(3.3);
      setPlannerTarget(3.7);
    } else if (code === 'UK') {
      setPlannerCurrent(7);
      setPlannerTarget(8);
    } else if (code === 'FR') {
      setPlannerCurrent(14);
      setPlannerTarget(16);
    } else if (code === 'CH') {
      setPlannerCurrent(4.8);
      setPlannerTarget(5.3);
    } else {
      setPlannerCurrent(8.4);
      setPlannerTarget(9.2);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/70 p-3 sm:p-6 animate-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label="Guest Profile, Country Grading and Privacy"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-[8px] border border-[#1C1B19]/20 dark:border-[#F0EDE6]/20 bg-[#F7F6F2] dark:bg-[#161513] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('account')}
              className={`inline-flex items-center gap-1.5 rounded-md min-h-[36px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'account'
                  ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#33302A] dark:text-[#F0EDE6]'
                  : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              {isDe ? 'Gast-Profil & Notensystem' : 'Guest Profile & Grading'}
            </button>
            <button
              type="button"
              onClick={() => setTab('plans')}
              className={`inline-flex items-center gap-1.5 rounded-md min-h-[36px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'plans'
                  ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#33302A] dark:text-[#F0EDE6]'
                  : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {isDe ? 'Datenschutz & Edition' : 'Privacy & Edition'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'account' ? (
            <>
              {/* Profile Grid (F90) */}
              <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    {isDe ? 'Schülerprofil & Adaptive Stufe' : 'Student Profile & Adaptive Mode'}
                  </h3>
                  <span className="text-xs font-mono px-2.5 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6]">
                    Auto Mode: <strong className="capitalize">{derivedMode}</strong> (Grade {userProfile.classGrade})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93] font-medium">Name</span>
                    <input
                      type="text"
                      value={userProfile.name}
                      onChange={(e) => onUpdateProfile({ name: e.target.value })}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93] font-medium">Age</span>
                    <input
                      type="number"
                      min={6}
                      max={20}
                      value={userProfile.age}
                      onChange={(e) => onUpdateProfile({ age: Math.max(6, Math.min(20, Number(e.target.value) || 13)) })}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93] font-medium">Class / Grade (1–13)</span>
                    <input
                      type="number"
                      min={1}
                      max={13}
                      value={userProfile.classGrade}
                      onChange={(e) => {
                        const grade = Math.max(1, Math.min(13, Number(e.target.value) || 8));
                        onUpdateProfile({
                          classGrade: grade,
                          useOberstufePoints: grade >= 11 ? true : userProfile.useOberstufePoints,
                        });
                      }}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93] font-medium">School</span>
                    <input
                      type="text"
                      value={userProfile.school}
                      onChange={(e) => onUpdateProfile({ school: e.target.value })}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                </div>

                {/* F91: 6-Country Grading Engine Switcher */}
                <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    <Globe className="w-3.5 h-3.5" />
                    Country-Aware Grading Engine (DE · US · UK · FR · CH · IN)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {COUNTRY_OPTIONS.map((c) => {
                      const active = userProfile.country === c.code;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => handleCountryChange(c.code)}
                          className={`text-left rounded-lg border p-2.5 transition-colors ${
                            active
                              ? 'border-[#1C1B19] bg-[#1C1B19] text-[#F7F6F2] dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
                              : 'border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2]/70 dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6]'
                          }`}
                        >
                          <div className="text-xs font-semibold">{c.name}</div>
                          <div className={`text-[11px] mt-0.5 ${active ? 'opacity-85' : 'text-[#57534C] dark:text-[#A39E93]'}`}>
                            {c.scale}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {userProfile.country === 'DE' && (
                    <label className="inline-flex items-center gap-2 text-xs text-[#1C1B19] dark:text-[#F0EDE6] pt-1">
                      <input
                        type="checkbox"
                        checked={Boolean(userProfile.useOberstufePoints)}
                        onChange={(e) => onUpdateProfile({ useOberstufePoints: e.target.checked })}
                      />
                      Use German Oberstufe 0–15 Punkte scale (recommended for Grades 11–13)
                    </label>
                  )}

                  {userProfile.country === 'UK' && (
                    <label className="inline-flex items-center gap-2 text-xs text-[#1C1B19] dark:text-[#F0EDE6] pt-1">
                      <input
                        type="checkbox"
                        checked={Boolean(userProfile.useUkALevel)}
                        onChange={(e) => onUpdateProfile({ useUkALevel: e.target.checked })}
                      />
                      Use UK A-Level (A*–E) instead of GCSE (9–1)
                    </label>
                  )}
                </div>
              </div>

              {/* F92: Deterministic Report-Card Target Planner */}
              <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  <Target className="w-4 h-4" />
                  Report-Card Target Planner ({userProfile.country})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93]">Current Avg</span>
                    <input
                      type="number"
                      step="0.1"
                      value={plannerCurrent}
                      onChange={(e) => setPlannerCurrent(Number(e.target.value))}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93]">Target Grade</span>
                    <input
                      type="number"
                      step="0.1"
                      value={plannerTarget}
                      onChange={(e) => setPlannerTarget(Number(e.target.value))}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93]">Done Tests</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={completedCount}
                      onChange={(e) => setCompletedCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#57534C] dark:text-[#A39E93]">Remaining</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={remainingCount}
                      onChange={(e) => setRemainingCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]"
                    />
                  </label>
                </div>
                <p
                  className={`text-xs font-medium rounded-lg border px-3 py-2 ${
                    targetResult.achievable
                      ? 'border-[#3A5F4C]/40 bg-[#3A5F4C]/10 text-[#3A5F4C] dark:text-[#86C79C]'
                      : 'border-[#C62828]/40 bg-[#C62828]/10 text-[#C62828] dark:text-[#E05252]'
                  }`}
                >
                  {targetResult.summary}
                </p>
              </div>

              {/* F95: Optional Parent Quiet Snapshot */}
              <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    <Users className="w-4 h-4" />
                    Parent Quiet Snapshot (Optional)
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-[#1C1B19] dark:text-[#F0EDE6]">
                    <input
                      type="checkbox"
                      checked={userProfile.parentQuietSnapshotEnabled}
                      onChange={(e) => onUpdateProfile({ parentQuietSnapshotEnabled: e.target.checked })}
                    />
                    Opt-in weekly summary
                  </label>
                </div>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                  Sends only a calm 1-paragraph weekly summary. Zero chat logs, zero micromanagement.
                </p>
                {userProfile.parentQuietSnapshotEnabled && (
                  <div className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] p-3 text-xs text-[#1C1B19] dark:text-[#F0EDE6] leading-relaxed">
                    <strong>Weekly Preview:</strong> {userProfile.name} completed steady study sessions across{' '}
                    {subjects.length} subjects this week, reviewing grounded worksheets and closing silly-mistake gaps
                    before the upcoming test. No overdue homework blocks flagged.
                  </div>
                )}
              </div>

              {/* Secure Server-Side AI Status (No browser key input) */}
              <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] px-4 py-3 flex items-center gap-2.5 text-xs text-[#57534C] dark:text-[#A39E93]">
                <ShieldCheck className="w-4 h-4 text-[#3A5F4C] dark:text-[#86C79C] shrink-0" />
                <span>
                  <strong className="text-[#1C1B19] dark:text-[#F0EDE6]">Secure AI Architecture:</strong> Gemini API runs
                  server-side via AI Studio Secrets with automatic grounded local fallback when offline. All point math
                  and country grade curves run deterministically in TypeScript.
                </span>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                      {isDe ? 'Lernheft — Lokale Gast-Edition' : 'Lernheft — Local Guest Edition'}
                    </h3>
                    <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                      {isDe
                        ? 'Kostenlos, ohne Benutzerkonto, ohne Bezahlschranken und ohne Werbe-Tracking.'
                        : 'Free, local-first, zero account required, zero paid upsells or tracking.'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] font-mono text-[11px] text-[#3A5F4C] dark:text-[#86C79C]">
                    LOCAL · €0
                  </span>
                </div>
                <ul className="space-y-1.5 pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] text-xs text-[#1C1B19] dark:text-[#F0EDE6]">
                  {[
                    'Local-only anonymous guest workspace (localStorage + IndexedDB)',
                    'Self-hosted Source Serif 4, Source Sans 3 & IBM Plex Mono (0 Google Fonts calls)',
                    'Deterministic TypeScript grading & 6-country grade curves',
                    'Art. 8 DSGVO age & parental consent gate for optional AI features',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#3A5F4C] dark:text-[#86C79C] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-3 border-t border-[#E6E3DC] dark:border-[#33302A] flex flex-wrap items-center gap-2">
                  {onOpenConsent && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenConsent();
                      }}
                      className="min-h-[40px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
                    >
                      {isDe ? 'Art. 8 DSGVO Einwilligung' : 'Art. 8 DSGVO Consent'}
                    </button>
                  )}
                  {onOpenLegal && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenLegal('impressum');
                        }}
                        className="min-h-[40px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
                      >
                        Impressum (§ 5 DDG)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenLegal('datenschutz');
                        }}
                        className="min-h-[40px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
                      >
                        Datenschutzerklärung
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="rounded-[8px] border border-dashed border-[#E6E3DC] dark:border-[#33302A] px-4 py-3 text-xs text-[#57534C] dark:text-[#A39E93]">
                {isDe
                  ? 'Cloud-Synchronisation, Lerngruppen und kostenpflichtige Tarife sind aktuell noch nicht verfügbar (Coming soon).'
                  : 'Cloud sync, multi-user Study Rooms, and paid plans are not active in this release (Coming soon).'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
