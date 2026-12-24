/**
 * Verify Firebase Auth ID tokens with Google's published JWKS (no Admin SDK).
 * Used only on the server for /api/gemini/* caller checks.
 */

type JwtHeader = { alg?: string; kid?: string; typ?: string };
type FirebaseIdClaims = {
  iss?: string;
  aud?: string;
  sub?: string;
  user_id?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  email?: string;
};

export type VerifiedFirebaseUser = {
  uid: string;
  email?: string;
};

const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const JWKS_TTL_MS = 60 * 60 * 1000;

let cachedJwks: { keys: JsonWebKey[]; fetchedAt: number } | null = null;

function b64urlToUint8Array(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  const binary = Buffer.from(padded + pad, 'base64');
  return new Uint8Array(binary);
}

function decodeJwtPart<T>(part: string): T | null {
  try {
    const json = Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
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

function findKey(keys: JsonWebKey[], kid: string | undefined): JsonWebKey | null {
  if (!kid) return null;
  return keys.find((k) => (k as { kid?: string }).kid === kid) ?? null;
}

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
  if (payload.iss !== expectedIss) return null;
  if (payload.aud !== projectId) return null;
  const uid = typeof payload.sub === 'string' && payload.sub ? payload.sub : payload.user_id;
  if (!uid || typeof uid !== 'string') return null;
  if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now() - 60_000) return null;
  if (typeof payload.iat === 'number' && payload.iat * 1000 > Date.now() + 60_000) return null;

  let keys = await loadJwks(false).catch(() => [] as JsonWebKey[]);
  let jwk = findKey(keys, header.kid);
  if (!jwk) {
    keys = await loadJwks(true).catch(() => [] as JsonWebKey[]);
    jwk = findKey(keys, header.kid);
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
    const signatureBytes = b64urlToUint8Array(parts[2]);
    const signature = signatureBytes.buffer.slice(
      signatureBytes.byteOffset,
      signatureBytes.byteOffset + signatureBytes.byteLength
    ) as ArrayBuffer;
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, data);
    if (!ok) return null;
    return {
      uid,
      email: typeof payload.email === 'string' ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}
