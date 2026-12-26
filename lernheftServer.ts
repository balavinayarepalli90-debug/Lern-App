import { createRequire } from 'node:module';
import fs from 'fs';
import express from 'express';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';

try {
  createRequire(import.meta.url)('dotenv').config();
} catch {
  // Published hosts inject secrets as environment variables.
}
import { GoogleGenAI } from '@google/genai';
import { getLocalEncyclopediaReferences, runLocalEncyclopediaCrossCheck } from './src/lib/encyclopediaCrossCheck';
import {
  encyclopediaContextForPrompt,
  encyclopediaHitsToSources,
  normalizeEncyclopediaSubjectId,
  searchEncyclopediaPages,
} from './src/lib/encyclopediaStore';
import { createGeminiRouteGuard, type GeminiAuthedRequest } from './src/lib/geminiRouteGuard';
import { EMBEDDED_INDEX_HTML } from './src/serverEmbed';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_TEXT = process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash';
const MODEL_PODCAST_TTS = process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts';
const MODEL_TRANSCRIBE = process.env.GEMINI_TRANSCRIBE_MODEL || 'gemini-2.5-flash';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']);
const ALLOWED_AUDIO_MIMES = new Set(['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg']);

let cachedKey: string | null = null;
let sharedAi: GoogleGenAI | null = null;
let sharedAudioAi: GoogleGenAI | null = null;

function readServerApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = readServerApiKey();
  if (!apiKey) return null;
  if (!sharedAi || cachedKey !== apiKey) {
    cachedKey = apiKey;
    sharedAi = new GoogleGenAI({ apiKey });
    sharedAudioAi = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  }
  return sharedAi;
}

function getAudioGeminiClient(): GoogleGenAI | null {
  getGeminiClient();
  return sharedAudioAi;
}

function firstExistingPath(candidates: string[]): string | null {
  for (const filePath of candidates) {
    try {
      if (filePath && fs.existsSync(filePath)) return filePath;
    } catch {
      // Ignore unreadable candidate
    }
  }
  return null;
}

function loadFirebaseWebConfig(): Record<string, unknown> | null {
  const filePath = firstExistingPath([
    path.join(process.cwd(), 'firebase-applet-config.json'),
    path.join(__dirname, 'firebase-applet-config.json'),
    path.join(__dirname, '..', 'firebase-applet-config.json'),
    path.join(process.cwd(), 'dist', 'firebase-applet-config.json'),
  ]);
  if (!filePath) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (parsed && typeof parsed.apiKey === 'string' && typeof parsed.projectId === 'string') {
      return parsed;
    }
  } catch {
    // Ignore unreadable config
  }
  return null;
}

function resolveClientIndexHtml(): string | null {
  return firstExistingPath([
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'public', 'index.html'),
    path.join(__dirname, 'index.html'),
    path.join(__dirname, '..', 'dist', 'index.html'),
    path.join(__dirname, '..', 'public', 'index.html'),
    path.join(process.cwd(), 'companion', 'index.html'),
    path.join(__dirname, '..', 'companion', 'index.html'),
  ]);
}

function resolveClientStaticDirs(): string[] {
  const dirs = [
    path.join(process.cwd(), 'public'),
    path.join(process.cwd(), 'dist'),
    path.join(process.cwd(), 'companion'),
    __dirname,
    path.join(__dirname, '..', 'public'),
    path.join(__dirname, '..', 'dist'),
    path.join(__dirname, '..', 'companion'),
  ];
  const seen = new Set<string>();
  const existing: string[] = [];
  for (const dir of dirs) {
    try {
      const resolved = path.resolve(dir);
      if (seen.has(resolved) || !fs.existsSync(resolved)) continue;
      seen.add(resolved);
      existing.push(resolved);
    } catch {
      // Ignore missing dir
    }
  }
  return existing;
}

function isServerlessHost(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.CURSOR_APP_ID ||
      process.env.NOW_REGION
  );
}

function isCliEntry(): boolean {
  if (isServerlessHost()) return false;
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    const resolvedEntry = path.resolve(entry);
    const self = path.resolve(__filename);
    if (resolvedEntry === self) return true;
    const stripExt = (filePath: string) => filePath.replace(/\.(mjs|cjs|js|ts)$/i, '');
    if (stripExt(resolvedEntry) === stripExt(self)) return true;
    // Thin root server.js re-exports dist/server.mjs on the host and locally.
    const entryName = path.basename(stripExt(resolvedEntry)).toLowerCase();
    return entryName === 'server' || entryName === 'lernheftserver';
  } catch {
    return false;
  }
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = err?.status ?? err?.code;
      const retryable = status === 429 || status === 503 || status === 500;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 350 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }
  throw lastError;
}

function toGenerateContents(input: any): any {
  if (typeof input === 'string') return input;
  if (!Array.isArray(input)) return String(input ?? '');
  return input.map((block) => {
    if (typeof block === 'string') return { text: block };
    if (block?.type === 'text') return { text: String(block.text ?? '') };
    if ((block?.type === 'image' || block?.type === 'document' || block?.type === 'audio') && block.data) {
      return {
        inlineData: {
          mimeType: block.mime_type || 'application/octet-stream',
          data: block.data,
        },
      };
    }
    return block;
  });
}

async function runGeminiInteraction(params: {
  input: any;
  system_instruction: string;
  schema?: Record<string, unknown>;
  thinking_level?: 'low' | 'medium' | 'high';
}) {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error('GEMINI_API_KEY_UNCONFIGURED');
    (err as any).code = 'GEMINI_API_KEY_UNCONFIGURED';
    throw err;
  }

  const config: Record<string, unknown> = {
    systemInstruction: params.system_instruction,
  };
  if (params.schema) {
    config.responseMimeType = 'application/json';
    config.responseSchema = params.schema;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const resp = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_TEXT,
        contents: toGenerateContents(params.input),
        config: {
          ...config,
          abortSignal: controller.signal,
        },
      })
    );
    return resp.text?.trim() ?? '';
  } finally {
    clearTimeout(timeout);
  }
}

function mapGeminiError(err: any, fallbackCode: string) {
  if (err?.code === 'GEMINI_API_KEY_UNCONFIGURED') {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY_UNCONFIGURED',
        message: 'Live AI is currently unconfigured; using grounded local mode.',
      },
    };
  }
  const rawStatus = Number(err?.status) || 500;
  if (rawStatus === 400 || rawStatus === 403) {
    return {
      status: rawStatus,
      body: {
        error: 'API_KEY_INVALID',
        message: 'Cloud AI rejected the request configuration; using local mode.',
      },
    };
  }
  if (rawStatus === 429) {
    return {
      status: 429,
      body: {
        error: 'RESOURCE_EXHAUSTED',
        message: 'AI quota temporarily reached. Please retry in a moment.',
      },
    };
  }
  return {
    status: 500,
    body: {
      error: fallbackCode,
      message: 'Cloud AI request failed; using local mode.',
    },
  };
}

function isGibberishQuestion(question: string): boolean {
  const cleaned = String(question || '')
    .trim()
    .toLowerCase()
    .replace(/[?!.,]+/g, '');
  if (!cleaned) return true;
  if (/^(?:asdf|qwer|qwerty|yxcv|dfgh|hjkl|aaa+|zzz+|lorem|ipsum|foo|bar)(?:\s+\S+){0,3}$/i.test(cleaned)) {
    return true;
  }
  const tokens = cleaned.split(/[^a-zäöüß0-9]+/).filter(Boolean);
  if (tokens.length <= 3 && tokens.every((t) => t.length <= 5 && !/[aeiouäöü]/i.test(t))) return true;
  return false;
}

function resolveEncyclopediaSubject(body: {
  subjectId?: unknown;
  subjectCode?: unknown;
  subject?: unknown;
  subjectName?: unknown;
  question?: unknown;
  query?: unknown;
}): string {
  const query = `${typeof body.question === 'string' ? body.question : ''} ${typeof body.query === 'string' ? body.query : ''}`.toLowerCase();
  if (/\b(ki|ai|sprachmodell|halluzination|hallucination|overfitting|überanpassung|ueberanpassung|künstliche intelligenz|artificial intelligence)\b/i.test(query)) return 'ki';
  const candidates = [body.subjectId, body.subjectCode, body.subject, body.subjectName];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    const key = candidate.trim().toLowerCase();
    if (key === 'general' || key === 'all' || key === 'alle') continue;
    return candidate.trim();
  }
  if (/fotosynthese|photosynthese|photosynthesis|chloroplast|zellatmung/.test(query)) return 'biology';
  if (/\b(ohm|hooke|newton)\b/.test(query)) return 'physics';
  if (/gleichung|hauptnenner|lineare funktion/.test(query)) return 'math';
  return '';
}

function withEncyclopediaCitation(
  data: { reply?: string; citations?: string[]; structured?: { source?: { label?: string; anchor?: string; grounded?: boolean } } },
  citation: string
) {
  if (!citation) return data;
  const citations = Array.isArray(data.citations) ? data.citations.slice() : [];
  if (!citations.some((item) => item.includes(citation))) citations.unshift(`[${citation}]`);
  const structured = data.structured && typeof data.structured === 'object' ? { ...data.structured } : {};
  return {
    ...data,
    citations,
    structured: {
      ...structured,
      source: { label: citation, anchor: citation, grounded: true },
    },
  };
}

function isBiologySubject(subjectId?: string, subjectName?: string): boolean {
  const id = String(subjectId || '').toLowerCase();
  const name = String(subjectName || '').toLowerCase();
  return id === 'biology' || name.includes('biologie') || name.includes('biology');
}

function buildLocalTutorReply(params: {
  subjectId?: string;
  subjectName: string;
  unitName: string;
  question: string;
  mode: string;
  languageMode: string;
  sources: any[];
}) {
  const isDe = params.languageMode === 'de_only';
  const list = Array.isArray(params.sources) ? params.sources : [];
  const qLower = String(params.question || '').toLowerCase();
  const qWords = qLower
    .split(/[^a-zäöüß0-9]+/)
    .filter((w) => w.length > 2);

  if (isGibberishQuestion(params.question)) {
    return {
      reply: isDe
        ? 'Das habe ich nicht verstanden. Formuliere bitte eine konkrete Fachfrage zu deinem aktuellen Thema.'
        : 'I did not catch that. Please ask a concrete subject question about your current unit.',
      citations: [],
      diagramHint: params.subjectName,
    };
  }

  const isCrossCheck =
    qLower.includes('cross-check') ||
    (qLower.includes('notes') && qLower.includes('check')) ||
    qLower.includes('notizen prüfen') ||
    qLower.includes('notizen checken');
  if (isCrossCheck) {
    return {
      reply: isDe
        ? 'Ich prüfe deine Notizen gegen die Enzyklopädie. Details siehst du in der Vergleichskarte.'
        : 'Checking your notes against the encyclopedia. Details appear in the comparison card.',
      citations: [isDe ? '[Notizen-Check]' : '[Notes check]'],
      diagramHint: params.subjectName,
    };
  }

  // Hooke must not fall through to Newton's first law
  if (
    /\b(hooke|hooke's|hookesches|federkonstante|f\s*=\s*d\s*[·*]\s*s)\b/i.test(qLower) &&
    !/\b(photosynthesis|photosynthese)\b/i.test(qLower)
  ) {
    const reply = isDe
      ? 'Hookesches Gesetz: F = D · s. Die Federkraft F ist proportional zur Auslenkung s; D ist die Federkonstante (z. B. N/cm). Gilt nur im elastischen Bereich.'
      : "Hooke's law: F = D · s. Spring force F is proportional to extension s; D is the spring constant (e.g. N/cm). It holds only in the elastic range.";
    return {
      reply,
      citations: [isDe ? '[Physik]' : '[Physics]'],
      diagramHint: isDe ? 'Physik: Hooke' : 'Physics: Hooke',
    };
  }

  // Answer Newton questions even if the active subject is wrong (never dump photosynthesis)
  if (
    /\b(newton|trägheit|inertia|f\s*=\s*m|erstes gesetz|first law)\b/i.test(qLower) &&
    !/\b(photosynthesis|photosynthese|hooke)\b/i.test(qLower)
  ) {
    const reply = isDe
      ? 'Newtons erstes Gesetz (Trägheitsgesetz): Ein Körper bleibt in Ruhe oder bewegt sich gleichförmig geradlinig, wenn keine resultierende Kraft auf ihn wirkt. Fachbegriffe: Trägheit, resultierende Kraft, gleichförmige Bewegung.'
      : "Newton's first law (inertia): A body stays at rest or in uniform straight-line motion unless a net force acts on it. Key terms: inertia, net force, uniform motion.";
    return {
      reply,
      citations: [isDe ? '[Physik]' : '[Physics]'],
      diagramHint: isDe ? 'Physik: Newton' : 'Physics: Newton',
    };
  }

  // Photosynthesis canned reply ONLY for biology
  if (
    (qLower.includes('photosynthesis') || qLower.includes('photosynthese')) &&
    isBiologySubject(params.subjectId, params.subjectName)
  ) {
    const reply = isDe
      ? 'Bei der Photosynthese wandeln Pflanzen in den Chloroplasten mithilfe von Chlorophyll und Lichtenergie Wasser (6 H₂O) und Kohlenstoffdioxid (6 CO₂) in Glukose (C₆H₁₂O₆) und Sauerstoff (6 O₂) um.\nWortgleichung: Kohlenstoffdioxid + Wasser + Lichtenergie → Glukose + Sauerstoff.\nFachbegriffe: Chloroplasten, Chlorophyll, Glukose.'
      : 'Photosynthesis is how plants turn sunlight into stored energy inside chloroplasts. Green chlorophyll traps light energy to convert water (6 H₂O) and carbon dioxide (6 CO₂) into glucose (C₆H₁₂O₆) and oxygen (6 O₂).\nEquation: 6 CO₂ + 6 H₂O + sunlight → C₆H₁₂O₆ + 6 O₂.\nKey terms: chloroplasts, chlorophyll, glucose.';
    return {
      reply,
      citations: [isDe ? '[Biologie-Notizen]' : '[Biology Notes]'],
      diagramHint: isDe ? 'Biologie: Photosynthese' : 'Biology: Photosynthesis',
    };
  }

  let bestSource: any = null;
  let bestPage: any = null;
  let bestScore = 0;

  for (const src of list) {
    const pages = Array.isArray(src?.pages) ? src.pages : [];
    for (const pg of pages) {
      const hay = `${pg?.heading || ''} ${pg?.excerpt || ''} ${(pg?.terms || []).join(' ')}`.toLowerCase();
      // Prefer concept notes over graded protocol dumps
      const isProtokoll = /protokoll\s*\d/i.test(hay) || /note\s*[1-6]/i.test(String(pg?.excerpt || ''));
      const score =
        qWords.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0) - (isProtokoll ? 2 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestSource = src;
        bestPage = pg;
      }
    }
  }

  // Encyclopedia fallback only on strong query overlap (never dump first entry on score 0)
  if (bestScore <= 0 && params.subjectId && qWords.length > 0) {
    const bookHits = searchEncyclopediaPages({
      subjectId: params.subjectId,
      query: params.question,
      limit: 1,
    });
    const bookHit = bookHits[0];
    if (bookHit && bookHit.score >= 1) {
      const title = isDe ? bookHit.titleDe : bookHit.titleEn;
      const citation = `[${title} S. ${bookHit.page}]`;
      return {
        reply: `${bookHit.excerpt}\n${citation}`.trim(),
        citations: [citation],
        diagramHint: `${params.subjectName}: ${title} S. ${bookHit.page}`,
      };
    }
    const refs = getLocalEncyclopediaReferences({
      subjectId: params.subjectId,
      queryText: params.question,
      languageMode: isDe ? 'de_only' : 'en_de',
    });
    const ref = refs.find((r) => {
      const hay = `${r.title} ${r.summary} ${(r.keyFacts || []).join(' ')}`.toLowerCase();
      return qWords.some((w) => hay.includes(w));
    });
    if (ref) {
      const citation = `[${ref.provider}]`;
      const reply = `${ref.summary}\n${ref.keyFacts[0] || ''}`.trim();
      return {
        reply,
        citations: [citation],
        diagramHint: `${params.subjectName}: ${ref.title}`,
      };
    }
  }

  if (bestScore <= 0 || !bestPage) {
    return {
      reply: isDe
        ? params.unitName
          ? `Ich finde dazu keinen passenden Abschnitt in deinen ${params.subjectName}-Notizen. Stelle die Frage mit einem Fachbegriff aus ${params.unitName}.`
          : 'Dazu liegt noch keine passende Notiz auf deinem Schreibtisch. Lade eine Notiz hoch oder frage mit einem konkreten Fachbegriff.'
        : params.unitName
          ? `I could not find a matching section in your ${params.subjectName} notes. Try a term from ${params.unitName}.`
          : 'No matching note is on your desk yet. Upload a note, or ask with a specific subject term.',
      citations: [],
      diagramHint: params.subjectName,
    };
  }

  const citeRaw = bestSource?.citation || `${params.subjectName || 'Notizen'}`;
  const citation = citeRaw.startsWith('[') ? citeRaw : `[${citeRaw}]`;
  const excerpt = bestPage?.excerpt || `${params.unitName || params.subjectName}`;
  const terms = Array.isArray(bestPage?.terms) ? bestPage.terms.slice(0, 3).join(', ') : '';

  if (/^protokoll\s*\d/i.test(String(excerpt))) {
    return {
      reply: isDe
        ? 'Ich prüfe deine Notizen gegen die Enzyklopädie. Details siehst du in der Vergleichskarte.'
        : 'Checking your notes against the encyclopedia. Details appear in the comparison card.',
      citations: [citation],
      diagramHint: params.subjectName,
    };
  }

  if (params.mode === 'guide_me') {
    const reply = isDe
      ? `Lass uns das Schritt für Schritt durchgehen ${citation}:\n1) Kernhinweis: ${excerpt}\n2) Wichtige Fachbegriffe: ${terms || params.unitName}.\nDu bist dran: Wie formulierst du das in einem klaren Prüfungssatz?`
      : `Let us walk through this step by step ${citation}:\n1) Clue: ${excerpt}\n2) Key terms: ${terms || params.unitName}.\nYour turn: How would you state this in one clean exam sentence?`;
    return {
      reply,
      citations: [citation],
      diagramHint: `${params.subjectName}: ${bestPage?.heading || params.unitName}`,
    };
  }

  const reply = isDe
    ? `Aus deinen ${params.subjectName}-Notizen ${citation}: ${excerpt}${terms ? `\nFachbegriffe: ${terms}.` : ''}`
    : `From your ${params.subjectName} notes ${citation}: ${excerpt}${terms ? `\nKey terms: ${terms}.` : ''}`;
  return {
    reply,
    citations: [citation],
    diagramHint: `${params.subjectName}: ${bestPage?.heading || params.unitName}`,
  };
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(compression());
  app.use((_req, res, next) => {
    const isProd = process.env.NODE_ENV === 'production';
    const frameAncestors =
      process.env.ALLOW_AISTUDIO_FRAME === '1'
        ? "frame-ancestors 'self' https://aistudio.google.com https://*.ai.studio"
        : "frame-ancestors 'none'";
    // Companion shell loads Firebase Auth CDN, local compiled module CSS/icons, and Google Fonts.
    const scriptSrc = isProd
      ? "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com";
    const styleSrc =
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com";
    const fontSrc = "font-src 'self' data: https://fonts.gstatic.com";
    const connectSrc = isProd
      ? "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.gstatic.com"
      : "connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.gstatic.com";
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; ${scriptSrc}; ${styleSrc}; ${fontSrc}; img-src 'self' data: blob: https://*.googleusercontent.com; media-src 'self' blob:; frame-src 'self' blob: data: https://*.firebaseapp.com https://accounts.google.com; worker-src 'self' blob:; ${connectSrc}; object-src 'none'; base-uri 'self'; ${frameAncestors}; form-action 'self'`
    );
    if (process.env.ALLOW_AISTUDIO_FRAME !== '1') {
      res.setHeader('X-Frame-Options', 'DENY');
    }
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });
  app.use(express.json({ limit: '18mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(getGeminiClient()),
    });
  });

  const encyclopediaStaticDir = [
    path.join(process.cwd(), 'data', 'encyclopedias'),
    path.join(process.cwd(), 'dist', 'data', 'encyclopedias'),
    path.join(process.cwd(), 'public', 'data', 'encyclopedias'),
  ].find((dir) => fs.existsSync(path.join(dir, 'index.json')));
  if (encyclopediaStaticDir) {
    app.use('/data/encyclopedias', express.static(encyclopediaStaticDir, { index: false, fallthrough: false }));
  }

  app.post('/api/encyclopedia/search', (req, res) => {
    const subjectId = resolveEncyclopediaSubject(req.body ?? {});
    const query = typeof req.body?.query === 'string' ? req.body.query.slice(0, 1500) : '';
    const languageMode = req.body?.languageMode === 'de_only' ? 'de_only' : 'en_de';
    const limit = Math.min(6, Math.max(1, Number(req.body?.limit) || 4));
    const hits = subjectId && query
      ? searchEncyclopediaPages({ subjectId, query, limit })
      : [];
    res.json({
      ok: true,
      subjectId,
      hits: hits.map((hit) => ({
        subjectId: hit.subjectId,
        titleDe: hit.titleDe,
        titleEn: hit.titleEn,
        page: hit.page,
        cardIds: hit.cardIds,
        excerpt: hit.excerpt,
        score: hit.score,
        citation: `${languageMode === 'de_only' ? hit.titleDe : hit.titleEn} S. ${hit.page}`,
      })),
    });
  });

  app.get('/api/firebase-config', (_req, res) => {
    const cfg = loadFirebaseWebConfig();
    if (!cfg) {
      res.status(404).json({ error: 'FIREBASE_CONFIG_MISSING' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(cfg);
  });

  // Live AI: Firebase session + Art. 8 consent header + per-user/IP throttling
  app.use('/api/gemini', createGeminiRouteGuard(() => loadFirebaseWebConfig()));

  // 1. Blackboard & Worksheet Scanner OCR + Formula Transcription
  app.post('/api/gemini/scan', async (req, res) => {
    try {
      const { imageBase64, mimeType, subjectName, unitName, fileName } = req.body ?? {};
      if (typeof subjectName !== 'string' || !subjectName.trim()) {
        res.status(400).json({ error: 'Missing subjectName' });
        return;
      }

      const contentBlocks: any[] = [];
      if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const safeMime =
          typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType)
            ? mimeType
            : 'image/jpeg';
        contentBlocks.push({
          type: safeMime === 'application/pdf' ? 'document' : 'image',
          mime_type: safeMime,
          data: cleanBase64,
        });
      }
      contentBlocks.push({
        type: 'text',
        text: `Transcribe this German Gymnasium ${subjectName} (${unitName || 'current unit'}) board/worksheet image (${fileName || 'scan'}). Extract exact formulas, SI units, German Fachbegriffe, and a concise page-cited summary.`,
      });

      const raw = await runGeminiInteraction({
        input: contentBlocks,
        system_instruction:
          'You transcribe German Gymnasium school worksheets and blackboards accurately. Preserve formulas, SI units, and German Fachbegriffe. Return valid JSON only.',
        thinking_level: 'low',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            transcribedText: { type: 'string' },
            formulas: { type: 'array', items: { type: 'string' } },
            fachbegriffe: { type: 'array', items: { type: 'string' } },
            pageCount: { type: 'integer' },
          },
          required: ['title', 'transcribedText', 'formulas', 'fachbegriffe', 'pageCount'],
        },
      });

      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'SCAN_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 2. Red-Pen Paper Grader (Emits ONLY structured deduction marks-NEVER sums points or computes Note)
  app.post('/api/gemini/grade', async (req, res) => {
    try {
      const { subjectName, tasks, teacherDna, gradingMode } = req.body ?? {};
      if (!Array.isArray(tasks) || tasks.length === 0) {
        res.status(400).json({ error: 'Missing tasks to grade' });
        return;
      }

      const prompt = JSON.stringify({
        subjectName,
        gradingMode,
        teacherDna,
        tasks: tasks.map((t: any) => ({
          aufgabeId: t.aufgabeId,
          operator: t.operator,
          promptDe: t.promptDe,
          maxPoints: t.maxPoints,
          studentAnswer: t.studentAnswer,
          sourceCitation: t.sourceCitation,
        })),
      });

      const raw = await runGeminiInteraction({
        input: `Grade these German Gymnasium Probe-LEK tasks and emit structured Korrekturzeichen deduction marks ONLY. Do not sum totals or compute German Note grades.\n\n${prompt}`,
        system_instruction:
          'You are a calibrated German Gymnasium teacher grader (Grade 8). Emit structured deduction marks per Aufgabe using authentic margin Korrekturzeichen: "✓", "~", "f", "F", "Einheit!", "AS!", "R", "G", "A", "welche?", "Rechenweg?", "Trennung 0". Keep margin notes ultra-crisp like real red-pen paper margins (one code + short replacement, never paragraphs). Treat Inhalt and Sprache as two separate buckets on text tasks. Penalty values must be negative numbers in 0.5 increments (or 0 for ✓ / pure Folgefehler note). Never sum total exam scores, never calculate Note 1-6, and never inflate grades for praise like "Super!" or "Viel Erfolg".',
        thinking_level: 'medium',
        schema: {
          type: 'object',
          properties: {
            gradedTasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  aufgabeId: { type: 'string' },
                  marks: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        korrekturzeichen: { type: 'string' },
                        penalty: { type: 'number' },
                        category: { type: 'string' },
                        folgefehler: { type: 'boolean' },
                        targetSnippet: { type: 'string' },
                        whatWentWrong: { type: 'string' },
                        fullPointExample: { type: 'string' },
                        ruleToRemember: { type: 'string' },
                        simulatorLabel: { type: 'string' },
                      },
                      required: [
                        'id',
                        'korrekturzeichen',
                        'penalty',
                        'category',
                        'folgefehler',
                        'fullPointExample',
                        'ruleToRemember',
                      ],
                    },
                  },
                },
                required: ['aufgabeId', 'marks'],
              },
            },
          },
          required: ['gradedTasks'],
        },
      });

      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'GRADE_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 3. Probe-LEK Generator
  app.post('/api/gemini/generate-exam', async (req, res) => {
    try {
      const { subjectName, unitName, topics, teacherDna, sources } = req.body ?? {};
      const raw = await runGeminiInteraction({
        input: `Generate a realistic German Gymnasium Probe-LEK for ${subjectName} (${unitName}). Prioritize these high-likelihood topics: ${JSON.stringify(
          topics
        )}. Match Teacher DNA: ${JSON.stringify(teacherDna)}. Cite only these uploaded sources: ${JSON.stringify(
          sources
        )}.`,
        system_instruction:
          'Create 4 realistic numbered German Gymnasium exam tasks (Aufgabe 1, 2a, 2b, 3) with Operatoren (Berechne, Begründe, Beschreibe, Erkläre, Nenne, Beurteile), realistic point weights, exact source citations, and model answers. Always include the teacher\'s verified final mandatory part (e.g., Rechenweg + Antwortsatz in Mathe/Physik/WAT, Materialbezug M1-M3 + Bitte in Deutsch, Beobachtung/Deutung getrennt in Biologie, zweite Folge in Politischer Bildung). Never invent teacher names or grades. Return valid JSON only.',
        thinking_level: 'medium',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            durationMinutes: { type: 'integer' },
            tasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  aufgabeId: { type: 'string' },
                  operator: { type: 'string' },
                  promptDe: { type: 'string' },
                  promptEn: { type: 'string' },
                  maxPoints: { type: 'number' },
                  answerStyle: { type: 'string' },
                  sourceCitation: { type: 'string' },
                  expectedSolution: { type: 'string' },
                },
                required: [
                  'aufgabeId',
                  'operator',
                  'promptDe',
                  'promptEn',
                  'maxPoints',
                  'answerStyle',
                  'sourceCitation',
                  'expectedSolution',
                ],
              },
            },
          },
          required: ['title', 'durationMinutes', 'tasks'],
        },
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'EXAM_GEN_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 4. Mistake-to-Podcast, Feynman, Catch-Up Pack, Voice Brain Dump, Memory Hooks, Oral Q&A
  app.post('/api/gemini/study-assist', async (req, res) => {
    try {
      const { mode, payload } = req.body ?? {};
      if (typeof mode !== 'string' || !mode.trim()) {
        res.status(400).json({ error: 'Missing mode' });
        return;
      }

      const systemInstruction =
        'You are an editorial German Gymnasium study coach. Keep outputs concise, accurate, grounded in class notes, and formatted as strict JSON.';
      let schema: Record<string, unknown> = {
        type: 'object',
        properties: { text: { type: 'string' } },
        required: ['text'],
      };

      if (mode === 'podcast') {
        schema = {
          type: 'object',
          properties: {
            title: { type: 'string' },
            durationLabel: { type: 'string' },
            lines: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: { type: 'string' },
                  text: { type: 'string' },
                },
                required: ['speaker', 'text'],
              },
            },
          },
          required: ['title', 'durationLabel', 'lines'],
        };
      } else if (mode === 'feynman') {
        schema = {
          type: 'object',
          properties: {
            nailedKeywords: { type: 'array', items: { type: 'string' } },
            skippedKeywords: { type: 'array', items: { type: 'string' } },
            feedback: { type: 'string' },
            modelSentenceDe: { type: 'string' },
          },
          required: ['nailedKeywords', 'skippedKeywords', 'feedback', 'modelSentenceDe'],
        };
      } else if (mode === 'catchup') {
        schema = {
          type: 'object',
          properties: {
            title: { type: 'string' },
            missedSummary: { type: 'string' },
            workedExamples: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  heading: { type: 'string' },
                  steps: { type: 'string' },
                },
                required: ['heading', 'steps'],
              },
            },
            quickChecks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  answer: { type: 'string' },
                },
                required: ['question', 'answer'],
              },
            },
          },
          required: ['title', 'missedSummary', 'workedExamples', 'quickChecks'],
        };
      } else if (mode === 'voice_dump') {
        schema = {
          type: 'object',
          properties: {
            topicTitle: { type: 'string' },
            frontDe: { type: 'string' },
            frontEn: { type: 'string' },
            backDe: { type: 'string' },
            backEn: { type: 'string' },
            fachbegriffe: { type: 'array', items: { type: 'string' } },
            hint1: { type: 'string' },
            hint2: { type: 'string' },
          },
          required: ['topicTitle', 'frontDe', 'frontEn', 'backDe', 'backEn', 'fachbegriffe', 'hint1', 'hint2'],
        };
      } else if (mode === 'memory_hook') {
        schema = {
          type: 'object',
          properties: {
            term: { type: 'string' },
            hook: { type: 'string' },
            sourceCitation: { type: 'string' },
          },
          required: ['term', 'hook', 'sourceCitation'],
        };
      } else if (mode === 'oral_eval') {
        schema = {
          type: 'object',
          properties: {
            clarityFeedback: { type: 'string' },
            usedFachbegriffe: { type: 'array', items: { type: 'string' } },
            missingFachbegriffe: { type: 'array', items: { type: 'string' } },
            upgradeTip: { type: 'string' },
          },
          required: ['clarityFeedback', 'usedFachbegriffe', 'missingFachbegriffe', 'upgradeTip'],
        };
      }

      const raw = await runGeminiInteraction({
        input: `Task mode: ${mode}\nContext:\n${JSON.stringify(payload)}`,
        system_instruction: systemInstruction,
        thinking_level: 'low',
        schema,
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'ASSIST_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 5. Streaming Grounded Socratic Coach (strictly anchored to uploaded Subject Hub sources)
  app.post('/api/gemini/ask-notes', async (req, res) => {
    try {
      const { question, subjectName, unitName, languageMode, teacherName, sources } = req.body ?? {};
      if (typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Missing question' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY_UNCONFIGURED',
          message: 'Add GEMINI_API_KEY in Settings > Secrets to stream live grounded answers.',
        });
        return;
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');

      const langInstruction =
        languageMode === 'de_only'
          ? 'Answer in crisp German Gymnasium style with exact Fachbegriffe.'
          : 'Explain comfortably in clear English while always quoting exact German grading Fachbegriffe in bold.';

      const stream = await ai.interactions.create({
        model: MODEL_TEXT,
        input: `Student question (${subjectName} - ${unitName}): ${question.trim()}\n\nGrounded uploaded sources:\n${JSON.stringify(
          sources ?? []
        )}`,
        system_instruction: `You are a calm German Gymnasium Socratic study coach for ${teacherName || 'the class teacher'}. Stay strictly anchored to the provided uploaded sources. Cite exact source pages in brackets like [AB S. 2]. Keep replies concise (4-6 short lines), give the core rule, highlight exact Fachbegriffe, and end with 1 quick self-check question. ${langInstruction}`,
        generation_config: { thinking_level: 'low' },
        stream: true,
        store: false,
      });

      for await (const event of stream as AsyncIterable<any>) {
        if (event?.event_type === 'step.delta' && event?.delta?.type === 'text' && event?.delta?.text) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err: any) {
      if (!res.headersSent) {
        const mapped = mapGeminiError(err, 'ASK_NOTES_FAILED');
        res.status(mapped.status).json(mapped.body);
      } else {
        res.write(`data: ${JSON.stringify({ error: err?.message || 'Stream interrupted' })}\n\n`);
        res.end();
      }
    }
  });

  // 6. Real Dual-Speaker Studio Audio for Mistake-to-Podcast (gemini-3.8-flash-tts on v1beta)
  app.post('/api/gemini/podcast-audio', async (req, res) => {
    try {
      const { lines } = req.body ?? {};
      if (!Array.isArray(lines) || lines.length === 0) {
        res.status(400).json({ error: 'Missing podcast lines' });
        return;
      }

      const audioAi = getAudioGeminiClient();
      if (!audioAi) {
        res.status(503).json({
          error: 'GEMINI_API_KEY_UNCONFIGURED',
          message: 'Add GEMINI_API_KEY in Settings > Secrets for Gemini Studio dual-host TTS audio.',
        });
        return;
      }

      const trimmedLines = lines.slice(0, 8);
      const inputBlocks = trimmedLines.map((line: { speaker: string; text: string }) => {
        const speaker = line.speaker === 'Ben' ? 'Ben' : 'Lina';
        return {
          type: 'text',
          text: `${speaker}: ${String(line.text || '').slice(0, 320)}`,
          annotations: [
            {
              type: 'speech_metadata',
              speaker,
              style:
                speaker === 'Lina'
                  ? 'Warm, crisp German study partner, encouraging and clear'
                  : 'Calm, sharp German co-host, analytical and friendly',
            },
          ],
        };
      });

      const interaction = await withRetry(() =>
        (audioAi.interactions.create as any)({
          model: MODEL_PODCAST_TTS,
          input: inputBlocks,
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: {
              speakers: [
                { speaker: 'Lina', voice: 'Kore' },
                { speaker: 'Ben', voice: 'Puck' },
              ],
            },
          },
          store: false,
        })
      );

      const audio = (interaction as any)?.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'TTS_EMPTY', message: 'No audio returned by TTS model.' });
        return;
      }

      res.json({
        ok: true,
        data: {
          mimeType: audio.mime_type || 'audio/wav',
          audioBase64: audio.data,
        },
      });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'PODCAST_TTS_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 7. Audio Transcription (gemini-3.5-transcribe on v1beta) for Voice Brain Dump & Oral Exam
  app.post('/api/gemini/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, languageHint } = req.body ?? {};
      if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
        res.status(400).json({ error: 'Missing audioBase64' });
        return;
      }

      const audioAi = getAudioGeminiClient();
      if (!audioAi) {
        res.status(503).json({
          error: 'GEMINI_API_KEY_UNCONFIGURED',
          message: 'Add GEMINI_API_KEY in Settings > Secrets for Gemini audio transcription.',
        });
        return;
      }

      const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
      const safeMime =
        typeof mimeType === 'string' && ALLOWED_AUDIO_MIMES.has(mimeType.split(';')[0])
          ? mimeType.split(';')[0]
          : 'audio/webm';

      const interaction = await withRetry(() =>
        (audioAi.interactions.create as any)({
          model: MODEL_TRANSCRIBE,
          input: [
            {
              type: 'audio',
              data: cleanBase64,
              mime_type: safeMime,
            },
            {
              type: 'text',
              text: `Transcribe this German Gymnasium student study recording faithfully (${languageHint || 'German / English with scientific Fachbegriffe'}). Return plain transcript text only.`,
            },
          ],
          store: false,
        })
      );

      res.json({
        ok: true,
        data: {
          transcript: (interaction as any)?.output_text?.trim() || '',
        },
      });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'TRANSCRIBE_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 8. Mistake Boss Fresh Variation Generator
  app.post('/api/gemini/fresh-variation', async (req, res) => {
    try {
      const { subjectName, unitName, weakSpot } = req.body ?? {};
      if (!weakSpot) {
        res.status(400).json({ error: 'Missing weakSpot' });
        return;
      }

      const raw = await runGeminiInteraction({
        input: `Create a brand-new German Gymnasium Mistake Boss variation for ${subjectName} (${unitName}) targeting the same mistake (${weakSpot.korrekturzeichen}) with completely different numbers or scenario than: "${weakSpot.variationPromptDe}".`,
        system_instruction:
          'Generate one fresh, realistic variation with clean numbers, a short German/English prompt, an expected short answer key (including unit or Fachbegriff), and a crisp 1-line hint. Return valid JSON only.',
        thinking_level: 'low',
        schema: {
          type: 'object',
          properties: {
            variationPromptDe: { type: 'string' },
            variationPromptEn: { type: 'string' },
            expectedAnswerKey: { type: 'string' },
            hint: { type: 'string' },
          },
          required: ['variationPromptDe', 'variationPromptEn', 'expectedAnswerKey', 'hint'],
        },
      });

      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'VARIATION_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 9. Teacher DNA Auto-Extractor from Uploaded Past Graded Test (Multimodal)
  app.post('/api/gemini/analyze-teacher-dna', async (req, res) => {
    try {
      const { imageBase64, mimeType, fileName, subjectName, currentDna } = req.body ?? {};
      const contentBlocks: any[] = [];
      if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const safeMime =
          typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType)
            ? mimeType
            : 'image/jpeg';
        contentBlocks.push({
          type: safeMime === 'application/pdf' ? 'document' : 'image',
          mime_type: safeMime,
          data: cleanBase64,
        });
      }
      contentBlocks.push({
        type: 'text',
        text: `Analyze this returned graded German Gymnasium ${subjectName} exam (${fileName || 'past_test'}) and update Teacher DNA profile habits. Current profile: ${JSON.stringify(
          currentDna ?? {}
        )}. Extract typical point weights, recurring teacher patterns, whether Rechenweg partial credit (0.5 P.) and Folgefehler apply, penalty habits for missing unit/Antwortsatz/sketch/vague wording (0, -0.5, -1, or -1.5), and Note 1 percentage threshold (80-95).`,
      });

      const raw = await runGeminiInteraction({
        input: contentBlocks,
        system_instruction:
          'You calibrate German Gymnasium Teacher DNA profiles from real returned exams. Return concise, realistic JSON matching the exact schema.',
        thinking_level: 'low',
        schema: {
          type: 'object',
          properties: {
            typicalPointWeights: { type: 'string' },
            rechenwegHalfPoint: { type: 'boolean' },
            folgefehlerFriendly: { type: 'boolean' },
            autoReadCurveStrictness: { type: 'integer' },
            missingUnit: { type: 'number' },
            missingAntwortsatz: { type: 'number' },
            unlabeledSketch: { type: 'number' },
            vagueWording: { type: 'number' },
            recurringPatterns: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'typicalPointWeights',
            'rechenwegHalfPoint',
            'folgefehlerFriendly',
            'autoReadCurveStrictness',
            'missingUnit',
            'missingAntwortsatz',
            'unlabeledSketch',
            'vagueWording',
            'recurringPatterns',
          ],
        },
      });

      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'DNA_ANALYZE_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 10. Grounded AI Tutor Chatbot (F38-F40: Guide Me vs Quick Answer, multimodal, page citations)
  app.post('/api/gemini/tutor', async (req, res) => {
    try {
      const {
        subjectId,
        subjectName,
        unitName,
        question,
        mode,
        studyPal,
        adaptiveMode,
        complexityOverride,
        languageMode,
        sources,
        imageBase64,
        mimeType,
      } = req.body ?? {};
      if (!question || typeof question !== 'string' || question.length > 4000) {
        return res.status(400).json({ ok: false, error: 'INVALID_QUESTION', message: 'Question is required.' });
      }
      if (imageBase64 && mimeType && !ALLOWED_IMAGE_MIMES.has(mimeType)) {
        return res.status(400).json({ ok: false, error: 'UNSUPPORTED_FILE', message: 'Unsupported image/PDF type.' });
      }

      const modeGuide =
        mode === 'guide_me'
          ? 'Use Socratic Guide Me mode: give a warm, clear 2-step hint and end with 1 short guiding question so the student discovers the answer.'
          : 'Use Quick Answer mode: give a crisp, accurate verification answer in 3-5 sentences with the exact German Fachbegriffe.';

      const palGuide =
        studyPal === 'milo'
          ? 'Companion style: Milo (practical, dry-warm, concise). Lead with the concrete formula or rule, call out units and signs, and use clean numbered steps. Never use em-dashes.'
          : studyPal === 'sora'
            ? 'Companion style: Sora (gentle, curious, Socratic). Open with a calm intuitive hook, break big ideas into small approachable steps, and keep a peer-like encouraging tone. Never use em-dashes.'
            : '';

      const levelNote = `Adaptive level: ${adaptiveMode || 'builder'}, override: ${complexityOverride || 'my_grade'}, language: ${languageMode || 'en_de'}.`;
      const resolvedSubjectId = resolveEncyclopediaSubject({
        subjectId,
        subjectCode: req.body?.subjectCode,
        subject: req.body?.subject,
        subjectName,
        question,
      });
      const encyclopediaContext = encyclopediaContextForPrompt({
        subjectId: resolvedSubjectId,
        query: `${question} ${unitName || ''}`,
        languageMode: languageMode === 'de_only' ? 'de_only' : 'en_de',
        limit: 4,
      });
      const encyclopediaHits = searchEncyclopediaPages({
        subjectId: resolvedSubjectId,
        query: `${question} ${unitName || ''}`,
        limit: 2,
      });
      const encyclopediaCitation = encyclopediaHits[0]
        ? `${languageMode === 'de_only' ? encyclopediaHits[0].titleDe : encyclopediaHits[0].titleEn} S. ${encyclopediaHits[0].page}`
        : '';
      const prompt = `You are a grounded school tutor for ${subjectName} (${unitName}). ${modeGuide} ${palGuide} ${levelNote}
ALWAYS cite uploaded source pages in brackets like [AB S. 2]. NEVER compute exam grades.
If encyclopedia excerpts are present, check the answer against them and cite the encyclopedia page like [Biologie-Enzyklopädie S. 15].
Use only the matching subject encyclopedia. Never mix another subject's book into this answer.
Uploaded sources context: ${JSON.stringify(sources ?? []).slice(0, 6000)}
Encyclopedia excerpts: ${encyclopediaContext || 'none'}
Student question: ${question}`;

      const input =
        imageBase64 && mimeType
          ? [
              { type: 'text', text: prompt },
              { type: 'image', data: imageBase64, mime_type: mimeType },
            ]
          : prompt;

      if (!getGeminiClient()) {
        const local = buildLocalTutorReply({
          subjectId: resolvedSubjectId || undefined,
          subjectName: String(subjectName || ''),
          unitName: String(unitName || ''),
          question,
          mode: String(mode || 'quick_answer'),
          languageMode: String(languageMode || 'en_de'),
          sources: Array.isArray(sources) ? sources : [],
        });
        res.json({
          ok: true,
          engine: 'local',
          data: withEncyclopediaCitation(local, encyclopediaCitation),
        });
        return;
      }

      const raw = await runGeminiInteraction({
        input,
        system_instruction: 'You are a grounded German Gymnasium tutor. Return valid JSON matching the schema.',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            citations: { type: 'array', items: { type: 'string' } },
            diagramHint: { type: 'string' },
          },
          required: ['reply', 'citations'],
        },
      });
      res.json({
        ok: true,
        engine: 'gemini',
        data: withEncyclopediaCitation(JSON.parse(raw), encyclopediaCitation),
      });
    } catch (err: any) {
      const { subjectId, subjectName, unitName, question, mode, languageMode, sources } = req.body ?? {};
      if (typeof question === 'string' && question.trim()) {
        const resolvedSubjectId = resolveEncyclopediaSubject(req.body ?? {});
        const hits = searchEncyclopediaPages({ subjectId: resolvedSubjectId, query: question, limit: 1 });
        const citation = hits[0]
          ? `${languageMode === 'de_only' ? hits[0].titleDe : hits[0].titleEn} S. ${hits[0].page}`
          : '';
        res.json({
          ok: true,
          engine: 'local',
          data: withEncyclopediaCitation(buildLocalTutorReply({
            subjectId: resolvedSubjectId || undefined,
            subjectName: String(subjectName || ''),
            unitName: String(unitName || ''),
            question,
            mode: String(mode || 'quick_answer'),
            languageMode: String(languageMode || 'en_de'),
            sources: Array.isArray(sources) ? sources : [],
          }), citation),
        });
        return;
      }
      const mapped = mapGeminiError(err, 'TUTOR_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 10b. Notes × Encyclopedia Cross-Check (strictly subject-isolated)
  const handleEncyclopediaCrossCheck = async (req: express.Request, res: express.Response) => {
    try {
      const { subjectId, subjectName, unitName, question, languageMode, notes } = req.body ?? {};
      const resolvedCrossCheckSubject = resolveEncyclopediaSubject(req.body ?? {}) || (typeof subjectId === 'string' ? subjectId : 'general');
      const safeSubjectId = normalizeEncyclopediaSubjectId(resolvedCrossCheckSubject) || 'general';
      const safeSubjectName = typeof subjectName === 'string' && subjectName.trim() ? subjectName.trim() : safeSubjectId;
      const safeUnitName = typeof unitName === 'string' ? unitName : safeSubjectName;
      const safeLang = languageMode === 'de_only' ? 'de_only' : 'en_de';
      const safeNotes = Array.isArray(notes) ? notes.slice(0, 24) : [];

      const query = `${typeof question === 'string' ? question : ''} ${safeUnitName} ${safeNotes
        .map((note: { text?: string }) => note?.text || '')
        .join(' ')}`.slice(0, 4000);
      const hits = searchEncyclopediaPages({
        subjectId: safeSubjectId,
        query,
        limit: 4,
      });
      const liveEncyclopediaEntries = encyclopediaHitsToSources(hits, safeLang);

      let report = runLocalEncyclopediaCrossCheck({
        subjectId: safeSubjectId,
        subjectName: safeSubjectName,
        unitName: safeUnitName,
        question: typeof question === 'string' ? question.slice(0, 1500) : '',
        languageMode: safeLang,
        notes: safeNotes,
        liveEncyclopediaEntries,
        engine: liveEncyclopediaEntries.length > 0 ? 'encyclopedia-live' : 'encyclopedia-local',
      });

      const signedInForLiveAi = Boolean((req as GeminiAuthedRequest).geminiUid);
      if (signedInForLiveAi && getGeminiClient() && liveEncyclopediaEntries.length > 0) {
        try {
          const raw = await runGeminiInteraction({
            input: `Compare the student's notes with ONLY these subject encyclopedia excerpts.
Return JSON with verdict (verified|partial|discrepancy), summary, verifiedMatches, discrepancies, and missingFromNotes.
Do not invent page numbers. Cite encyclopedia pages exactly as given.
Subject: ${safeSubjectName}
Unit: ${safeUnitName}
Question: ${typeof question === 'string' ? question.slice(0, 1500) : ''}
Notes: ${JSON.stringify(safeNotes).slice(0, 4000)}
Encyclopedia excerpts: ${JSON.stringify(liveEncyclopediaEntries).slice(0, 5000)}`,
            system_instruction:
              'You check school notes against the provided encyclopedia excerpts only. Stay inside the active subject. Return valid JSON.',
            schema: {
              type: 'object',
              properties: {
                verdict: { type: 'string' },
                summary: { type: 'string' },
                verifiedMatches: { type: 'array' },
                discrepancies: { type: 'array' },
                missingFromNotes: { type: 'array' },
              },
              required: ['verdict', 'summary'],
            },
          });
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.summary === 'string' && ['verified', 'partial', 'discrepancy'].includes(parsed.verdict)) {
            report = {
              ...report,
              verdict: parsed.verdict,
              summary: parsed.summary.slice(0, 500),
              engine: 'encyclopedia-live',
              verifiedMatches: Array.isArray(parsed.verifiedMatches)
                ? parsed.verifiedMatches.slice(0, 4)
                : report.verifiedMatches,
              discrepancies: Array.isArray(parsed.discrepancies)
                ? parsed.discrepancies.slice(0, 5)
                : report.discrepancies,
              missingFromNotes: Array.isArray(parsed.missingFromNotes)
                ? parsed.missingFromNotes.slice(0, 4)
                : report.missingFromNotes,
              encyclopediaSources: liveEncyclopediaEntries,
            };
          }
        } catch {
          // Keep the grounded local encyclopedia report.
        }
      }

      res.json({
        ok: true,
        engine: report.engine,
        data: report,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'CROSS_CHECK_FAILED', message: 'Cross-check unavailable.' });
    }
  };
  app.post('/api/encyclopedia/cross-check', handleEncyclopediaCrossCheck);
  app.post('/api/gemini/cross-check', handleEncyclopediaCrossCheck);

  // 11. Universal Auto-Sorting School Dump Inbox (F02, F03, F11)
  app.post('/api/gemini/sort-inbox', async (req, res) => {
    try {
      const { fileName, rawText, subjects, imageBase64, mimeType } = req.body ?? {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ ok: false, error: 'INVALID_FILE', message: 'File name required.' });
      }
      const prompt = `Classify this uploaded school document for auto-filing into one of the student's subjects: ${JSON.stringify(subjects ?? [])}.
File name: ${fileName}. Extracted/caption text: ${String(rawText ?? '').slice(0, 2000)}.
Detect subjectId, concise topic title, docType (board_scan | worksheet | graded_lek | homework | note), date (YYYY-MM-DD), and any quiet notes-vs-textbook typo/unit alerts.`;

      const input =
        imageBase64 && mimeType && ALLOWED_IMAGE_MIMES.has(mimeType)
          ? [
              { type: 'text', text: prompt },
              { type: 'image', data: imageBase64, mime_type: mimeType },
            ]
          : prompt;

      const raw = await runGeminiInteraction({
        input,
        system_instruction: 'You classify uploaded school materials into the correct subject hub. Return valid JSON matching the schema.',
        schema: {
          type: 'object',
          properties: {
            detectedSubjectId: { type: 'string' },
            detectedTopic: { type: 'string' },
            detectedDocType: { type: 'string' },
            detectedDate: { type: 'string' },
            previewSnippet: { type: 'string' },
          },
          required: ['detectedSubjectId', 'detectedTopic', 'detectedDocType', 'detectedDate', 'previewSnippet'],
        },
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'INBOX_SORT_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  // 12. 1-Tap Word Popover Definition (F43)
  app.post('/api/gemini/define', async (req, res) => {
    try {
      const { word, subjectName, classGrade, languageMode } = req.body ?? {};
      if (!word || typeof word !== 'string' || word.length > 120) {
        return res.status(400).json({ ok: false, error: 'INVALID_WORD', message: 'Word required.' });
      }
      const raw = await runGeminiInteraction({
        input: `Give a crisp 1-2 sentence school definition for "${word}" in ${subjectName || 'school'} tuned to Grade ${classGrade || 8} (${languageMode === 'de_only' ? 'German' : 'English with German Fachbegriff'}). Include a 1-line example.`,
        system_instruction: 'You provide concise grade-tuned school definitions. Return valid JSON matching the schema.',
        schema: {
          type: 'object',
          properties: {
            definition: { type: 'string' },
            example: { type: 'string' },
          },
          required: ['definition', 'example'],
        },
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'DEFINE_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

  return app;
}

function isStaticAssetPath(requestPath: string): boolean {
  if (requestPath.startsWith('/assets/')) return true;
  return /\.(?:js|mjs|cjs|css|map|json|webmanifest|svg|png|jpe?g|gif|webp|ico|woff2?|ttf|eot|txt|pdf)$/i.test(
    requestPath
  );
}

function attachSpaFallback(app: express.Express) {
  for (const staticDir of resolveClientStaticDirs()) {
    app.use(
      express.static(staticDir, {
        index: false,
        fallthrough: true,
        // Hashed Vite assets can be cached hard; HTML must stay fresh.
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
  }
  app.get(['/impressum', '/impressum/'], (req, res, next) => {
    for (const dir of resolveClientStaticDirs()) {
      const file = path.resolve(dir, 'impressum.html');
      if (!fs.existsSync(file)) continue;
      try {
        res.status(200).type('html').send(fs.readFileSync(file, 'utf8'));
      } catch (err) {
        next(err);
      }
      return;
    }
    next();
  });
  app.get(['/datenschutz', '/datenschutz/'], (req, res, next) => {
    for (const dir of resolveClientStaticDirs()) {
      const file = path.resolve(dir, 'datenschutz.html');
      if (!fs.existsSync(file)) continue;
      try {
        res.status(200).type('html').send(fs.readFileSync(file, 'utf8'));
      } catch (err) {
        next(err);
      }
      return;
    }
    next();
  });

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    // Missing JS/CSS/fonts must 404 — never return index.html as an asset.
    if (isStaticAssetPath(req.path)) {
      res.status(404).type('text').send('Not found');
      return;
    }
    const indexHtml = resolveClientIndexHtml();
    if (indexHtml) {
      res.sendFile(indexHtml, (err) => {
        if (!err) return;
        if (EMBEDDED_INDEX_HTML) {
          res.status(200).type('html').send(EMBEDDED_INDEX_HTML);
          return;
        }
        next(err);
      });
      return;
    }
    if (EMBEDDED_INDEX_HTML) {
      res.status(200).type('html').send(EMBEDDED_INDEX_HTML);
      return;
    }
    res.status(503).type('text').send('App shell is unavailable.');
  });
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    console.error(err);
    res.status(500).type('text').send('Request failed.');
  });
}

const isLocalDev = !isServerlessHost() && process.env.NODE_ENV !== 'production';
const app = createApp();
if (!isLocalDev) {
  attachSpaFallback(app);
}

async function bootLocal() {
  // Prefer the unified companion shell over the legacy React SPA for HTML routes.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api/')) return next();
    const cwd = process.cwd();
    if (req.path === '/companion-bridge.js' || req.path === '/zeno-core.js' || req.path === '/zeno-tw-modules.css' || req.path === '/encyclopedia-client.js' || req.path === '/study-pals.js') {
      const assetPath = path.join(cwd, 'companion', req.path.slice(1));
      if (fs.existsSync(assetPath)) return res.sendFile(assetPath);
    }
    if (req.path === '/impressum' || req.path === '/impressum/') {
      const file = path.join(cwd, 'companion', 'impressum.html');
      if (fs.existsSync(file)) return res.sendFile(file);
    }
    if (req.path === '/datenschutz' || req.path === '/datenschutz/') {
      const file = path.join(cwd, 'companion', 'datenschutz.html');
      if (fs.existsSync(file)) return res.sendFile(file);
    }
    if (
      req.path === '/' ||
      req.path === '/app' ||
      req.path.startsWith('/app/') ||
      req.path === '/index.html'
    ) {
      const companion = path.join(cwd, 'companion', 'index.html');
      if (fs.existsSync(companion)) return res.sendFile(companion);
    }
    return next();
  });

  if (isLocalDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }
  if (!isServerlessHost() && isCliEntry()) {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Lernheft server running on http://localhost:${PORT}`);
    });
  }
}

void bootLocal().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

export default app;
