import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type { AppState, CountryCode, LanguageMode, SubjectHub } from '../types/study';
import { mapFirebaseAuthError, isEmbeddedIframe, type FriendlyAuthError } from './authErrors';

export { isEmbeddedIframe };

export interface FirebaseWebConfig {
  apiKey: string;
  appId: string;
  authDomain: string;
  messagingSenderId: string;
  projectId: string;
  storageBucket?: string;
  firestoreDatabaseId: string;
}

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

export type CloudSyncStatus = 'guest' | 'connecting' | 'synced' | 'syncing' | 'error';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{ providerId?: string | null; email?: string | null }>;
  };
}

let cachedConfigPromise: Promise<FirebaseWebConfig | null> | null = null;
let firebaseInstances: {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  databaseId: string;
} | null = null;

async function fetchFirebaseConfig(): Promise<FirebaseWebConfig | null> {
  if (typeof window === 'undefined') return null;
  if (!cachedConfigPromise) {
    cachedConfigPromise = fetch('/api/firebase-config', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as Partial<FirebaseWebConfig>;
        if (!json.apiKey || !json.projectId || !json.authDomain || !json.appId) return null;
        return {
          apiKey: json.apiKey,
          appId: json.appId,
          authDomain: json.authDomain,
          messagingSenderId: json.messagingSenderId || '',
          projectId: json.projectId,
          storageBucket: json.storageBucket,
          firestoreDatabaseId: json.firestoreDatabaseId || 'lernheft-db',
        };
      })
      .catch(() => null);
  }
  return cachedConfigPromise;
}

async function getFirebaseServices() {
  if (firebaseInstances) return firebaseInstances;
  const cfg = await fetchFirebaseConfig();
  if (!cfg) return null;
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = getFirestore(app, cfg.firestoreDatabaseId);
  firebaseInstances = { app, auth, db, databaseId: cfg.firestoreDatabaseId };
  return firebaseInstances;
}

/** Firebase ID token for server-verified /api/gemini/* calls. Null when signed out. */
export async function getFirebaseIdToken(): Promise<string | null> {
  const services = await getFirebaseServices();
  const user = services?.auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

function handleFirestoreError(
  auth: Auth,
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId ?? null,
          email: p.email ?? null,
        })) ?? [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return code === 'permission-denied' || /insufficient permissions|permission-denied/i.test(msg);
}

function isNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return msg.includes('not-found') || msg.includes('No document to update');
}

function toCloudUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}): CloudUserProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email || 'Account',
    email: user.email || '',
    photoURL: user.photoURL || '',
  };
}

export type AuthActionResult =
  | { ok: true; user: CloudUserProfile }
  | { ok: false; error: FriendlyAuthError };

export async function signInWithGooglePopup(isDe: boolean): Promise<AuthActionResult> {
  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
      window.location.replace(url.toString());
      return {
        ok: false,
        error: {
          code: 'redirecting-localhost',
          needsBrowserFallback: false,
          message: isDe
            ? 'Weiterleitung auf localhost für die Anmeldung…'
            : 'Switching to localhost for sign-in…',
        },
      };
    }
  }

  const services = await getFirebaseServices();
  if (!services) {
    return {
      ok: false,
      error: mapFirebaseAuthError({ code: 'auth/network-request-failed' }, isDe),
    };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(services.auth, provider);
    return { ok: true, user: toCloudUserProfile(cred.user) };
  } catch (err) {
    return { ok: false, error: mapFirebaseAuthError(err, isDe) };
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
  isDe: boolean
): Promise<AuthActionResult> {
  const services = await getFirebaseServices();
  if (!services) {
    return {
      ok: false,
      error: mapFirebaseAuthError({ code: 'auth/network-request-failed' }, isDe),
    };
  }

  try {
    const cred = await signInWithEmailAndPassword(services.auth, email.trim(), password);
    return { ok: true, user: toCloudUserProfile(cred.user) };
  } catch (err) {
    return { ok: false, error: mapFirebaseAuthError(err, isDe) };
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
  isDe: boolean
): Promise<AuthActionResult> {
  const services = await getFirebaseServices();
  if (!services) {
    return {
      ok: false,
      error: mapFirebaseAuthError({ code: 'auth/network-request-failed' }, isDe),
    };
  }

  try {
    const cred = await createUserWithEmailAndPassword(services.auth, email.trim(), password);
    const trimmedName = displayName.trim().slice(0, 80);
    if (trimmedName) {
      await updateProfile(cred.user, { displayName: trimmedName }).catch(() => undefined);
    }
    return {
      ok: true,
      user: {
        uid: cred.user.uid,
        displayName: trimmedName || cred.user.email || 'Account',
        email: cred.user.email || email.trim(),
        photoURL: cred.user.photoURL || '',
      },
    };
  } catch (err) {
    return { ok: false, error: mapFirebaseAuthError(err, isDe) };
  }
}

// --- Firestore schema helpers (must match firestore.rules 9153aeb9-fa54-4854-9b6b-c75099f3c3b0) ---
const VALID_COUNTRIES = new Set<CountryCode>(['DE', 'US', 'UK', 'FR', 'CH', 'IN']);
const VALID_LANGS = new Set<LanguageMode>(['en_de', 'de_only']);
const VALID_THEMES = new Set<'light' | 'dark'>(['light', 'dark']);
const HEX_RE = /^#[0-9a-fA-F]{3,8}$/;
const MAX_PAYLOAD_BYTES = 200_000;
const TIMETABLE_KEY = 'lernheft_timetable_tasks_v1';
const SPICKZETTEL_KEY = 'lernheft_spickzettel_bullets_v1';

function clipStr(v: unknown, max: number, fallback = ''): string {
  const s = typeof v === 'string' ? v : fallback;
  return s.length > max ? s.slice(0, max) : s;
}

function nonEmptyClip(v: unknown, max: number, fallback: string): string {
  const s = clipStr(v, max, fallback).trim();
  return s.length > 0 ? s : fallback.slice(0, max);
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

function serializePayload(data: unknown): string {
  try {
    const raw = JSON.stringify(data);
    if (raw.length <= MAX_PAYLOAD_BYTES) return raw;
    const stripped = JSON.stringify(data, (k, val) => {
      if (k === 'previewImageDataUrl' || k === 'imageDataUrl' || k === 'dataUrl') return undefined;
      return val;
    });
    return stripped.length <= MAX_PAYLOAD_BYTES
      ? stripped
      : JSON.stringify({ truncated: true, notice: 'Payload exceeded 200 KB cloud sync cap' });
  } catch {
    return '{}';
  }
}

export function buildCloudUserProfileDoc(uid: string, state: AppState, theme: 'light' | 'dark') {
  const country = VALID_COUNTRIES.has(state.userProfile.country) ? state.userProfile.country : 'DE';
  const languageMode = VALID_LANGS.has(state.languageMode) ? state.languageMode : 'en_de';
  const safeTheme = VALID_THEMES.has(theme) ? theme : 'light';
  return {
    uid: nonEmptyClip(uid, 128, 'unknown'),
    displayName: clipStr(state.userProfile.name, 100, ''),
    country,
    classGrade: Math.round(clampNum(state.userProfile.classGrade, 1, 13, 8)),
    languageMode,
    theme: safeTheme,
    activeSubjectId: nonEmptyClip(state.activeSubjectId, 64, 'biology'),
    useOberstufePoints: Boolean(state.userProfile.useOberstufePoints),
    useUkALevel: Boolean(state.userProfile.useUkALevel),
    streakDays: Math.round(clampNum(state.streakDays, 0, 10_000, 0)),
    streakFreezeActive: Boolean(state.streakFreezeActive),
  };
}

export function buildCloudSubjectDoc(uid: string, subject: SubjectHub) {
  const subjectId = nonEmptyClip(subject.id, 64, 'subject');
  const slim = {
    ...subject,
    sources: (subject.sources ?? []).map((s) => ({ ...s, previewImageDataUrl: undefined })),
  };
  const accent =
    typeof subject.accentColor === 'string' &&
    subject.accentColor.trim().length >= 4 &&
    subject.accentColor.trim().length <= 24 &&
    HEX_RE.test(subject.accentColor.trim())
      ? subject.accentColor.trim()
      : '#3B5B7A';

  return {
    ownerId: nonEmptyClip(uid, 128, 'unknown'),
    subjectId,
    name: nonEmptyClip(subject.name, 80, subjectId),
    germanName: nonEmptyClip(subject.germanName, 80, subject.name || subjectId),
    unitName: nonEmptyClip(subject.unitName, 200, subject.name || 'Unit'),
    accentColor: accent,
    upcomingLekDate: clipStr(subject.upcomingLekDate, 32, ''),
    payloadJson: serializePayload(slim),
  };
}

export function buildCloudWorkspaceDoc(
  uid: string,
  kind: 'inbox' | 'tutor_history' | 'timetable_tasks' | 'spickzettel' | 'preferences',
  data: unknown
) {
  return {
    ownerId: nonEmptyClip(uid, 128, 'unknown'),
    kind,
    payloadJson: serializePayload(data),
  };
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function fingerprint(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

const existingDocs = new Set<string>();
const lastHashes = new Map<string, string>();
let activeUnsubscribers: Unsubscribe[] = [];

function clearSyncCache(): void {
  existingDocs.clear();
  lastHashes.clear();
}

export function teardownCloudListeners(): void {
  activeUnsubscribers.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore teardown errors
    }
  });
  activeUnsubscribers = [];
}

async function upsertDoc(
  auth: Auth,
  db: Firestore,
  path: string,
  data: Record<string, unknown>
): Promise<void> {
  if (!auth.currentUser) return;
  const hash = fingerprint(data);
  if (existingDocs.has(path) && lastHashes.get(path) === hash) return;

  const ref = doc(db, path);
  const now = serverTimestamp();

  if (existingDocs.has(path)) {
    try {
      await updateDoc(ref, { ...data, updatedAt: now });
      lastHashes.set(path, hash);
      return;
    } catch (err) {
      if (!isNotFoundError(err)) {
        if (!auth.currentUser && isPermissionDeniedError(err)) return;
        throw handleFirestoreError(auth, err, OperationType.UPDATE, path);
      }
      existingDocs.delete(path);
    }
  }

  try {
    await setDoc(ref, { ...data, createdAt: now, updatedAt: now });
    existingDocs.add(path);
    lastHashes.set(path, hash);
  } catch (err) {
    if (!auth.currentUser && isPermissionDeniedError(err)) return;
    throw handleFirestoreError(auth, err, OperationType.CREATE, path);
  }
}

export async function syncWorkspaceToCloud(
  uid: string,
  state: AppState,
  theme: 'light' | 'dark'
): Promise<string | null> {
  const services = await getFirebaseServices();
  if (!services || !services.auth.currentUser || services.auth.currentUser.uid !== uid) {
    return null;
  }

  await upsertDoc(
    services.auth,
    services.db,
    `users/${uid}`,
    buildCloudUserProfileDoc(uid, state, theme)
  );

  for (const subject of state.subjects ?? []) {
    if (!services.auth.currentUser) return null;
    const subjDoc = buildCloudSubjectDoc(uid, subject);
    await upsertDoc(services.auth, services.db, `users/${uid}/notebooks/${subjDoc.subjectId}`, subjDoc);
  }

  const workspaceEntries: Array<
    ['inbox' | 'tutor_history' | 'timetable_tasks' | 'spickzettel' | 'preferences', unknown]
  > = [
    ['inbox', state.inboxItems ?? []],
    ['tutor_history', state.tutorHistoryBySubject ?? {}],
    ['timetable_tasks', readLocalJson(TIMETABLE_KEY, [])],
    ['spickzettel', readLocalJson(SPICKZETTEL_KEY, {})],
    [
      'preferences',
      {
        accessibility: state.accessibility,
        complexityOverride: state.complexityOverride,
        energyLevel: state.energyLevel,
        lernzettelLock: state.lernzettelLock,
        homeworkEstimates: state.homeworkEstimates ?? [],
        userProfileCurrentGrades: state.userProfile.currentGrades ?? [],
      },
    ],
  ];

  for (const [kind, payload] of workspaceEntries) {
    if (!services.auth.currentUser) return null;
    const wDoc = buildCloudWorkspaceDoc(uid, kind, payload);
    await upsertDoc(services.auth, services.db, `users/${uid}/workspaceDocs/${kind}`, wDoc);
  }

  return new Date().toISOString();
}

export async function deleteCloudWorkspace(uid: string, subjectIds: string[]): Promise<void> {
  const services = await getFirebaseServices();
  if (!services || !services.auth.currentUser || services.auth.currentUser.uid !== uid) return;

  const kinds = ['inbox', 'tutor_history', 'timetable_tasks', 'spickzettel', 'preferences'];
  for (const subjectId of subjectIds) {
    const path = `users/${uid}/notebooks/${subjectId}`;
    try {
      await deleteDoc(doc(services.db, path));
    } catch (err) {
      throw handleFirestoreError(services.auth, err, OperationType.DELETE, path);
    }
  }
  for (const kind of kinds) {
    const path = `users/${uid}/workspaceDocs/${kind}`;
    try {
      await deleteDoc(doc(services.db, path));
    } catch (err) {
      throw handleFirestoreError(services.auth, err, OperationType.DELETE, path);
    }
  }
  const profilePath = `users/${uid}`;
  try {
    await deleteDoc(doc(services.db, profilePath));
  } catch (err) {
    throw handleFirestoreError(services.auth, err, OperationType.DELETE, profilePath);
  }
  clearSyncCache();
}

export async function signOutCloud(beforeSignOutCleanup?: () => void): Promise<void> {
  // Always cancel timers and detach snapshot listeners BEFORE revoking auth
  beforeSignOutCleanup?.();
  teardownCloudListeners();
  clearSyncCache();

  const services = await getFirebaseServices();
  if (!services) return;
  await firebaseSignOut(services.auth);
}

export interface CloudRemoteHydration {
  profile?: ReturnType<typeof buildCloudUserProfileDoc>;
  notebooks?: SubjectHub[];
  workspaceDocs?: Record<string, unknown>;
}

export interface CloudSubscriptionCallbacks {
  isDe: () => boolean;
  onAuthReady: () => void;
  onAuthUserChange: (user: CloudUserProfile | null) => void;
  onStatusChange: (status: CloudSyncStatus, message: string | null) => void;
  onSyncedAt: (iso: string) => void;
  onFirstCloudUploadNeeded: (uid: string) => void;
  onRemoteHydrate: (payload: CloudRemoteHydration) => void;
}

export function subscribeCloudWorkspace(callbacks: CloudSubscriptionCallbacks): () => void {
  let cancelled = false;
  let unsubAuth: Unsubscribe | null = null;
  let authReadySent = false;

  const markReady = () => {
    if (!authReadySent && !cancelled) {
      authReadySent = true;
      callbacks.onAuthReady();
    }
  };

  void getFirebaseServices().then((services) => {
    if (cancelled) return;
    if (!services) {
      callbacks.onAuthUserChange(null);
      callbacks.onStatusChange('guest', null);
      markReady();
      return;
    }

    const { auth, db } = services;
    unsubAuth = onAuthStateChanged(auth, (user) => {
      if (cancelled) return;

      // Always detach previous listeners and clear cache on any auth transition
      teardownCloudListeners();
      clearSyncCache();

      if (!user) {
        callbacks.onAuthUserChange(null);
        callbacks.onStatusChange('guest', null);
        markReady();
        return;
      }

      callbacks.onAuthUserChange(toCloudUserProfile(user));
      callbacks.onStatusChange('connecting', null);
      markReady();

      const profilePath = `users/${user.uid}`;
      let firstUploadTriggered = false;

      getDoc(doc(db, profilePath))
        .then((snap) => {
          if (snap.exists()) existingDocs.add(profilePath);
        })
        .catch((err) => {
          if (cancelled || !auth.currentUser) return;
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.toLowerCase().includes('the client is offline')) {
            callbacks.onStatusChange(
              'error',
              callbacks.isDe()
                ? 'Keine Verbindung zur Cloud-Sicherung. Deine Änderungen bleiben lokal gespeichert.'
                : 'Cloud backup is offline right now. Your changes stay saved locally.'
            );
          }
        });

      const unsubProfile = onSnapshot(
        doc(db, profilePath),
        (snap) => {
          if (cancelled || !auth.currentUser) return;
          if (!snap.exists()) {
            if (!firstUploadTriggered) {
              firstUploadTriggered = true;
              callbacks.onFirstCloudUploadNeeded(user.uid);
            }
            return;
          }
          firstUploadTriggered = true;
          existingDocs.add(profilePath);
          const data = snap.data();
          const profile = {
            uid: user.uid,
            displayName: clipStr(data.displayName, 100, ''),
            country: VALID_COUNTRIES.has(data.country as CountryCode)
              ? (data.country as CountryCode)
              : ('DE' as CountryCode),
            classGrade: Math.round(clampNum(data.classGrade, 1, 13, 8)),
            languageMode: VALID_LANGS.has(data.languageMode as LanguageMode)
              ? (data.languageMode as LanguageMode)
              : ('en_de' as LanguageMode),
            theme: VALID_THEMES.has(data.theme as 'light' | 'dark')
              ? (data.theme as 'light' | 'dark')
              : ('light' as 'light' | 'dark'),
            activeSubjectId: nonEmptyClip(data.activeSubjectId, 64, 'biology'),
            useOberstufePoints: Boolean(data.useOberstufePoints),
            useUkALevel: Boolean(data.useUkALevel),
            streakDays: Math.round(clampNum(data.streakDays, 0, 10_000, 0)),
            streakFreezeActive: Boolean(data.streakFreezeActive),
          };
          lastHashes.set(profilePath, fingerprint(profile));
          callbacks.onRemoteHydrate({ profile });
          callbacks.onStatusChange('synced', null);
          callbacks.onSyncedAt(new Date().toISOString());
        },
        (err) => {
          if (cancelled || (!auth.currentUser && isPermissionDeniedError(err))) return;
          handleFirestoreError(auth, err, OperationType.GET, profilePath);
          callbacks.onStatusChange(
            'error',
            callbacks.isDe()
              ? 'Cloud-Sicherung konnte gerade nicht geladen werden. Lokale Notizen sind sicher.'
              : 'Could not refresh your cloud backup right now. Your local notes are safe.'
          );
        }
      );

      const notebooksPath = `users/${user.uid}/notebooks`;
      const unsubNotebooks = onSnapshot(
        collection(db, notebooksPath),
        (snap) => {
          if (cancelled || !auth.currentUser) return;
          const notebooks: SubjectHub[] = [];
          snap.forEach((docSnap) => {
            const p = `${notebooksPath}/${docSnap.id}`;
            existingDocs.add(p);
            const data = docSnap.data();
            if (typeof data.payloadJson === 'string') {
              lastHashes.set(
                p,
                fingerprint({
                  ownerId: data.ownerId,
                  subjectId: data.subjectId,
                  name: data.name,
                  germanName: data.germanName,
                  unitName: data.unitName,
                  accentColor: data.accentColor,
                  upcomingLekDate: data.upcomingLekDate,
                  payloadJson: data.payloadJson,
                })
              );
              try {
                const parsed = JSON.parse(data.payloadJson);
                if (parsed && typeof parsed.id === 'string' && !('truncated' in parsed)) {
                  notebooks.push(parsed as SubjectHub);
                }
              } catch {
                // Skip invalid doc JSON
              }
            }
          });
          if (notebooks.length > 0) {
            callbacks.onRemoteHydrate({ notebooks });
            callbacks.onSyncedAt(new Date().toISOString());
          }
        },
        (err) => {
          if (cancelled || (!auth.currentUser && isPermissionDeniedError(err))) return;
          handleFirestoreError(auth, err, OperationType.LIST, notebooksPath);
          callbacks.onStatusChange(
            'error',
            callbacks.isDe()
              ? 'Notizbücher konnten nicht synchronisiert werden.'
              : 'Could not sync your notebooks right now.'
          );
        }
      );

      const workspacePath = `users/${user.uid}/workspaceDocs`;
      const unsubWorkspace = onSnapshot(
        collection(db, workspacePath),
        (snap) => {
          if (cancelled || !auth.currentUser) return;
          const docs: Record<string, unknown> = {};
          snap.forEach((docSnap) => {
            const p = `${workspacePath}/${docSnap.id}`;
            existingDocs.add(p);
            const data = docSnap.data();
            if (typeof data.payloadJson === 'string' && typeof data.kind === 'string') {
              lastHashes.set(
                p,
                fingerprint({
                  ownerId: data.ownerId,
                  kind: data.kind,
                  payloadJson: data.payloadJson,
                })
              );
              try {
                const parsed = JSON.parse(data.payloadJson);
                docs[data.kind] = parsed;
                if (data.kind === 'timetable_tasks') writeLocalJson(TIMETABLE_KEY, parsed);
                if (data.kind === 'spickzettel') writeLocalJson(SPICKZETTEL_KEY, parsed);
              } catch {
                // Skip invalid doc JSON
              }
            }
          });
          if (Object.keys(docs).length > 0) {
            callbacks.onRemoteHydrate({ workspaceDocs: docs });
            callbacks.onSyncedAt(new Date().toISOString());
          }
        },
        (err) => {
          if (cancelled || (!auth.currentUser && isPermissionDeniedError(err))) return;
          handleFirestoreError(auth, err, OperationType.LIST, workspacePath);
          callbacks.onStatusChange(
            'error',
            callbacks.isDe()
              ? 'Einstellungen konnten nicht synchronisiert werden.'
              : 'Could not sync your settings right now.'
          );
        }
      );

      activeUnsubscribers = [unsubProfile, unsubNotebooks, unsubWorkspace];
    });
  });

  return () => {
    cancelled = true;
    teardownCloudListeners();
    unsubAuth?.();
    unsubAuth = null;
  };
}
