import React, { useCallback, useEffect, useMemo, useState } from 'react';
import '../../styles/zeno-app.css';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import type { FeatureOverrides } from '../../lib/zenoFeatures';
import {
  foldersStorageKey,
  globalSubjectStorageKey,
  loadInt,
  loadJSON,
  loadString,
  saveJSON,
  saveString,
  uploadsStorageKey,
  zenoKeys,
} from '../../lib/zenoStorage';
import type { LocalNoteSnippet } from '../../lib/localTutor';
import {
  persistThemePreference,
  readThemePreference,
  resolveTheme,
  type ZenoThemePreference,
} from '../../lib/zenoTheme';
import { ZenoFocusTimer } from './ZenoFocusTimer';
import { ZenoHomeTutor, sanitizeWidgets, type TutorMode, type WidgetsState, DEFAULT_WIDGETS } from './ZenoHomeTutor';
import { ZenoNotesFolders } from './ZenoNotesFolders';
import { ZenoQuizzes } from './ZenoQuizzes';
import { ZenoSettings } from './ZenoSettings';
import { ZenoSidebar, type SidebarMode, type ZenoChatThread } from './ZenoSidebar';
import { ZenoStudyPlan } from './ZenoStudyPlan';
import { ZenoWhiteboard } from './ZenoWhiteboard';
import { sanitizeFoldersFromStorage, type ZenoFolder, type ZenoView } from './zenoAppShellUtils';
import { StudyPalFloatingDock } from '../study-pal/StudyPal';

export type { ZenoView, ZenoFolder };

export interface ZenoAppShellProps {
  lang?: AppLang;
  theme?: 'light' | 'dark';
  grade?: number;
  isSignedIn?: boolean;
  view: ZenoView;
  onViewChange: (view: ZenoView) => void;
  chatThreads?: ZenoChatThread[];
  activeChatId?: string | null;
  onChatSelect?: (id: string) => void;
  onNewChat?: () => void;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onAsk?: (prompt: string, mode: TutorMode) => void | string | Promise<void | string>;
  onGradeLogged?: (payload: { subject?: string; value: number; scale: 'de' | 'points' }) => void | string;
  chatActive?: boolean;
  chatResetKey?: number;
  initialChatTurns?: Array<{ id: string; role: 'user' | 'zeno'; text: string; mode?: string }>;
  onChatTurnsChange?: (
    turns: Array<{ id: string; role: 'user' | 'zeno'; text: string; mode?: string }>
  ) => void;
  allowLiveAi?: boolean;
  userDisplayName?: string;
  mainOverride?: React.ReactNode;
  onLangChange?: (lang: AppLang) => void;
  onThemeChange?: (theme: 'light' | 'dark') => void;
  onGradeChange?: (grade: number) => void;
  onClearChats?: () => void;
}

export function ZenoAppShell({
  lang: langProp,
  theme: themeProp,
  grade: gradeProp,
  isSignedIn: signedInProp,
  view,
  onViewChange,
  chatThreads,
  activeChatId,
  onChatSelect,
  onNewChat,
  onSignIn,
  onSignOut,
  onAsk,
  onGradeLogged,
  chatActive,
  chatResetKey,
  initialChatTurns,
  onChatTurnsChange,
  allowLiveAi = false,
  userDisplayName,
  mainOverride,
  onLangChange,
  onThemeChange,
  onGradeChange,
  onClearChats,
}: ZenoAppShellProps) {
  const [lang, setLang] = useState<AppLang>(() => {
    const saved = loadString(zenoKeys.lang, 'en');
    return saved === 'de' ? 'de' : 'en';
  });
  const [themePref, setThemePref] = useState<ZenoThemePreference>(() => readThemePreference());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => resolveTheme(readThemePreference()));
  const [grade, setGrade] = useState(() => loadInt(zenoKeys.grade, 8, 1, 13));
  const [isSignedIn, setIsSignedIn] = useState(() => loadJSON<boolean>(zenoKeys.authMode, false) === true);
  const [featureOverrides, setFeatureOverrides] = useState<FeatureOverrides>(
    () => loadJSON<FeatureOverrides>(zenoKeys.overrides, {}) ?? {}
  );
  const [widgets, setWidgets] = useState<WidgetsState>(() => sanitizeWidgets(loadJSON(zenoKeys.widgets, DEFAULT_WIDGETS)));
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>(() => {
    const saved = loadString(zenoKeys.sidebarMode, 'pinned');
    return saved === 'icons' || saved === 'autohide' ? saved : 'pinned';
  });
  const [globalSubject, setGlobalSubject] = useState('ALL');
  const [folders, setFolders] = useState<ZenoFolder[]>([]);
  const [gradingScale, setGradingScale] = useState<'1-6' | '0-15'>(() =>
    loadString(zenoKeys.gradingScale, '1-6') === '0-15' ? '0-15' : '1-6'
  );

  const resolvedLang = langProp ?? lang;
  const resolvedTheme = themeProp ?? theme;
  const resolvedGrade = gradeProp ?? grade;
  const resolvedSignedIn = signedInProp ?? isSignedIn;

  useEffect(() => {
    if (langProp) setLang(langProp);
  }, [langProp]);
  useEffect(() => {
    if (themeProp) setTheme(themeProp);
  }, [themeProp]);
  useEffect(() => {
    if (gradeProp !== undefined) setGrade(gradeProp);
  }, [gradeProp]);
  useEffect(() => {
    if (signedInProp !== undefined) setIsSignedIn(signedInProp);
  }, [signedInProp]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    if (themePref !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const next = resolveTheme('system');
      setTheme(next);
      onThemeChange?.(next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themePref, onThemeChange]);

  const reloadFolders = useCallback(() => {
    setFolders(sanitizeFoldersFromStorage(loadJSON(foldersStorageKey(resolvedSignedIn), [])));
    const gs = loadString(globalSubjectStorageKey(resolvedSignedIn), 'ALL');
    setGlobalSubject(gs);
    setGradingScale(loadString(zenoKeys.gradingScale, '1-6') === '0-15' ? '0-15' : '1-6');
  }, [resolvedSignedIn]);

  useEffect(() => {
    reloadFolders();
  }, [reloadFolders, view]);

  useEffect(() => {
    const onChange = () => reloadFolders();
    window.addEventListener('zeno-folders-changed', onChange);
    window.addEventListener('zeno-scale-changed', onChange);
    return () => {
      window.removeEventListener('zeno-folders-changed', onChange);
      window.removeEventListener('zeno-scale-changed', onChange);
    };
  }, [reloadFolders]);

  const onGlobalSubjectChange = (code: string) => {
    setGlobalSubject(code);
    saveString(globalSubjectStorageKey(resolvedSignedIn), code);
  };

  const handleSignIn = () => {
    if (onSignIn) onSignIn();
    else {
      setIsSignedIn(true);
      saveJSON(zenoKeys.authMode, true);
      reloadFolders();
    }
  };

  const handleSignOut = () => {
    if (onSignOut) onSignOut();
    else {
      setIsSignedIn(false);
      saveJSON(zenoKeys.authMode, false);
      reloadFolders();
    }
  };

  const persistGrade = (g: number) => {
    setGrade(g);
    saveString(zenoKeys.grade, String(g));
    onGradeChange?.(g);
  };

  const persistOverrides = (o: FeatureOverrides) => {
    setFeatureOverrides(o);
    saveJSON(zenoKeys.overrides, o);
  };

  const persistWidgets = (w: WidgetsState) => {
    const clean = sanitizeWidgets(w);
    setWidgets(clean);
    saveJSON(zenoKeys.widgets, clean);
  };

  const persistLang = (l: AppLang) => {
    setLang(l);
    saveString(zenoKeys.lang, l);
    onLangChange?.(l);
  };

  const persistThemePref = (pref: ZenoThemePreference) => {
    setThemePref(pref);
    persistThemePreference(pref);
    const next = resolveTheme(pref);
    setTheme(next);
    onThemeChange?.(next);
  };

  const persistSidebarMode = (m: SidebarMode) => {
    setSidebarMode(m);
    saveString(zenoKeys.sidebarMode, m);
  };

  const mainClass = useMemo(() => {
    const parts = ['main', 'zeno-main'];
    if (view === 'whiteboard') parts.push('wb-main');
    if (view === 'settings') parts.push('settings-main');
    return parts.join(' ');
  }, [view]);

  const subjectLabel = folders.find((f) => f.code === globalSubject)?.name;

  const localNotes: LocalNoteSnippet[] = useMemo(() => {
    const raw = loadJSON<Array<{ title?: string; detail?: string; subject?: string }>>(
      uploadsStorageKey(resolvedSignedIn),
      []
    );
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((u) => (u.detail || u.title || '').trim().length > 0)
      .map((u) => ({
        title: u.title,
        body: (u.detail || u.title || '').trim(),
        subject: u.subject,
      }));
  }, [resolvedSignedIn, folders, view]);

  const openNotesWithSource = (source: string) => {
    try {
      sessionStorage.setItem('zeno-upload-source-hint', source);
    } catch {
      /* ignore */
    }
    onViewChange('notes');
  };

  return (
    <div className="zeno-app" data-theme={resolvedTheme} data-sidebar-mode={sidebarMode}>
      <div className="app zeno-shell">
        <ZenoSidebar
          lang={resolvedLang}
          grade={resolvedGrade}
          featureOverrides={featureOverrides}
          view={view}
          onNavigate={onViewChange}
          threads={chatThreads}
          activeChatId={activeChatId}
          onChatSelect={onChatSelect}
          onNewChat={onNewChat}
          folders={folders}
          globalSubject={globalSubject}
          onGlobalSubjectChange={onGlobalSubjectChange}
          isSignedIn={resolvedSignedIn}
          userLabel={userDisplayName}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOpenSettings={() => onViewChange('settings')}
          sidebarMode={sidebarMode}
          onSidebarModeChange={persistSidebarMode}
        />

        <main className={mainClass}>
          {mainOverride ? <div className="view active legacy-view-wrap">{mainOverride}</div> : null}
          {!mainOverride && view === 'home' && (
            <ZenoHomeTutor
              lang={resolvedLang}
              chatActive={chatActive}
              chatResetKey={chatResetKey}
              globalSubject={globalSubject}
              subjectLabel={subjectLabel}
              onAsk={onAsk}
              onGradeLogged={onGradeLogged}
              widgetsState={widgets}
              onWidgetsChange={persistWidgets}
              onOpenSource={openNotesWithSource}
              allowLiveAi={allowLiveAi}
              localNotes={localNotes}
              initialTurns={
                initialChatTurns?.map((t) => ({
                  id: t.id,
                  role: t.role,
                  text: t.text,
                  mode: t.mode as TutorMode | undefined,
                })) ?? []
              }
              onTurnsChange={(turns) => onChatTurnsChange?.(turns)}
            />
          )}
          {!mainOverride && view === 'notes' && (
            <ZenoNotesFolders
              lang={resolvedLang}
              isSignedIn={resolvedSignedIn}
              globalSubject={globalSubject}
              onFoldersChange={setFolders}
            />
          )}
          {!mainOverride && view === 'whiteboard' && <ZenoWhiteboard lang={resolvedLang} globalSubject={globalSubject} />}
          {!mainOverride && view === 'quiz' && (
            <ZenoQuizzes lang={resolvedLang} globalSubject={globalSubject} isSignedIn={resolvedSignedIn} />
          )}
          {!mainOverride && view === 'plan' && (
            <ZenoStudyPlan lang={resolvedLang} isSignedIn={resolvedSignedIn} globalSubject={globalSubject} gradingScale={gradingScale} />
          )}
          {!mainOverride && view === 'focus' && <ZenoFocusTimer lang={resolvedLang} />}
          {!mainOverride && view === 'spickzettel' && (
            <div className="view active">
              <div className="view-wrap">
                <header className="page-header">
                  <h1 className="editorial-title">{t(resolvedLang, 'navSpick')}</h1>
                  <p className="page-desc">
                    {resolvedLang === 'de'
                      ? 'Öffne das A4-Blatt und lege Formeln aus deinen Fächern an.'
                      : 'Open the A4 sheet and collect formulas from your subjects.'}
                  </p>
                </header>
              </div>
            </div>
          )}
          {!mainOverride && view === 'settings' && (
            <ZenoSettings
              lang={resolvedLang}
              grade={resolvedGrade}
              onGradeChange={persistGrade}
              featureOverrides={featureOverrides}
              onFeatureOverridesChange={persistOverrides}
              widgets={widgets}
              onWidgetsChange={persistWidgets}
              themePref={themePref}
              onThemePrefChange={persistThemePref}
              sidebarMode={sidebarMode}
              onSidebarModeChange={persistSidebarMode}
              onLangChange={persistLang}
              isSignedIn={resolvedSignedIn}
              onClearChats={onClearChats}
            />
          )}
          {!mainOverride && (view === 'probelek' || view === 'teacherdna') && (
            <div className="view active">
              <div className="view-wrap">
                <header className="page-header">
                  <h1 className="editorial-title">{view === 'probelek' ? t(resolvedLang, 'navProbe') : t(resolvedLang, 'navTeacher')}</h1>
                </header>
              </div>
            </div>
          )}
        </main>
        <StudyPalFloatingDock lang={resolvedLang} view={view} />
      </div>
    </div>
  );
}
