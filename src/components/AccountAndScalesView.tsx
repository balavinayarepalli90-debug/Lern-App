import React, { useMemo, useState } from 'react';
import { Globe, ShieldCheck, Target, User } from 'lucide-react';
import type { CountryCode, LanguageMode, MainView, SubjectHub, UserProfile } from '../types/study';
import { computeReportCardTarget, deriveAdaptiveMode } from '../utils/gradingEngine';

interface AccountAndScalesViewProps {
  userProfile: UserProfile;
  subjects: SubjectHub[];
  languageMode: LanguageMode;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onResetSavedData: () => void;
  onSelectView: (view: MainView) => void;
  onOpenConsent: () => void;
  onToast: (message: string) => void;
}

const SCALE_OPTIONS: { code: CountryCode; label: string; note: string }[] = [
  { code: 'DE', label: 'Germany (1–6 · 0.0 empty guard)', note: 'Active: Germany 1–6 scale with strict blank-answer 0.0 pt protection.' },
  { code: 'US', label: 'United States (A–F · % scale)', note: 'Active: United States A–F percentage scale with 4.0 GPA target planner.' },
  { code: 'UK', label: 'United Kingdom (GCSE 9–1)', note: 'Active: UK GCSE 9–1 scale (toggle A-Level A*–E below).' },
  { code: 'FR', label: 'France (0–20)', note: 'Active: French 0–20 scale (10/20 pass mark).' },
  { code: 'CH', label: 'Switzerland (1–6 · 6 best)', note: 'Active: Swiss 1–6 scale (6 is best, reversed vs DE).' },
  { code: 'IN', label: 'India (CBSE A1–E)', note: 'Active: India CBSE A1–E grading scale / 10.0 CGPA.' },
];

export const AccountAndScalesView: React.FC<AccountAndScalesViewProps> = ({
  userProfile,
  subjects,
  languageMode,
  onUpdateProfile,
  onResetSavedData,
  onSelectView,
  onOpenConsent,
  onToast,
}) => {
  const isDe = languageMode === 'de_only';
  const [plannerCurrent, setPlannerCurrent] = useState(userProfile.country === 'DE' ? 2.2 : 3.2);
  const [plannerTarget, setPlannerTarget] = useState(userProfile.country === 'DE' ? 1.8 : 3.7);
  const [doneTests, setDoneTests] = useState(2);
  const [remainingTests, setRemainingTests] = useState(2);

  const selectedScale = SCALE_OPTIONS.find((o) => o.code === userProfile.country) ?? SCALE_OPTIONS[0];
  const adaptiveMode = deriveAdaptiveMode(userProfile.classGrade);

  const targetResult = useMemo(
    () =>
      computeReportCardTarget({
        currentAverage: plannerCurrent,
        completedAssessments: doneTests,
        remainingAssessments: remainingTests,
        targetAverage: plannerTarget,
        country: userProfile.country,
        useOberstufePoints: userProfile.useOberstufePoints,
      }),
    [plannerCurrent, doneTests, remainingTests, plannerTarget, userProfile.country, userProfile.useOberstufePoints]
  );

  return (
    <section aria-label="Account and Grading Scales" className="animate-page-enter space-y-5">
      <div className="g2">
        <div className="lh-card">
          <strong className="font-serif text-[18px] block" style={{ color: 'var(--ink)' }}>
            Country-Aware Grading Scale
          </strong>
          <select
            aria-label="Country grading scale"
            value={userProfile.country}
            onChange={(e) => {
              const next = e.target.value as CountryCode;
              onUpdateProfile({ country: next });
              onToast(`Switched to ${next} grading scale`);
            }}
            className="subj-select w-full mt-2.5"
            style={{ minHeight: '42px', fontSize: '13.5px' }}
          >
            {SCALE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-[13px] mt-2.5 mb-0" style={{ color: 'var(--muted)' }}>
            {selectedScale.note}
          </p>

          {userProfile.country === 'DE' && (
            <label className="inline-flex items-center gap-2 text-xs mt-3 cursor-pointer" style={{ color: 'var(--ink)' }}>
              <input
                type="checkbox"
                checked={Boolean(userProfile.useOberstufePoints)}
                onChange={(e) => onUpdateProfile({ useOberstufePoints: e.target.checked })}
                style={{ accentColor: 'var(--red)' }}
              />
              <span>Use German Oberstufe 0–15 Punkte scale (Grades 11–13)</span>
            </label>
          )}
          {userProfile.country === 'UK' && (
            <label className="inline-flex items-center gap-2 text-xs mt-3 cursor-pointer" style={{ color: 'var(--ink)' }}>
              <input
                type="checkbox"
                checked={Boolean(userProfile.useUkALevel)}
                onChange={(e) => onUpdateProfile({ useUkALevel: e.target.checked })}
                style={{ accentColor: 'var(--red)' }}
              />
              <span>Use UK A-Level (A*–E) instead of GCSE (9–1)</span>
            </label>
          )}
        </div>

        <div className="lh-card flex flex-col justify-between gap-3">
          <div>
            <strong className="font-serif text-[18px] block" style={{ color: 'var(--ink)' }}>
              Legal &amp; Child Safety
            </strong>
            <p className="text-[13px] mt-1.5 mb-0" style={{ color: 'var(--muted)' }}>
              0 external Google Fonts requests · Anonymous guest mode · Ready for § 5 DDG Impressum
              &amp; Art. 8 DSGVO parental consent.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onToast('§ 5 DDG Impressum & Art. 8 DSGVO Guest Gate ready')}
              className="lh-btn sm"
            >
              View Safety Notice
            </button>
            <button type="button" onClick={onOpenConsent} className="lh-btn sm">
              Art. 8 Consent
            </button>
            <button
              type="button"
              onClick={() => onSelectView('legal_impressum')}
              className="lh-btn sm"
            >
              Impressum
            </button>
            <button
              type="button"
              onClick={() => onSelectView('legal_datenschutz')}
              className="lh-btn sm"
            >
              Datenschutz
            </button>
            <button
              type="button"
              onClick={onResetSavedData}
              className="lh-btn red sm"
            >
              Reset Saved Data
            </button>
          </div>
        </div>
      </div>

      {/* Local Guest Profile + Report Card Target Planner */}
      <div className="g2">
        <div className="lh-card space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <strong className="font-serif text-[17px] inline-flex items-center gap-1.5" style={{ color: 'var(--ink)' }}>
              <User className="w-4 h-4" />
              <span>{isDe ? 'Lokales Profil' : 'Local Student Profile'}</span>
            </strong>
            <span className="lh-badge slate">
              Mode: {adaptiveMode} · Grade {userProfile.classGrade}
            </span>
          </div>
          <div className="g2" style={{ gap: '10px' }}>
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: 'var(--muted)' }}>Display Name (optional)</span>
              <input
                type="text"
                value={userProfile.name}
                placeholder="Anonymous Guest"
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="subj-select"
                style={{ minHeight: '38px' }}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: 'var(--muted)' }}>Class / Grade (1–13)</span>
              <input
                type="number"
                min={1}
                max={13}
                value={userProfile.classGrade}
                onChange={(e) =>
                  onUpdateProfile({
                    classGrade: Math.max(1, Math.min(13, Number(e.target.value) || 8)),
                  })
                }
                className="subj-select"
                style={{ minHeight: '38px' }}
              />
            </label>
          </div>
          <div className="text-[12px] inline-flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--sage)' }} />
            <span>
              Stored locally in your browser across {subjects.length} isolated subject notebooks.
            </span>
          </div>
        </div>

        <div className="lh-card space-y-3">
          <strong className="font-serif text-[17px] inline-flex items-center gap-1.5" style={{ color: 'var(--ink)' }}>
            <Target className="w-4 h-4" />
            <span>Report-Card Target Planner ({userProfile.country})</span>
          </strong>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="flex flex-col gap-1">
              <span style={{ color: 'var(--muted)' }}>Current</span>
              <input
                type="number"
                step="0.1"
                value={plannerCurrent}
                onChange={(e) => setPlannerCurrent(Number(e.target.value))}
                className="subj-select"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: 'var(--muted)' }}>Target</span>
              <input
                type="number"
                step="0.1"
                value={plannerTarget}
                onChange={(e) => setPlannerTarget(Number(e.target.value))}
                className="subj-select"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: 'var(--muted)' }}>Done</span>
              <input
                type="number"
                min={1}
                max={20}
                value={doneTests}
                onChange={(e) => setDoneTests(Math.max(1, Number(e.target.value) || 1))}
                className="subj-select"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: 'var(--muted)' }}>Left</span>
              <input
                type="number"
                min={1}
                max={20}
                value={remainingTests}
                onChange={(e) => setRemainingTests(Math.max(1, Number(e.target.value) || 1))}
                className="subj-select"
              />
            </label>
          </div>
          <div
            className="rounded-[8px] px-3 py-2 text-[12.5px] font-medium"
            style={{
              background: targetResult.achievable ? 'var(--sage-soft)' : 'var(--red-soft)',
              color: targetResult.achievable ? 'var(--sage)' : 'var(--red)',
            }}
          >
            {targetResult.summary}
          </div>
        </div>
      </div>

      {/* Zero Dark Patterns Transparent Tiers */}
      <div>
        <div className="flex items-center justify-between flex-wrap gap-2 mb-2.5">
          <h3 className="font-serif text-[19px] m-0" style={{ color: 'var(--ink)' }}>
            Zero Dark Patterns Pricing
          </h3>
          <span className="lh-badge sage inline-flex items-center gap-1">
            <Globe className="w-3 h-3" /> Local Guest Mode Active (€0)
          </span>
        </div>
        <div className="g4">
          <div className="lh-card">
            <div className="eyebrow" style={{ color: 'var(--sage)' }}>Free (Active)</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;0</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              Daily tutor, whiteboard, inbox, and A4 mock tests.
            </p>
          </div>
          <div className="lh-card">
            <div className="eyebrow" style={{ color: 'var(--slate)' }}>Plus</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;4/mo</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              Planned: unlimited scans &amp; offline study packs (no paywall).
            </p>
          </div>
          <div className="lh-card" style={{ borderColor: 'var(--ink)' }}>
            <div className="eyebrow" style={{ color: 'var(--ink)' }}>Pro</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;12/mo</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              Planned: multi-device Teacher-DNA sync across all 8 subjects.
            </p>
          </div>
          <div className="lh-card">
            <div className="eyebrow" style={{ color: 'var(--red)' }}>Ultra</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;19/mo</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              Planned: family seats &amp; heavy exam prep packs.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
