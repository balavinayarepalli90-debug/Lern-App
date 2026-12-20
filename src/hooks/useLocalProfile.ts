import { useCallback, useState } from 'react';
import type { LocalProfile } from '../types';
import { readJson, writeJson } from '../lib/storage';

const KEY = 'lernheft_profile_v1';

const DEFAULT_PROFILE: LocalProfile = {
  displayName: '',
  initials: '',
  gradeLabel: 'Grade 8',
};

export function useLocalProfile() {
  const [profile, setProfile] = useState<LocalProfile>(() => readJson(KEY, DEFAULT_PROFILE));

  const update = useCallback((patch: Partial<LocalProfile>) => {
    setProfile((current) => {
      const next = { ...current, ...patch };
      writeJson(KEY, next);
      return next;
    });
  }, []);

  const examNameLine = profile.displayName.trim() || '____________';
  const dnaSubtitle = profile.initials.trim()
    ? `Student Profile · ${profile.initials} · ${profile.gradeLabel}`
    : `Student Profile · ${profile.gradeLabel}`;

  return { profile, update, examNameLine, dnaSubtitle };
}
