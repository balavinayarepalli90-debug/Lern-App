import { defineSecret } from 'firebase-functions/params';

/**
 * Secret injected at runtime from Google Cloud Secret Manager.
 * Set with: firebase functions:secrets:set GEMINI_API_KEY
 */
export const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');

export const REGION = process.env.FUNCTION_REGION || 'europe-west1';

export const ALLOWED_ORIGINS: ReadonlySet<string> = new Set([
  'https://zeno-study-host.web.app',
  'https://zeno-study-host.firebaseapp.com',
  'http://localhost:5173',
  'http://localhost:3000',
]);

export const MODELS = {
  text: process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash',
  tts: process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts',
  transcribe: process.env.GEMINI_TRANSCRIBE_MODEL || 'gemini-2.5-flash',
};

export const LIMITS = {
  maxJsonBodyBytes: '18mb',
  maxPromptChars: 4000,
  maxSourcesChars: 6000,
  maxWordChars: 120,
  rateWindowMs: 60_000,
  rateMaxPerUid: Number(process.env.RATE_LIMIT_PER_UID) || 30,
  rateMaxPerIp: Number(process.env.RATE_LIMIT_PER_IP) || 60,
  textTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 25_000,
  mediaTimeoutMs: Number(process.env.GEMINI_MEDIA_TIMEOUT_MS) || 45_000,
};

export const ALLOWED_IMAGE_MIMES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

export const ALLOWED_AUDIO_MIMES: ReadonlySet<string> = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
]);

/**
 * When true, all AI routes require a valid Firebase Auth ID token
 * in the Authorization: Bearer <token> header.
 * Safe default is "true" for production. Set REQUIRE_AUTH=false only
 * for controlled guest testing or initial smoke checks.
 */
export function isAuthRequired(): boolean {
  const raw = String(process.env.REQUIRE_AUTH ?? 'true').trim().toLowerCase();
  return raw !== 'false' && raw !== '0' && raw !== 'no';
}

/**
 * When true, AI routes require x-lernheft-ai-consent to be "granted" or "1".
 * Default is "true" to respect Art. 8 DSGVO consent flows.
 */
export function isConsentRequired(): boolean {
  const raw = String(process.env.REQUIRE_CONSENT ?? 'true').trim().toLowerCase();
  return raw !== 'false' && raw !== '0' && raw !== 'no';
}

export interface PublicFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

/**
 * Reads public Firebase client configuration strictly from safe server
 * environment variables. Never returns secrets or hardcoded credentials.
 */
export function getPublicFirebaseConfig(): PublicFirebaseConfig | null {
  let runtimeProjectId = '';
  let runtimeStorageBucket = '';
  try {
    if (process.env.FIREBASE_CONFIG) {
      const parsed = JSON.parse(process.env.FIREBASE_CONFIG) as Record<string, unknown>;
      if (typeof parsed.projectId === 'string') runtimeProjectId = parsed.projectId;
      if (typeof parsed.storageBucket === 'string') runtimeStorageBucket = parsed.storageBucket;
    }
  } catch {
    // Ignore malformed FIREBASE_CONFIG
  }

  const apiKey = (process.env.FIREBASE_WEB_API_KEY || '').trim();
  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || runtimeProjectId).trim();
  const authDomain = (
    process.env.FIREBASE_AUTH_DOMAIN ||
    (projectId ? `${projectId}.firebaseapp.com` : '')
  ).trim();

  if (!apiKey || !projectId || !authDomain) {
    return null;
  }

  const cfg: PublicFirebaseConfig = {
    apiKey,
    authDomain,
    projectId,
  };

  const storageBucket = (process.env.FIREBASE_STORAGE_BUCKET || runtimeStorageBucket).trim();
  const messagingSenderId = (process.env.FIREBASE_MESSAGING_SENDER_ID || '').trim();
  const appId = (process.env.FIREBASE_APP_ID || '').trim();
  const firestoreDatabaseId = (process.env.FIREBASE_FIRESTORE_DATABASE_ID || '').trim();

  if (storageBucket) cfg.storageBucket = storageBucket;
  if (messagingSenderId) cfg.messagingSenderId = messagingSenderId;
  if (appId) cfg.appId = appId;
  if (firestoreDatabaseId) cfg.firestoreDatabaseId = firestoreDatabaseId;

  return cfg;
}

export function getFirebaseProjectId(): string {
  const cfg = getPublicFirebaseConfig();
  if (cfg?.projectId) return cfg.projectId;
  return (process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || '').trim();
}
