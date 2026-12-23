import React, { useMemo, useState } from 'react';
import { Globe, ShieldCheck, Target, User, Cloud } from 'lucide-react';
import type { CountryCode, LanguageMode, MainView, SubjectHub, UserProfile } from '../types/study';
import { computeReportCardTarget, deriveAdaptiveMode } from '../utils/gradingEngine';
import { getConsentSummaryLabel, type DsgvoConsentState } from '../lib/consentGate';
import type { CloudSyncStatus, CloudUserProfile } from '../services/cloudSync';
import { AuthPanel } from './AuthPanel';

interface AccountAndScalesViewProps {
  userProfile: UserProfile;
  subjects: SubjectHub[];
  languageMode: LanguageMode;
  dsgvoConsent: DsgvoConsentState | null;
  authReady: boolean;
  cloudUser: CloudUserProfile | null;
  cloudStatus: CloudSyncStatus;
  cloudLastSyncedAt: string | null;
  cloudError: string | null;
  cloudNeedsBrowserLink: boolean;
  standaloneUrl: string;
  isEmbeddedIframe: boolean;
  onCloudSignInGoogle: () => Promise<void>;
  onCloudSignInEmail: (email: string, password: string) => Promise<boolean>;
  onCloudSignUpEmail: (email: string, password: string, displayName: string) => Promise<boolean>;
  onCloudSignOut: () => Promise<void>;
  onCloudSyncNow: () => Promise<void>;
  onClearCloudError: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onResetSavedData: () => void;
  onSelectView: (view: MainView) => void;
  onOpenConsent: () => void;
  onToast: (message: string) => void;
}

const SCALE_OPTIONS: { code: CountryCode; label: string; labelDe: string; note: string; noteDe: string }[] = [
  {
    code: 'DE',
    label: 'Germany (1–6 · 0.0 empty guard)',
    labelDe: 'Deutschland (1–6 · 0,0-Schutz)',
    note: 'Active: Germany 1–6 scale with strict blank-answer 0.0 pt protection.',
    noteDe: 'Aktiv: Deutsche Notenskala 1–6 mit strengem 0,0-P.-Schutz für leere Antworten.',
  },
  {
    code: 'US',
    label: 'United States (A–F · % scale)',
    labelDe: 'USA (A–F · %-Skala)',
    note: 'Active: United States A–F percentage scale with 4.0 GPA target planner.',
    noteDe: 'Aktiv: US-Skala A–F mit Prozenten und 4.0-GPA-Zielplaner.',
  },
  {
    code: 'UK',
    label: 'United Kingdom (GCSE 9–1)',
    labelDe: 'Vereinigtes Königreich (GCSE 9–1)',
    note: 'Active: UK GCSE 9–1 scale (toggle A-Level A*–E below).',
    noteDe: 'Aktiv: Britische GCSE-Skala 9–1 (A-Level A*–E unten umschaltbar).',
  },
  {
    code: 'FR',
    label: 'France (0–20)',
    labelDe: 'Frankreich (0–20)',
    note: 'Active: French 0–20 scale (10/20 pass mark).',
    noteDe: 'Aktiv: Französische Skala 0–20 (Bestehensgrenze 10/20).',
  },
  {
    code: 'CH',
    label: 'Switzerland (1–6 · 6 best)',
    labelDe: 'Schweiz (1–6 · 6 ist Bestnote)',
    note: 'Active: Swiss 1–6 scale (6 is best, reversed vs DE).',
    noteDe: 'Aktiv: Schweizer Skala 1–6 (6 ist die Bestnote).',
  },
  {
    code: 'IN',
    label: 'India (CBSE A1–E)',
    labelDe: 'Indien (CBSE A1–E)',
    note: 'Active: India CBSE A1–E grading scale / 10.0 CGPA.',
    noteDe: 'Aktiv: Indische CBSE-Skala A1–E / 10,0 CGPA.',
  },
];

function getFriendlyPaceLabel(mode: 'explorer' | 'builder' | 'focus', grade: number, isDe: boolean): string {
  if (isDe) {
    const label = mode === 'explorer' ? 'Entdecker' : mode === 'focus' ? 'Fokus' : 'Aufbau';
    return `Klasse ${grade} · ${label}`;
  }
  const label = mode === 'explorer' ? 'Explorer' : mode === 'focus' ? 'Exam Focus' : 'Steady Pace';
  return `Grade ${grade} · ${label}`;
}

export const AccountAndScalesView: React.FC<AccountAndScalesViewProps> = ({
  userProfile,
  subjects,
  languageMode,
  dsgvoConsent,
  authReady,
  cloudUser,
  cloudStatus,
  cloudLastSyncedAt,
  cloudError,
  cloudNeedsBrowserLink,
  standaloneUrl,
  isEmbeddedIframe,
  onCloudSignInGoogle,
  onCloudSignInEmail,
  onCloudSignUpEmail,
  onCloudSignOut,
  onCloudSyncNow,
  onClearCloudError,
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
    <section
      aria-label={isDe ? 'Konto, Cloud-Sicherung und Notenskalen' : 'Account, Cloud Sync and Grading Scales'}
      className="animate-page-enter space-y-5"
    >
      {/* Cloud Sync & Sign-In + Legal & Art. 8 Consent */}
      <div className="g2">
        <div className="lh-card space-y-3">
          <div>
            <strong className="font-serif text-[18px] inline-flex items-center gap-1.5" style={{ color: 'var(--ink)' }}>
              <Cloud className="w-4 h-4" />
              <span>{isDe ? 'Cloud-Sicherung (optional)' : 'Cloud Sync (optional)'}</span>
            </strong>
            <p className="text-[12.5px] mt-1 mb-0" style={{ color: 'var(--muted)' }}>
              {isDe
                ? 'Melde dich mit Google oder E-Mail an, um deine Hefte auf mehreren Geräten zu sichern. Ohne Anmeldung bleibt alles lokal.'
                : 'Sign in with Google or email to back up your notebooks across devices. Without signing in, everything stays local.'}
            </p>
          </div>

          <AuthPanel
            languageMode={languageMode}
            authReady={authReady}
            cloudUser={cloudUser}
            cloudStatus={cloudStatus}
            cloudLastSyncedAt={cloudLastSyncedAt}
            cloudError={cloudError}
            cloudNeedsBrowserLink={cloudNeedsBrowserLink}
            standaloneUrl={standaloneUrl}
            isEmbeddedIframe={isEmbeddedIframe}
            showGuestButton={false}
            onSignInGoogle={onCloudSignInGoogle}
            onSignInEmail={onCloudSignInEmail}
            onSignUpEmail={onCloudSignUpEmail}
            onSignOut={onCloudSignOut}
            onSyncNow={onCloudSyncNow}
            onClearError={onClearCloudError}
          />
        </div>

        <div className="lh-card flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <strong className="font-serif text-[18px] block" style={{ color: 'var(--ink)' }}>
              {isDe ? 'Datenschutz & Jugendschutz' : 'Privacy & Child Safety'}
            </strong>
            <p className="text-[13px] mb-0" style={{ color: 'var(--muted)' }}>
              {isDe
                ? 'Keine externen Schriftarten · Anonymer Gast-Modus sofort nutzbar · Alters- und Elterneinwilligung nach Art. 8 DSGVO.'
                : 'Zero external font requests · Anonymous guest mode ready immediately · Age & parental consent under Art. 8 DSGVO.'}
            </p>
            <div
              className="rounded-[8px] border px-3 py-2 text-[12px] font-medium"
              style={{
                borderColor: 'var(--border)',
                background: dsgvoConsent?.allowCloudAi ? 'var(--sage-soft)' : 'var(--bg)',
                color: dsgvoConsent?.allowCloudAi ? 'var(--sage)' : 'var(--ink)',
              }}
            >
              {isDe ? 'Aktueller Status:' : 'Current status:'}{' '}
              {getConsentSummaryLabel(dsgvoConsent, isDe)}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onOpenConsent} className="lh-btn sm min-h-[44px] sm:min-h-[34px]">
              {isDe ? 'Einwilligung ändern' : 'Change Privacy Choice'}
            </button>
            <button
              type="button"
              onClick={() => onSelectView('legal_impressum')}
              className="lh-btn sm min-h-[44px] sm:min-h-[34px]"
            >
              Impressum
            </button>
            <button
              type="button"
              onClick={() => onSelectView('legal_datenschutz')}
              className="lh-btn sm min-h-[44px] sm:min-h-[34px]"
            >
              Datenschutz
            </button>
            <button
              type="button"
              onClick={onResetSavedData}
              className="lh-btn red sm min-h-[44px] sm:min-h-[34px]"
            >
              {isDe ? 'Lokale Daten zurücksetzen' : 'Reset Saved Data'}
            </button>
          </div>
        </div>
      </div>

      {/* Country Scale + Local Profile */}
      <div className="g2">
        <div className="lh-card">
          <strong className="font-serif text-[18px] block" style={{ color: 'var(--ink)' }}>
            {isDe ? 'Notenskala nach Land' : 'Country-Aware Grading Scale'}
          </strong>
          <select
            aria-label={isDe ? 'Notenskala nach Land' : 'Country grading scale'}
            value={userProfile.country}
            onChange={(e) => {
              const next = e.target.value as CountryCode;
              onUpdateProfile({ country: next });
              onToast(isDe ? `Notenskala auf ${next} gewechselt` : `Switched to ${next} grading scale`);
            }}
            className="subj-select w-full mt-2.5"
            style={{ minHeight: '42px', fontSize: '13.5px' }}
          >
            {SCALE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {isDe ? opt.labelDe : opt.label}
              </option>
            ))}
          </select>
          <p className="text-[13px] mt-2.5 mb-0" style={{ color: 'var(--muted)' }}>
            {isDe ? selectedScale.noteDe : selectedScale.note}
          </p>

          {userProfile.country === 'DE' && (
            <label className="inline-flex items-center gap-2 text-xs mt-3 cursor-pointer" style={{ color: 'var(--ink)' }}>
              <input
                type="checkbox"
                checked={Boolean(userProfile.useOberstufePoints)}
                onChange={(e) => onUpdateProfile({ useOberstufePoints: e.target.checked })}
                style={{ accentColor: 'var(--red)' }}
              />
              <span>
                {isDe
                  ? 'Oberstufen-Punkte 0–15 verwenden (Klasse 11–13)'
                  : 'Use German Oberstufe 0–15 Punkte scale (Grades 11–13)'}
              </span>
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
              <span>
                {isDe
                  ? 'UK A-Level (A*–E) statt GCSE (9–1) nutzen'
                  : 'Use UK A-Level (A*–E) instead of GCSE (9–1)'}
              </span>
            </label>
          )}
        </div>

        <div className="lh-card space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <strong className="font-serif text-[17px] inline-flex items-center gap-1.5" style={{ color: 'var(--ink)' }}>
              <User className="w-4 h-4" />
              <span>{isDe ? 'Lokales Profil' : 'Local Student Profile'}</span>
            </strong>
            <span className="lh-badge slate">
              {getFriendlyPaceLabel(adaptiveMode, userProfile.classGrade, isDe)}
            </span>
          </div>
          <div className="g2" style={{ gap: '10px' }}>
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: 'var(--muted)' }}>
                {isDe ? 'Anzeigename (optional)' : 'Display Name (optional)'}
              </span>
              <input
                type="text"
                value={userProfile.name}
                placeholder={isDe ? 'Anonymer Gast' : 'Anonymous Guest'}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="subj-select"
                style={{ minHeight: '42px' }}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: 'var(--muted)' }}>
                {isDe ? 'Klasse / Stufe (1–13)' : 'Class / Grade (1–13)'}
              </span>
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
                style={{ minHeight: '42px' }}
              />
            </label>
          </div>
          <div className="text-[12px] inline-flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--sage)' }} />
            <span>
              {isDe
                ? `Lokal in deinem Browser über ${subjects.length} getrennte Fach-Notizbücher gespeichert.`
                : `Stored locally in your browser across ${subjects.length} isolated subject notebooks.`}
            </span>
          </div>
        </div>
      </div>

      {/* Report Card Target Planner */}
      <div className="lh-card space-y-3">
        <strong className="font-serif text-[17px] inline-flex items-center gap-1.5" style={{ color: 'var(--ink)' }}>
          <Target className="w-4 h-4" />
          <span>
            {isDe ? `Zeugnis-Zielplaner (${userProfile.country})` : `Report-Card Target Planner (${userProfile.country})`}
          </span>
        </strong>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <label className="flex flex-col gap-1">
            <span style={{ color: 'var(--muted)' }}>{isDe ? 'Aktuell' : 'Current'}</span>
            <input
              type="number"
              step="0.1"
              value={plannerCurrent}
              onChange={(e) => setPlannerCurrent(Number(e.target.value))}
              className="subj-select"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span style={{ color: 'var(--muted)' }}>{isDe ? 'Ziel' : 'Target'}</span>
            <input
              type="number"
              step="0.1"
              value={plannerTarget}
              onChange={(e) => setPlannerTarget(Number(e.target.value))}
              className="subj-select"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span style={{ color: 'var(--muted)' }}>{isDe ? 'Geschrieben' : 'Done'}</span>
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
            <span style={{ color: 'var(--muted)' }}>{isDe ? 'Offen' : 'Left'}</span>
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

      {/* Zero Dark Patterns Transparent Tiers */}
      <div>
        <div className="flex items-center justify-between flex-wrap gap-2 mb-2.5">
          <h3 className="font-serif text-[19px] m-0" style={{ color: 'var(--ink)' }}>
            {isDe ? 'Transparente Preise' : 'Zero Dark Patterns Pricing'}
          </h3>
          <span className="lh-badge sage inline-flex items-center gap-1">
            <Globe className="w-3 h-3" /> {isDe ? 'Gast-Modus aktiv (€0)' : 'Local Guest Mode Active (€0)'}
          </span>
        </div>
        <div className="g4">
          <div className="lh-card">
            <div className="eyebrow" style={{ color: 'var(--sage)' }}>Free</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;0</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              {isDe
                ? 'Tutor, Whiteboard, Posteingang und A4-Probe-LEKs.'
                : 'Daily tutor, whiteboard, inbox, and A4 mock tests.'}
            </p>
          </div>
          <div className="lh-card">
            <div className="eyebrow" style={{ color: 'var(--slate)' }}>Plus</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;4/mo</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              {isDe
                ? 'Geplant: unbegrenzte Scans & Offline-Lernpakete.'
                : 'Planned: unlimited scans & offline study packs (no paywall).'}
            </p>
          </div>
          <div className="lh-card" style={{ borderColor: 'var(--ink)' }}>
            <div className="eyebrow" style={{ color: 'var(--ink)' }}>Pro</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;12/mo</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              {isDe
                ? 'Geplant: Sync über alle Fächer und Geräte.'
                : 'Planned: multi-device Teacher-DNA sync across all 8 subjects.'}
            </p>
          </div>
          <div className="lh-card">
            <div className="eyebrow" style={{ color: 'var(--red)' }}>Ultra</div>
            <div className="font-serif text-[26px] font-bold my-1">&euro;19/mo</div>
            <p className="text-[12.5px] m-0" style={{ color: 'var(--muted)' }}>
              {isDe
                ? 'Geplant: Familienplätze & Prüfungspakete.'
                : 'Planned: family seats & heavy exam prep packs.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
