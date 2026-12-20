import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_TEXT = 'gemini-helium';
const MODEL_PODCAST_TTS = 'gemini-3.8-flash-tts';
const MODEL_TRANSCRIBE = 'gemini-3.5-transcribe';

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
    sharedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    sharedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAi;
}

function getAudioGeminiClient(): GoogleGenAI | null {
  getGeminiClient();
  return sharedAudioAi;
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

  const request: any = {
    model: MODEL_TEXT,
    input: params.input,
    system_instruction: params.system_instruction,
    store: false,
  };

  if (params.thinking_level) {
    request.generation_config = { thinking_level: params.thinking_level };
  }

  if (params.schema) {
    request.response_format = {
      type: 'text',
      mime_type: 'application/json',
      schema: params.schema,
    };
  }

  const interaction = await withRetry(() => ai.interactions.create(request));
  return interaction.output_text?.trim() ?? '';
}

function mapGeminiError(err: any, fallbackCode: string) {
  if (err?.code === 'GEMINI_API_KEY_UNCONFIGURED') {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY_UNCONFIGURED',
        message: 'Add GEMINI_API_KEY in Settings > Secrets to enable live Gemini AI.',
      },
    };
  }
  const rawStatus = Number(err?.status) || 500;
  if (rawStatus === 400 || rawStatus === 403) {
    return {
      status: rawStatus,
      body: {
        error: 'API_KEY_INVALID',
        message: 'Gemini rejected the configured API key. Please check GEMINI_API_KEY in Settings > Secrets.',
      },
    };
  }
  if (rawStatus === 429) {
    return {
      status: 429,
      body: {
        error: 'RESOURCE_EXHAUSTED',
        message: 'Gemini quota temporarily reached. Please retry in a moment.',
      },
    };
  }
  return {
    status: 500,
    body: {
      error: fallbackCode,
      message: typeof err?.message === 'string' ? err.message : 'Request failed',
    },
  };
}

async function startServer() {
  const app = express();
  app.use(compression());
  app.use((_req, res, next) => {
    const isProd = process.env.NODE_ENV === 'production';
    res.setHeader(
      'Content-Security-Policy',
      isProd
        ? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
        : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
    );
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    next();
  });
  app.use(express.json({ limit: '18mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(getGeminiClient()),
    });
  });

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

  // 2. Red-Pen Paper Grader (Emits ONLY structured deduction marks—NEVER sums points or computes Note)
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
        input: `Student question (${subjectName} — ${unitName}): ${question.trim()}\n\nGrounded uploaded sources:\n${JSON.stringify(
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
        subjectName,
        unitName,
        question,
        mode,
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

      const levelNote = `Adaptive level: ${adaptiveMode || 'builder'}, override: ${complexityOverride || 'my_grade'}, language: ${languageMode || 'en_de'}.`;
      const prompt = `You are a grounded school tutor for ${subjectName} (${unitName}). ${modeGuide} ${levelNote}
ALWAYS cite uploaded source pages in brackets like [AB S. 2]. NEVER compute exam grades.
Uploaded sources context: ${JSON.stringify(sources ?? []).slice(0, 6000)}
Student question: ${question}`;

      const input =
        imageBase64 && mimeType
          ? [
              { type: 'text', text: prompt },
              { type: 'image', data: imageBase64, mime_type: mimeType },
            ]
          : prompt;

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
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err: any) {
      const mapped = mapGeminiError(err, 'TUTOR_FAILED');
      res.status(mapped.status).json(mapped.body);
    }
  });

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

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lernheft server running on http://localhost:${PORT}`);
  });
}

startServer();
