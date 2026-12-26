import type { JsonWebKey } from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import {
  ALLOWED_ORIGINS,
  LIMITS,
  getFirebaseProjectId,
  isAuthRequired,
  isConsentRequired,
} from './config';

export interface AuthedRequest extends Request {
  zenoUid?: string;
  zenoEmail?: string;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

interface JwtHeader {
  alg?: string;
  kid?: string;
}

interface FirebaseIdClaims {
  iss?: string;
  aud?: string;
  sub?: string;
  user_id?: string;
  exp?: number;
  iat?: number;
  email?: string;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
}

const JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const JWKS_TTL_MS = 60 * 60 * 1000;
const CONSENT_HEADER = 'x-lernheft-ai-consent';

const rateByIp = new Map<string, RateBucket>();
const rateByUid = new Map<string, RateBucket>();
let cachedJwks: { keys: JsonWebKey[]; fetchedAt: number } | null = null;

function clientIp(req: Request): string {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.trim()) {
    return xf.split(',')[0].trim();
  }
  if (Array.isArray(xf) && xf[0]) {
    return String(xf[0]).split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function pruneIfLarge(map: Map<string, RateBucket>): void {
  if (map.size < 2000) return;
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if (now >= v.resetAt) map.delete(k);
  }
}

function takeToken(
  map: Map<string, RateBucket>,
  key: string,
  max: number
): { allowed: boolean; retryAfterSec: number } {
  pruneIfLarge(map);
  const now = Date.now();
  const bucket = map.get(key);
  if (!bucket || now >= bucket.resetAt) {
    map.set(key, { count: 1, resetAt: now + LIMITS.rateWindowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (bucket.count >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function decodeJwtPart<T>(part: string): T | null {
  try {
    const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    const json = Buffer.from(normalized + pad, 'base64').toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

function b64urlToArrayBuffer(input: string): ArrayBuffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const buf = Buffer.from(normalized + pad, 'base64');
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

async function loadJwks(force = false): Promise<JsonWebKey[]> {
  if (!force && cachedJwks && Date.now() - cachedJwks.fetchedAt < JWKS_TTL_MS) {
    return cachedJwks.keys;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const res = await fetch(JWKS_URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`JWKS_HTTP_${res.status}`);
    const body = (await res.json()) as { keys?: JsonWebKey[] };
    const keys = Array.isArray(body.keys) ? body.keys : [];
    cachedJwks = { keys, fetchedAt: Date.now() };
    return keys;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Verifies a Firebase Auth ID token using Google's published JWKS.
 */
export async function verifyFirebaseIdToken(
  idToken: string,
  projectId: string
): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || !projectId) return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  const header = decodeJwtPart<JwtHeader>(parts[0]);
  const payload = decodeJwtPart<FirebaseIdClaims>(parts[1]);
  if (!header || !payload) return null;
  if (header.alg !== 'RS256') return null;

  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (payload.iss !== expectedIss || payload.aud !== projectId) return null;

  const uid = typeof payload.sub === 'string' && payload.sub ? payload.sub : payload.user_id;
  if (!uid || typeof uid !== 'string') return null;

  const nowMs = Date.now();
  if (typeof payload.exp !== 'number' || payload.exp * 1000 < nowMs - 60_000) return null;
  if (typeof payload.iat === 'number' && payload.iat * 1000 > nowMs + 60_000) return null;

  let keys = await loadJwks(false).catch(() => [] as JsonWebKey[]);
  let jwk = keys.find((k) => (k as { kid?: string }).kid === header.kid) ?? null;
  if (!jwk) {
    keys = await loadJwks(true).catch(() => [] as JsonWebKey[]);
    jwk = keys.find((k) => (k as { kid?: string }).kid === header.kid) ?? null;
  }
  if (!jwk) return null;

  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = b64urlToArrayBuffer(parts[2]);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, data);
    if (!valid) return null;
    return {
      uid,
      email: typeof payload.email === 'string' ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}

function readBearerToken(req: Request): string | null {
  const raw = req.headers.authorization;
  if (typeof raw !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match?.[1]?.trim() || null;
}

/**
 * Strict CORS middleware honoring only explicitly allowlisted origins.
 * Same-origin requests without an Origin header are allowed through.
 */
export function strictCors(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');

  if (typeof origin === 'string' && origin.length > 0) {
    if (!ALLOWED_ORIGINS.has(origin)) {
      res.status(403).json({
        ok: false,
        error: 'CORS_FORBIDDEN',
        message: 'Origin is not allowed by CORS policy.',
      });
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, x-lernheft-ai-consent'
    );
    res.setHeader('Access-Control-Max-Age', '600');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

/**
 * Adds basic API security headers.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
}

/**
 * Lightweight per-IP rate limiter for non-AI endpoints.
 */
export function publicRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = clientIp(req);
  const check = takeToken(rateByIp, `pub:${ip}`, LIMITS.rateMaxPerIp * 2);
  if (!check.allowed) {
    res.setHeader('Retry-After', String(check.retryAfterSec));
    res.status(429).json({
      ok: false,
      error: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a moment and try again.',
    });
    return;
  }
  next();
}

/**
 * Guard for AI endpoints: per-IP limit, optional Firebase ID token check
 * (controlled by REQUIRE_AUTH env var), per-UID limit, and consent check.
 * Accepts both "granted" (src/) and "1" (companion/zeno-core.js) consent values.
 */
export async function aiRouteGuard(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const ip = clientIp(req);
  const ipCheck = takeToken(rateByIp, ip, LIMITS.rateMaxPerIp);
  if (!ipCheck.allowed) {
    res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
    res.status(429).json({
      ok: false,
      error: 'RATE_LIMITED',
      message: 'Too many AI requests from this IP. Please wait and try again.',
    });
    return;
  }

  const token = readBearerToken(req);
  const requireAuth = isAuthRequired();

  if (token) {
    const projectId = getFirebaseProjectId();
    if (!projectId) {
      if (requireAuth) {
        res.status(503).json({
          ok: false,
          error: 'AUTH_UNAVAILABLE',
          message: 'Firebase project ID is not configured for token verification.',
        });
        return;
      }
    } else {
      const verified = await verifyFirebaseIdToken(token, projectId);
      if (!verified) {
        if (requireAuth) {
          res.status(401).json({
            ok: false,
            error: 'AUTH_REQUIRED',
            message: 'Invalid or expired Firebase ID token.',
          });
          return;
        }
      } else {
        req.zenoUid = verified.uid;
        req.zenoEmail = verified.email;
      }
    }
  } else if (requireAuth) {
    res.status(401).json({
      ok: false,
      error: 'AUTH_REQUIRED',
      message: 'Sign in required for live AI.',
    });
    return;
  }

  if (req.zenoUid) {
    const uidCheck = takeToken(rateByUid, req.zenoUid, LIMITS.rateMaxPerUid);
    if (!uidCheck.allowed) {
      res.setHeader('Retry-After', String(uidCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'RATE_LIMITED',
        message: 'Too many AI requests for this account. Please wait and try again.',
      });
      return;
    }
  }

  if (isConsentRequired()) {
    const consent = String(req.headers[CONSENT_HEADER] || '')
      .trim()
      .toLowerCase();
    if (consent !== 'granted' && consent !== '1') {
      res.status(403).json({
        ok: false,
        error: 'CONSENT_REQUIRED',
        message: 'Cloud AI consent header is required (Art. 8 DSGVO).',
      });
      return;
    }
  }

  next();
}
