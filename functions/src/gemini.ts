import { GoogleGenAI } from '@google/genai';
import { GEMINI_API_KEY, LIMITS, MODELS } from './config';

let cachedKey: string | null = null;
let sharedAi: GoogleGenAI | null = null;
let sharedAudioAi: GoogleGenAI | null = null;

export function readGeminiApiKey(): string | null {
  let raw = '';
  try {
    raw = GEMINI_API_KEY.value() || '';
  } catch {
    raw = process.env.GEMINI_API_KEY || '';
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'MY_GEMINI_API_KEY' || trimmed === 'REPLACE_ME') {
    return null;
  }
  return trimmed;
}

export function isGeminiConfigured(): boolean {
  return Boolean(readGeminiApiKey());
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = readGeminiApiKey();
  if (!apiKey) return null;
  if (!sharedAi || cachedKey !== apiKey) {
    cachedKey = apiKey;
    sharedAi = new GoogleGenAI({ apiKey });
    sharedAudioAi = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  }
  return sharedAi;
}

export function getAudioGeminiClient(): GoogleGenAI | null {
  getGeminiClient();
  return sharedAudioAi;
}

export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = Number((err as { status?: number; code?: number })?.status);
      const retryable = status === 429 || status === 500 || status === 503;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 350 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }
  throw lastError;
}

export type ContentBlock =
  | string
  | { type: 'text'; text: string }
  | { type: 'image' | 'document' | 'audio'; data: string; mime_type: string };

function toGenerateContents(input: string | ContentBlock[]): unknown {
  if (typeof input === 'string') return input;
  return input.map((block) => {
    if (typeof block === 'string') return { text: block };
    if (block.type === 'text') return { text: block.text };
    return {
      inlineData: {
        mimeType: block.mime_type || 'application/octet-stream',
        data: block.data,
      },
    };
  });
}

export async function runGeminiJson(params: {
  input: string | ContentBlock[];
  systemInstruction: string;
  schema?: Record<string, unknown>;
  timeoutMs?: number;
  model?: string;
}): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error('GEMINI_API_KEY_UNCONFIGURED') as Error & { code?: string };
    err.code = 'GEMINI_API_KEY_UNCONFIGURED';
    throw err;
  }

  const config: Record<string, unknown> = {
    systemInstruction: params.systemInstruction,
  };
  if (params.schema) {
    config.responseMimeType = 'application/json';
    config.responseSchema = params.schema;
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? LIMITS.textTimeoutMs
  );

  try {
    const resp = await withRetry(() =>
      ai.models.generateContent({
        model: params.model ?? MODELS.text,
        contents: toGenerateContents(params.input) as never,
        config: {
          ...config,
          abortSignal: controller.signal,
        } as never,
      })
    );
    const text = resp.text?.trim() ?? '';
    if (!text) {
      const err = new Error('GEMINI_EMPTY_RESPONSE') as Error & { code?: string };
      err.code = 'GEMINI_EMPTY_RESPONSE';
      throw err;
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

export function safeJsonParse<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim()) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function mapGeminiError(
  err: unknown,
  fallbackCode: string
): { status: number; body: { ok: false; error: string; message: string } } {
  const e = err as { code?: string; status?: number; name?: string; message?: string };

  if (e?.code === 'GEMINI_API_KEY_UNCONFIGURED') {
    return {
      status: 503,
      body: {
        ok: false,
        error: 'GEMINI_API_KEY_UNCONFIGURED',
        message: 'Live AI is not configured on this server. Set the GEMINI_API_KEY secret.',
      },
    };
  }

  if (e?.name === 'AbortError' || /abort|timeout/i.test(String(e?.message || ''))) {
    return {
      status: 504,
      body: {
        ok: false,
        error: 'GEMINI_TIMEOUT',
        message: 'The AI request timed out. Please try again.',
      },
    };
  }

  if (e?.code === 'GEMINI_EMPTY_RESPONSE') {
    return {
      status: 502,
      body: {
        ok: false,
        error: 'GEMINI_EMPTY_RESPONSE',
        message: 'Gemini returned an empty response. Please try again.',
      },
    };
  }

  const rawStatus = Number(e?.status) || 0;
  if (rawStatus === 429) {
    return {
      status: 429,
      body: {
        ok: false,
        error: 'RESOURCE_EXHAUSTED',
        message: 'AI quota temporarily reached. Please retry in a moment.',
      },
    };
  }
  if (rawStatus === 400 || rawStatus === 403) {
    return {
      status: rawStatus,
      body: {
        ok: false,
        error: 'GEMINI_REQUEST_REJECTED',
        message: 'Gemini rejected the request configuration or API key.',
      },
    };
  }

  return {
    status: 502,
    body: {
      ok: false,
      error: fallbackCode,
      message: 'Live AI request failed. Please try again shortly.',
    },
  };
}

export function cleanBase64(data: string): string {
  const idx = data.indexOf(',');
  return idx >= 0 ? data.slice(idx + 1).trim() : data.trim();
}
