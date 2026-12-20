import React, { useMemo, useState } from 'react';
import {
  Check,
  Crown,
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

const PLANS: {
  id: PlanTier;
  name: string;
  price: string;
  tagline: string;
  highlights: string[];
}[] = [
  {
    id: 'free',
    name: 'Free',
    price: '€0 / mo',
    tagline: 'Genuinely strong for everyday schoolwork',
    highlights: [
      'Unlimited color-coded Subject Hubs',
      'Auto-Sorting School Dump Inbox (daily cap)',
      'Manual & basic flashcards + Confidence Check',
      'Grounded AI Tutor Chat + Warm Dark Mode',
      'Adaptive Age/Grade Modes & 6-Country Grade Card',
      '1 Probe-LEK with Red-Pen grading per week',
    ],
  },
  {
    id: 'plus',
    name: 'Plus',
    price: '€6 / mo',
    tagline: 'Regular exam prep & deeper review',
    highlights: [
      'Higher photo/PDF scan quotas & duplicate merge',
      'Unlimited Probe-LEKs & Red-Pen grading',
      'AI Whiteboard & SVG Mistake Mind Maps',
      'Offline Bus-Ride Packs & Print Pack Builder',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '€12 / mo',
    tagline: 'Full Teacher DNA & exam forecasting',
    highlights: [
      'Full Teacher DNA calibration & Real-Test Point-Check',
      '3-Layer LEK Predictor & Classic Trap Alerts',
      'Mistake-to-Podcast Audio Overviews',
      'Cross-Subject Habits Radar & Report-Card Planner',
      'Google Drive JSON/PDF folder auto-sync',
    ],
  },
  {
    id: 'ultra',
    name: 'Ultra',
    price: '€19 / mo',
    tagline: 'Maximum headroom & family extras',
    highlights: [
      'Highest voice & multimodal reasoning limits',
      'Batch multi-subject test grading',
      'Private 2–4 Friend Study Rooms',
      'Optional Parent Quiet Snapshot & sibling profiles',
    ],
  },
];

export const AccountAndPlansModal: React.FC<AccountAndPlansModalProps> = ({
  userProfile,
  planTier,
  subjects,
  languageMode,
  initialTab,
  onUpdateProfile,
  onSelectPlan,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';
  const [tab, setTab] = useState<'account' | 'plans'>(initialTab || 'account');
  const [plannerCurrent, setPlannerCurrent] = useState(
    userProfile.country === 'DE' ? 2.2 : userProfile.country === 'US' ? 3.2 : 14
  );
  const [plannerTarget, setPlannerTarget] = useState(
    userProfile.country === 'DE' ? 1.8 : userProfile.country === 'US' ? 3.6 : 16
  );
  const [completedCount, setCompletedCount] = useState(2);
  const [remainingCount, setRemainingCount] = useState(2);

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
      aria-label="Account, Country Grading and Subscription Plans"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-[8px] border border-[#1C1B19]/20 dark:border-[#F0EDE6]/20 bg-[#F7F6F2] dark:bg-[#161513] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('account')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'account'
                  ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513]'
                  : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              {isDe ? 'Konto & Notensystem' : 'Account & Country Grading'}
            </button>
            <button
              type="button"
              onClick={() => setTab('plans')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'plans'
                  ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513]'
                  : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              {isDe ? 'Tarife (Free → Ultra)' : 'Plans (Free → Ultra)'}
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
            /* F96-F97: Subscription Tiers (Free / Plus / Pro / Ultra) */
            <div className="space-y-3">
              <div>
                <h3 className="font-serif text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  Transparent Plans — Zero Dark Patterns
                </h3>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                  Free stays genuinely strong for everyday studying. Upgrade only when you want higher AI scan quotas,
                  Teacher DNA forecasting, or family tools.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PLANS.map((plan) => {
                  const active = planTier === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`rounded-[8px] border p-4 flex flex-col justify-between bg-[#FFFFFF] dark:bg-[#1F1E1B] ${
                        active
                          ? 'border-[#1C1B19] dark:border-[#F0EDE6]'
                          : 'border-[#E6E3DC] dark:border-[#33302A]'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-baseline justify-between">
                          <h4 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{plan.name}</h4>
                          <span className="text-xs font-mono font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                            {plan.price}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#57534C] dark:text-[#A39E93]">{plan.tagline}</p>
                        <ul className="space-y-1.5 pt-2 border-t border-[#E6E3DC] dark:border-[#33302A]">
                          {plan.highlights.map((h) => (
                            <li
                              key={h}
                              className="flex items-start gap-1.5 text-[11px] text-[#1C1B19] dark:text-[#F0EDE6]"
                            >
                              <Check className="w-3 h-3 text-[#3A5F4C] dark:text-[#86C79C] shrink-0 mt-0.5" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectPlan(plan.id)}
                        className={`mt-4 w-full rounded-md py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#3A5F4C] text-white'
                            : 'border border-[#E6E3DC] dark:border-[#33302A] text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
                        }`}
                      >
                        {active ? 'Current Plan ✓' : `Switch to ${plan.name}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
