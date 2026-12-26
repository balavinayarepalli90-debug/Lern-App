import express from 'express';
import { onRequest } from 'firebase-functions/v2/https';
import {
  GEMINI_API_KEY,
  LIMITS,
  REGION,
  getPublicFirebaseConfig,
} from './config';
import { isGeminiConfigured } from './gemini';
import {
  aiRouteGuard,
  publicRateLimit,
  securityHeaders,
  strictCors,
} from './security';
import { handleTutor } from './tutor';
import {
  handleAnalyzeTeacherDna,
  handleAskNotes,
  handleCrossCheck,
  handleDefine,
  handleEncyclopediaSearch,
  handleFreshVariation,
  handleGenerateExam,
  handleGrade,
  handlePodcastAudio,
  handleScan,
  handleSortInbox,
  handleStudyAssist,
  handleTranscribe,
} from './routes';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(securityHeaders);
app.use(strictCors);
app.use(express.json({ limit: LIMITS.maxJsonBodyBytes }));

// Health check (unauthenticated, rate-limited)
app.get('/api/health', publicRateLimit, (_req, res) => {
  res.json({
    ok: true,
    service: 'zeno-api',
    timestamp: new Date().toISOString(),
    configured: isGeminiConfigured(),
  });
});

// Public Firebase Web SDK config loaded strictly from safe env vars
app.get('/api/firebase-config', publicRateLimit, (_req, res) => {
  const cfg = getPublicFirebaseConfig();
  if (!cfg) {
    res.status(503).json({
      ok: false,
      error: 'FIREBASE_CONFIG_MISSING',
      message: 'Public Firebase web config env vars are not set.',
    });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json(cfg);
});

// Encyclopedia search (client falls back to local Hosting JSON when hits is empty)
app.post('/api/encyclopedia/search', publicRateLimit, handleEncyclopediaSearch);

// Direct alias requested for simple tutor smoke tests and callers
app.post('/api/tutor', aiRouteGuard, handleTutor);

// Protected /api/gemini/** routes
app.use('/api/gemini', aiRouteGuard);
app.post('/api/gemini/tutor', handleTutor);
app.post('/api/gemini/scan', handleScan);
app.post('/api/gemini/grade', handleGrade);
app.post('/api/gemini/generate-exam', handleGenerateExam);
app.post('/api/gemini/study-assist', handleStudyAssist);
app.post('/api/gemini/ask-notes', handleAskNotes);
app.post('/api/gemini/podcast-audio', handlePodcastAudio);
app.post('/api/gemini/transcribe', handleTranscribe);
app.post('/api/gemini/fresh-variation', handleFreshVariation);
app.post('/api/gemini/analyze-teacher-dna', handleAnalyzeTeacherDna);
app.post('/api/gemini/sort-inbox', handleSortInbox);
app.post('/api/gemini/define', handleDefine);
app.post('/api/gemini/cross-check', handleCrossCheck);
app.post('/api/encyclopedia/cross-check', aiRouteGuard, handleCrossCheck);

// Clean JSON 404 for unknown /api/* paths
app.use('/api', (_req, res) => {
  res.status(404).json({
    ok: false,
    error: 'NOT_FOUND',
    message: 'API route not found.',
  });
});

// Global error handler (handles oversized JSON or malformed JSON cleanly)
app.use(
  (
    err: { status?: number; type?: string },
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ ok: false, error: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ ok: false, error: 'INVALID_JSON', message: 'Malformed JSON body.' });
      return;
    }
    res.status(500).json({ ok: false, error: 'INTERNAL_ERROR', message: 'Unexpected server error.' });
  }
);

export const api = onRequest(
  {
    region: REGION,
    memory: '512MiB',
    timeoutSeconds: 60,
    maxInstances: 10,
    cors: false,
    secrets: [GEMINI_API_KEY],
  },
  app
);
