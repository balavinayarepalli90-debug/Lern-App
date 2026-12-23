/**
 * Zeno i18n — shared EN/DE dictionary with localStorage persistence (zeno-lang).
 * Initialize AFTER component state to avoid TDZ; call applyDocumentLang when lang changes.
 */

export type ZenoLang = 'en' | 'de';

export const LANG_STORAGE_KEY = 'zeno-lang';

const CORE_DICT: Record<ZenoLang, Record<string, string>> = {
  en: {
    menu: 'Menu',
    settings: 'Settings',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    createAccount: 'Create Account',
    allSubjects: 'All subjects',
    impressum: 'Impressum',
    datenschutz: 'Datenschutz',
    privacySettings: 'Privacy Settings',
    pricingPlaceholder: 'Pricing placeholder',
    operatorPending:
      'Operator details for the legal notice are not published yet. They will appear here once the service operator has been configured.',
    openApp: 'Open study desk',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
  },
  de: {
    menu: 'Menü',
    settings: 'Einstellungen',
    signIn: 'Anmelden',
    signOut: 'Abmelden',
    createAccount: 'Konto erstellen',
    allSubjects: 'Alle Fächer',
    impressum: 'Impressum',
    datenschutz: 'Datenschutz',
    privacySettings: 'Datenschutzeinstellungen',
    pricingPlaceholder: 'Preis-Platzhalter',
    operatorPending:
      'Betreiberangaben für das Impressum sind noch nicht veröffentlicht. Sie erscheinen hier, sobald der Diensteanbieter konfiguriert wurde.',
    openApp: 'Lerntisch öffnen',
    themeLight: 'Hell',
    themeDark: 'Dunkel',
    themeSystem: 'System',
  },
};

let extraDict: Partial<Record<ZenoLang, Record<string, string>>> = {};

export function registerDict(lang: ZenoLang, entries: Record<string, string>): void {
  extraDict = {
    ...extraDict,
    [lang]: { ...(extraDict[lang] ?? {}), ...entries },
  };
}

export function readStoredLang(): ZenoLang {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'de' || raw === 'en') return raw;
  } catch {
    // ignore
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('de')) {
    return 'de';
  }
  return 'en';
}

export function persistLang(lang: ZenoLang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}

export function applyDocumentLang(lang: ZenoLang): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
}

export function t(
  lang: ZenoLang,
  key: string,
  vars?: Record<string, string | number>
): string {
  const fromExtra = extraDict[lang]?.[key];
  const fromCore = CORE_DICT[lang]?.[key];
  const fromEnExtra = extraDict.en?.[key];
  const fromEnCore = CORE_DICT.en?.[key];
  let text = fromExtra ?? fromCore ?? fromEnExtra ?? fromEnCore ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

/** Map legacy LanguageMode to ZenoLang */
export function langFromLanguageMode(mode: 'en_de' | 'de_only'): ZenoLang {
  return mode === 'de_only' ? 'de' : 'en';
}

export function languageModeFromLang(lang: ZenoLang): 'en_de' | 'de_only' {
  return lang === 'de' ? 'de_only' : 'en_de';
}
