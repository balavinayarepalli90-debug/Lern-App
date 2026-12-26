import type { Request, Response } from 'express';
import { ALLOWED_IMAGE_MIMES, LIMITS } from './config';
import {
  cleanBase64,
  mapGeminiError,
  runGeminiJson,
  safeJsonParse,
  type ContentBlock,
} from './gemini';

interface TutorBody {
  purpose?: string;
  subjectId?: string;
  subjectCode?: string;
  subject?: string;
  subjectName?: string;
  unitName?: string;
  topic?: string;
  term?: string;
  weakSpot?: string;
  question?: string;
  grade?: string | number;
  mode?: string;
  style?: string;
  depth?: string;
  studyPal?: string;
  adaptiveMode?: string;
  complexityOverride?: string;
  languageMode?: string;
  lang?: string;
  count?: number;
  taskCount?: number;
  durationMin?: number;
  afbMode?: string;
  gradingScale?: string;
  tasks?: unknown[];
  answers?: unknown[];
  sources?: unknown[];
  imageBase64?: string;
  mimeType?: string;
}

function resolveLangInstruction(body: TutorBody): string {
  const mode = String(body.languageMode || body.lang || 'en_de').toLowerCase();
  if (mode === 'de_only' || mode === 'de') {
    return 'Respond in clear German tailored to German Gymnasium students, using exact German Fachbegriffe.';
  }
  return 'Respond in clear English while quoting exact German school Fachbegriffe where helpful.';
}

function resolvePalGuide(studyPal?: string): string {
  const pal = String(studyPal || '').toLowerCase();
  if (pal === 'milo') {
    return 'Companion style: Milo (practical, dry-warm, concise). Lead with the concrete formula or rule, call out units and signs, and use clean numbered steps. Never use em-dashes.';
  }
  if (pal === 'sora') {
    return 'Companion style: Sora (gentle, curious, Socratic). Open with a calm intuitive hook, break big ideas into small steps, and keep an encouraging peer tone. Never use em-dashes.';
  }
  return 'Keep tone calm, concise, and clear. Never use em-dashes.';
}

/**
 * Shared handler for POST /api/gemini/tutor and POST /api/tutor.
 * Supports general tutor chat as well as purpose-routed payloads
 * actively called by companion/index.html:
 *   - flashcards
 *   - probe_lek_miniquiz
 *   - probe_lek_exam
 *   - probe_lek_grade
 *   - whiteboard_commands
 *   - whiteboard_lesson
 */
export async function handleTutor(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as TutorBody;
  const purpose = String(body.purpose || 'tutor').trim().toLowerCase();
  const subjectLabel = String(body.subjectName || body.subject || body.subjectCode || body.subjectId || 'General').slice(0, 120);
  const topicLabel = String(body.topic || body.unitName || body.term || '').slice(0, 300);
  const gradeLabel = body.grade !== undefined ? String(body.grade).slice(0, 40) : '8';
  const langGuide = resolveLangInstruction(body);
  const palGuide = resolvePalGuide(body.studyPal || body.style);

  try {
    // 1. Flashcards generation (companion/index.html)
    if (purpose === 'flashcards') {
      const count = Math.min(12, Math.max(1, Number(body.count) || 5));
      const focus = String(body.term || topicLabel || body.question || '').trim();
      if (!focus) {
        res.status(400).json({ ok: false, error: 'INVALID_TOPIC', message: 'Topic or term is required.' });
        return;
      }

      const raw = await runGeminiJson({
        input: `Create ${count} high-quality study flashcards for subject "${subjectLabel}", grade ${gradeLabel}, topic "${focus.slice(0, LIMITS.maxPromptChars)}". ${langGuide}`,
        systemInstruction:
          'You create concise, accurate school flashcards. Return valid JSON matching the schema. Never use em-dashes.',
        schema: {
          type: 'object',
          properties: {
            deck: {
              type: 'object',
              properties: {
                cards: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      front: { type: 'string' },
                      back: { type: 'string' },
                      hint: { type: 'string' },
                      fachbegriff: { type: 'string' },
                    },
                    required: ['front', 'back'],
                  },
                },
              },
              required: ['cards'],
            },
          },
          required: ['deck'],
        },
      });

      const parsed = safeJsonParse<Record<string, unknown>>(raw);
      if (!parsed || !parsed.deck) {
        res.status(502).json({ ok: false, error: 'INVALID_MODEL_JSON', message: 'Flashcard response could not be parsed.' });
        return;
      }
      res.json({ ok: true, engine: 'gemini', data: parsed });
      return;
    }

    // 2. 3-Question Probe-LEK Mini-Quiz (companion/index.html)
    if (purpose === 'probe_lek_miniquiz') {
      const weakSpot = String(body.weakSpot || topicLabel || body.question || '').trim();
      if (!weakSpot) {
        res.status(400).json({ ok: false, error: 'INVALID_TOPIC', message: 'Topic or weakSpot is required.' });
        return;
      }

      const raw = await runGeminiJson({
        input: `Create a 3-question multiple-choice diagnostic mini-quiz for subject "${subjectLabel}", topic "${topicLabel}", weak spot "${weakSpot.slice(0, 1200)}". ${langGuide}`,
        systemInstruction:
          'Generate exactly 3 clear multiple-choice questions with 4 distinct options each, 0-based correctIndex, and a short explanation. Return valid JSON only. Never use em-dashes.',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  q: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['q', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      });

      const parsed = safeJsonParse<{ questions?: unknown[] }>(raw);
      if (!parsed || !Array.isArray(parsed.questions)) {
        res.status(502).json({ ok: false, error: 'INVALID_MODEL_JSON', message: 'Mini-quiz response could not be parsed.' });
        return;
      }
      res.json({ ok: true, engine: 'gemini', data: parsed });
      return;
    }

    // 3. Probe-LEK Exam generator (companion/index.html)
    if (purpose === 'probe_lek_exam') {
      const taskCount = Math.min(8, Math.max(3, Number(body.taskCount) || 5));
      const durationMin = Math.min(90, Math.max(10, Number(body.durationMin) || 30));
      const raw = await runGeminiJson({
        input: `Generate a realistic Probe-LEK practice exam for "${subjectLabel}", grade ${gradeLabel}, topic "${topicLabel || subjectLabel}", duration ${durationMin} min, AFB mode "${body.afbMode || 'balanced'}", taskCount ${taskCount}. ${langGuide}`,
        systemInstruction:
          'Create realistic German Gymnasium exam tasks mixing types "mc", "calc", and "written". Assign point weights and concise expected answers. Return valid JSON matching the schema. Never use em-dashes.',
        schema: {
          type: 'object',
          properties: {
            exam: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                durationMin: { type: 'integer' },
                tasks: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      type: { type: 'string' },
                      operator: { type: 'string' },
                      prompt: { type: 'string' },
                      points: { type: 'number' },
                      options: { type: 'array', items: { type: 'string' } },
                      answerKey: { type: 'string' },
                      hint: { type: 'string' },
                    },
                    required: ['id', 'type', 'prompt', 'points', 'answerKey'],
                  },
                },
              },
              required: ['title', 'durationMin', 'tasks'],
            },
          },
          required: ['exam'],
        },
        timeoutMs: LIMITS.mediaTimeoutMs,
      });

      const parsed = safeJsonParse<Record<string, unknown>>(raw);
      if (!parsed || !parsed.exam) {
        res.status(502).json({ ok: false, error: 'INVALID_MODEL_JSON', message: 'Exam response could not be parsed.' });
        return;
      }
      res.json({ ok: true, engine: 'gemini', data: parsed });
      return;
    }

    // 4. Probe-LEK Grading (companion/index.html)
    if (purpose === 'probe_lek_grade') {
      if (!Array.isArray(body.tasks) || body.tasks.length === 0) {
        res.status(400).json({ ok: false, error: 'INVALID_TASKS', message: 'tasks array is required.' });
        return;
      }
      const payloadStr = JSON.stringify({
        subject: subjectLabel,
        topic: topicLabel,
        grade: gradeLabel,
        gradingScale: body.gradingScale || 'german_1_6',
        tasks: body.tasks,
        answers: body.answers ?? [],
      }).slice(0, 12_000);

      const raw = await runGeminiJson({
        input: `Grade this Probe-LEK submission objectively and return structured task feedback. ${langGuide}\n\n${payloadStr}`,
        systemInstruction:
          'You are a fair German Gymnasium teacher. Grade each task against its points, give specific actionable feedback, and include short Korrekturzeichen codes when relevant. Return valid JSON only. Never use em-dashes.',
        schema: {
          type: 'object',
          properties: {
            result: {
              type: 'object',
              properties: {
                totalScore: { type: 'number' },
                maxScore: { type: 'number' },
                summary: { type: 'string' },
                tasks: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      score: { type: 'number' },
                      maxPoints: { type: 'number' },
                      feedback: { type: 'string' },
                      korrekturzeichen: { type: 'string' },
                    },
                    required: ['id', 'score', 'maxPoints', 'feedback'],
                  },
                },
              },
              required: ['totalScore', 'maxScore', 'summary', 'tasks'],
            },
          },
          required: ['result'],
        },
        timeoutMs: LIMITS.mediaTimeoutMs,
      });

      const parsed = safeJsonParse<Record<string, unknown>>(raw);
      if (!parsed || !parsed.result) {
        res.status(502).json({ ok: false, error: 'INVALID_MODEL_JSON', message: 'Grading response could not be parsed.' });
        return;
      }
      res.json({ ok: true, engine: 'gemini', data: parsed });
      return;
    }

    // 5. Whiteboard drawing commands (companion/index.html)
    if (purpose === 'whiteboard_commands') {
      const instruction = String(body.question || '').trim();
      if (!instruction || instruction.length > LIMITS.maxPromptChars * 2) {
        res.status(400).json({ ok: false, error: 'INVALID_QUESTION', message: 'Drawing instruction is required.' });
        return;
      }
      const raw = await runGeminiJson({
        input: `${instruction}\n\nTopic: ${topicLabel}`,
        systemInstruction:
          'Return a JSON object with a "reply" field containing valid JSON drawing commands as requested by the prompt. Never wrap in prose outside JSON.',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
          },
          required: ['reply'],
        },
      });
      const parsed = safeJsonParse<{ reply?: string }>(raw);
      const reply = parsed?.reply ?? raw;
      res.json({ ok: true, engine: 'gemini', data: { reply, citations: [] } });
      return;
    }

    // 6. Whiteboard structured lesson
    if (purpose === 'whiteboard_lesson') {
      const question = String(body.question || topicLabel || '').trim();
      if (!question || question.length > LIMITS.maxPromptChars) {
        res.status(400).json({ ok: false, error: 'INVALID_QUESTION', message: 'Question must be 1 to 4000 characters.' });
        return;
      }
      const raw = await runGeminiJson({
        input: `Create a short step-by-step whiteboard lesson for "${subjectLabel}" (Grade ${gradeLabel}): ${question}. ${langGuide} ${palGuide}`,
        systemInstruction:
          'Return structured whiteboard lesson JSON with a concise reply summary and 3 to 5 sequential steps. Never use em-dashes.',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            text: { type: 'string' },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  content: { type: 'string' },
                },
                required: ['title', 'content'],
              },
            },
            citations: { type: 'array', items: { type: 'string' } },
          },
          required: ['reply', 'steps', 'citations'],
        },
      });
      const parsed = safeJsonParse<Record<string, unknown>>(raw);
      if (!parsed) {
        res.status(502).json({ ok: false, error: 'INVALID_MODEL_JSON', message: 'Lesson response could not be parsed.' });
        return;
      }
      res.json({ ok: true, engine: 'gemini', data: parsed });
      return;
    }

    // 7. Standard grounded Tutor Chat (POST /api/gemini/tutor and POST /api/tutor)
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question || question.length > LIMITS.maxPromptChars) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_QUESTION',
        message: `Question is required and must be at most ${LIMITS.maxPromptChars} characters.`,
      });
      return;
    }

    if (body.imageBase64 && (!body.mimeType || !ALLOWED_IMAGE_MIMES.has(body.mimeType))) {
      res.status(400).json({
        ok: false,
        error: 'UNSUPPORTED_FILE',
        message: 'Unsupported image or PDF MIME type.',
      });
      return;
    }

    const modeGuide =
      body.mode === 'guide_me'
        ? 'Use Socratic Guide Me mode: give a warm, clear 2-step hint and end with 1 short guiding question so the student discovers the answer.'
        : 'Use Quick Answer mode: give a crisp, accurate answer in 3 to 5 sentences with the exact German Fachbegriffe.';

    const depth = String(body.depth || body.adaptiveMode || 'builder');
    const override = String(body.complexityOverride || 'my_grade');
    const sourcesSnippet = JSON.stringify(Array.isArray(body.sources) ? body.sources : []).slice(
      0,
      LIMITS.maxSourcesChars
    );

    const prompt = [
      `You are a school tutor for ${subjectLabel}${topicLabel ? ` (${topicLabel})` : ''}, Grade ${gradeLabel}.`,
      modeGuide,
      palGuide,
      langGuide,
      `Adaptive level: ${depth}, override: ${override}.`,
      'Cite provided uploaded sources in brackets like [AB S. 2] ONLY when actually present in the context below. Never invent citations or exam grades.',
      `Uploaded sources context: ${sourcesSnippet}`,
      `Student question: ${question}`,
    ].join('\n');

    const input: string | ContentBlock[] =
      body.imageBase64 && body.mimeType
        ? [
            { type: 'text', text: prompt },
            {
              type: body.mimeType === 'application/pdf' ? 'document' : 'image',
              data: cleanBase64(body.imageBase64),
              mime_type: body.mimeType,
            },
          ]
        : prompt;

    const raw = await runGeminiJson({
      input,
      systemInstruction:
        'You are a careful, honest German Gymnasium tutor. Return valid JSON matching the schema. Never invent source citations. Never use em-dashes.',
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

    const parsed = safeJsonParse<{
      reply?: string;
      citations?: string[];
      diagramHint?: string;
    }>(raw);

    if (!parsed || typeof parsed.reply !== 'string') {
      res.status(502).json({
        ok: false,
        error: 'INVALID_MODEL_JSON',
        message: 'Gemini returned an unexpected response format.',
      });
      return;
    }

    const citations = Array.isArray(parsed.citations)
      ? parsed.citations.filter((c): c is string => typeof c === 'string')
      : [];

    res.json({
      ok: true,
      engine: 'gemini',
      data: {
        reply: parsed.reply,
        citations,
        ...(typeof parsed.diagramHint === 'string' && parsed.diagramHint
          ? { diagramHint: parsed.diagramHint }
          : {}),
      },
    });
  } catch (err) {
    const mapped = mapGeminiError(err, 'TUTOR_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}
