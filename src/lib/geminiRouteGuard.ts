import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { verifyFirebaseIdToken } from './firebaseIdToken';

export type GeminiAuthedRequest = Request & { geminiUid?: string };

type FirebaseConfigLoader = () => { projectId?: string } | null;

type RateBucket = { count: number; resetAt: number };

const CONSENT_HEADER = 'x-lernheft-ai-consent';
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_WINDOW = 45;

const rateByUid = new Map<string, RateBucket>();
const rateByIp = new Map<string, RateBucket>();

function clientIp(req: Request): string {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.trim()) return xf.split(',')[0].trim();
  if (Array.isArray(xf) && xf[0]) return String(xf[0]).split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function takeToken(map: Map<string, RateBucket>, key: string, max: number): boolean {
  const now = Date.now();
  const bucket = map.get(key);
  if (!bucket || now >= bucket.resetAt) {
    map.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  return true;
}

function readBearer(req: Request): string | null {
  const raw = req.headers.authorization;
  if (typeof raw !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match?.[1]?.trim() || null;
}

/**
 * Protects every /api/gemini/* route: Firebase ID token, consent header, rate limits.
 */
export function createGeminiRouteGuard(loadFirebaseConfig: FirebaseConfigLoader): RequestHandler {
  return async (req: GeminiAuthedRequest, res: Response, next: NextFunction) => {
    const ip = clientIp(req);
    if (!takeToken(rateByIp, ip, RATE_MAX_PER_WINDOW * 2)) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many AI requests. Please wait a moment and try again.',
      });
      return;
    }

    const token = readBearer(req);
    if (!token) {
      res.status(401).json({
        error: 'AUTH_REQUIRED',
        message: 'Sign in required for live AI.',
      });
      return;
    }

    const cfg = loadFirebaseConfig();
    const projectId = typeof cfg?.projectId === 'string' ? cfg.projectId.trim() : '';
    if (!projectId) {
      res.status(503).json({
        error: 'AUTH_UNAVAILABLE',
        message: 'Sign-in verification is temporarily unavailable.',
      });
      return;
    }

    const verified = await verifyFirebaseIdToken(token, projectId);
    if (!verified) {
      res.status(401).json({
        error: 'AUTH_REQUIRED',
        message: 'Sign in required for live AI.',
      });
      return;
    }

    if (!takeToken(rateByUid, verified.uid, RATE_MAX_PER_WINDOW)) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many AI requests. Please wait a moment and try again.',
      });
      return;
    }

    const consent = String(req.headers[CONSENT_HEADER] || '')
      .trim()
      .toLowerCase();
    if (consent !== 'granted') {
      res.status(403).json({
        error: 'CONSENT_REQUIRED',
        message: 'Cloud AI consent is required (Art. 8 DSGVO).',
      });
      return;
    }

    req.geminiUid = verified.uid;
    next();
  };
}

/** Test helper: clear in-memory rate buckets. */
export function resetGeminiRateLimitsForTests(): void {
  rateByUid.clear();
  rateByIp.clear();
}
