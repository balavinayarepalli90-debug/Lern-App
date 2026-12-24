import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import { createGeminiRouteGuard, resetGeminiRateLimitsForTests } from '@/lib/geminiRouteGuard';

vi.mock('@/lib/firebaseIdToken', () => ({
  verifyFirebaseIdToken: vi.fn(async (token: string, projectId: string) => {
    if (token === 'good-token' && projectId === 'demo-project') {
      return { uid: 'user-1', email: 'student@example.com' };
    }
    return null;
  }),
}));

async function withServer(
  handlerSetup: (app: express.Express) => void,
  run: (base: string) => Promise<void>
) {
  const app = express();
  app.use(express.json());
  handlerSetup(app);
  const server = await new Promise<import('http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const { port } = server.address() as AddressInfo;
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

describe('geminiRouteGuard', () => {
  afterEach(() => {
    resetGeminiRateLimitsForTests();
    vi.clearAllMocks();
  });

  it('rejects anonymous POST without Bearer token', async () => {
    await withServer(
      (app) => {
        app.use(
          '/api/gemini',
          createGeminiRouteGuard(() => ({ projectId: 'demo-project' }))
        );
        app.post('/api/gemini/tutor', (_req, res) => {
          res.json({ ok: true });
        });
      },
      async (base) => {
        const res = await fetch(`${base}/api/gemini/tutor`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Lernheft-AI-Consent': 'granted',
          },
          body: '{}',
        });
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error).toBe('AUTH_REQUIRED');
      }
    );
  });

  it('rejects signed-in caller without consent header', async () => {
    await withServer(
      (app) => {
        app.use(
          '/api/gemini',
          createGeminiRouteGuard(() => ({ projectId: 'demo-project' }))
        );
        app.post('/api/gemini/tutor', (_req, res) => {
          res.json({ ok: true });
        });
      },
      async (base) => {
        const res = await fetch(`${base}/api/gemini/tutor`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer good-token',
          },
          body: '{}',
        });
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error).toBe('CONSENT_REQUIRED');
      }
    );
  });

  it('allows signed-in caller with consent header', async () => {
    await withServer(
      (app) => {
        app.use(
          '/api/gemini',
          createGeminiRouteGuard(() => ({ projectId: 'demo-project' }))
        );
        app.post('/api/gemini/tutor', (req, res) => {
          res.json({ ok: true, uid: (req as { geminiUid?: string }).geminiUid });
        });
      },
      async (base) => {
        const res = await fetch(`${base}/api/gemini/tutor`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer good-token',
            'X-Lernheft-AI-Consent': 'granted',
          },
          body: '{}',
        });
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.uid).toBe('user-1');
      }
    );
  });

  it('rejects invalid Bearer token', async () => {
    await withServer(
      (app) => {
        app.use(
          '/api/gemini',
          createGeminiRouteGuard(() => ({ projectId: 'demo-project' }))
        );
        app.post('/api/gemini/scan', (_req, res) => {
          res.json({ ok: true });
        });
      },
      async (base) => {
        const res = await fetch(`${base}/api/gemini/scan`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer bad-token',
            'X-Lernheft-AI-Consent': 'granted',
          },
          body: '{}',
        });
        expect(res.status).toBe(401);
      }
    );
  });
});
