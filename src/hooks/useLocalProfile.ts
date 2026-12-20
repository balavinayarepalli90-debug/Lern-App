import { useState, useCallback, useEffect } from 'react';

export interface LocalProfile {
  displayName: string;
  initials: string;
  gradeLabel: string;
}

const PROFILE_STORAGE_KEY = 'lernheft_profile_v1';

const DEFAULT_LOCAL_PROFILE: LocalProfile = {
  displayName: '',
  initials: '',
  gradeLabel: 'Grade 8',
};

function readStoredProfile(): LocalProfile {
  if (typeof window === 'undefined') return DEFAULT_LOCAL_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCAL_PROFILE;
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    return {
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : '',
      initials: typeof parsed.initials === 'string' ? parsed.initials : '',
      gradeLabel:
        typeof parsed.gradeLabel === 'string' && parsed.gradeLabel.trim()
          ? parsed.gradeLabel
          : 'Grade 8',
    };
  } catch {
    return DEFAULT_LOCAL_PROFILE;
  }
}

export function useLocalProfile() {
  const [profile, setProfile] = useState<LocalProfile>(readStoredProfile);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [profile]);

  const updateProfile = useCallback((patch: Partial<LocalProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...patch,
    }));
  }, []);

  const resetProfile = useCallback(() => {
    setProfile(DEFAULT_LOCAL_PROFILE);
  }, []);

  const examNameDisplay = profile.displayName.trim() || '____________';
  const teacherDnaHeaderLabel = profile.initials.trim()
    ? `${profile.initials.trim()} · ${profile.gradeLabel}`
    : `Student Profile · ${profile.gradeLabel}`;

  return {
    profile,
    updateProfile,
    resetProfile,
    examNameDisplay,
    teacherDnaHeaderLabel,
  };
}
