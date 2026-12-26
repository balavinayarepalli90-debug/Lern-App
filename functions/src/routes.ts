import type { Request, Response } from 'express';
import { ALLOWED_AUDIO_MIMES, ALLOWED_IMAGE_MIMES, LIMITS, MODELS } from './config';
import {
  cleanBase64,
  getAudioGeminiClient,
  getGeminiClient,
  mapGeminiError,
  runGeminiJson,
  safeJsonParse,
  withRetry,
  type ContentBlock,
} from './gemini';

function respondJsonResult(res: Response, raw: string, fallbackCode: string): void {
  const parsed = safeJsonParse<Record<string, unknown>>(raw);
  if (!parsed) {
    res.status(502).json({
      ok: false,
      error: fallbackCode,
      message: 'Gemini returned an invalid JSON payload.',
    });
    return;
  }
  res.json({ ok: true, data: parsed });
}

// 1. Blackboard & Worksheet Scanner OCR + Formula Transcription
export async function handleScan(req: Request, res: Response): Promise<void> {
  try {
    const { imageBase64, mimeType, subjectName, unitName, fileName } = req.body ?? {};
    if (typeof subjectName !== 'string' || !subjectName.trim()) {
      res.status(400).json({ ok: false, error: 'INVALID_SUBJECT', message: 'Missing subjectName.' });
      return;
    }

    const contentBlocks: ContentBlock[] = [];
    if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
      const safeMime =
        typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType)
          ? mimeType
          : 'image/jpeg';
      contentBlocks.push({
        type: safeMime === 'application/pdf' ? 'document' : 'image',
        mime_type: safeMime,
        data: cleanBase64(imageBase64),
      });
    }
    contentBlocks.push({
      type: 'text',
      text: `Transcribe this German Gymnasium ${subjectName} (${unitName || 'current unit'}) board/worksheet image (${fileName || 'scan'}). Extract exact formulas, SI units, German Fachbegriffe, and a concise summary.`,
    });

    const raw = await runGeminiJson({
      input: contentBlocks,
      systemInstruction:
        'You transcribe German Gymnasium worksheets and blackboards accurately. Preserve formulas, SI units, and German Fachbegriffe. Return valid JSON only.',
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
      timeoutMs: LIMITS.mediaTimeoutMs,
    });

    respondJsonResult(res, raw, 'SCAN_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'SCAN_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 2. Red-Pen Paper Grader (structured deduction marks only)
export async function handleGrade(req: Request, res: Response): Promise<void> {
  try {
    const { subjectName, tasks, teacherDna, gradingMode } = req.body ?? {};
    if (!Array.isArray(tasks) || tasks.length === 0) {
      res.status(400).json({ ok: false, error: 'INVALID_TASKS', message: 'Missing tasks to grade.' });
      return;
    }

    const prompt = JSON.stringify({
      subjectName,
      gradingMode,
      teacherDna,
      tasks: tasks.map((t: Record<string, unknown>) => ({
        aufgabeId: t.aufgabeId,
        operator: t.operator,
        promptDe: t.promptDe,
        maxPoints: t.maxPoints,
        studentAnswer: t.studentAnswer,
        sourceCitation: t.sourceCitation,
      })),
    }).slice(0, 14_000);

    const raw = await runGeminiJson({
      input: `Grade these German Gymnasium Probe-LEK tasks and emit structured Korrekturzeichen deduction marks ONLY. Do not sum totals or compute Note grades.\n\n${prompt}`,
      systemInstruction:
        'You are a calibrated German Gymnasium grader. Emit structured deduction marks per Aufgabe using margin Korrekturzeichen ("ok", "~", "f", "F", "Einheit!", "AS!", "R", "G", "A", "welche?", "Rechenweg?", "Trennung 0"). Penalty values must be negative numbers in 0.5 increments (or 0 for no deduction). Never sum total scores or compute Note 1-6.',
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
      timeoutMs: LIMITS.mediaTimeoutMs,
    });

    respondJsonResult(res, raw, 'GRADE_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'GRADE_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 3. Probe-LEK Generator
export async function handleGenerateExam(req: Request, res: Response): Promise<void> {
  try {
    const { subjectName, unitName, topics, teacherDna, sources } = req.body ?? {};
    const raw = await runGeminiJson({
      input: `Generate a realistic German Gymnasium Probe-LEK for ${subjectName || 'General'} (${unitName || ''}). Topics: ${JSON.stringify(topics ?? [])}. Teacher DNA: ${JSON.stringify(teacherDna ?? {})}. Cite only these uploaded sources: ${JSON.stringify(sources ?? []).slice(0, LIMITS.maxSourcesChars)}.`,
      systemInstruction:
        'Create 4 realistic numbered German Gymnasium exam tasks (Aufgabe 1, 2a, 2b, 3) with Operatoren, realistic point weights, source citations from provided sources only, and model answers. Never invent teacher names or grades. Return valid JSON only.',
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
      timeoutMs: LIMITS.mediaTimeoutMs,
    });

    respondJsonResult(res, raw, 'EXAM_GEN_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'EXAM_GEN_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 4. Study Assist (podcast, feynman, catchup, voice_dump, memory_hook, oral_eval)
export async function handleStudyAssist(req: Request, res: Response): Promise<void> {
  try {
    const { mode, payload } = req.body ?? {};
    if (typeof mode !== 'string' || !mode.trim()) {
      res.status(400).json({ ok: false, error: 'INVALID_MODE', message: 'Missing mode.' });
      return;
    }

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
        required: [
          'topicTitle',
          'frontDe',
          'frontEn',
          'backDe',
          'backEn',
          'fachbegriffe',
          'hint1',
          'hint2',
        ],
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
        required: [
          'clarityFeedback',
          'usedFachbegriffe',
          'missingFachbegriffe',
          'upgradeTip',
        ],
      };
    }

    const raw = await runGeminiJson({
      input: `Task mode: ${mode}\nContext:\n${JSON.stringify(payload ?? {}).slice(0, 10_000)}`,
      systemInstruction:
        'You are a concise German Gymnasium study coach. Return strict JSON matching the schema. Never use em-dashes.',
      schema,
    });

    respondJsonResult(res, raw, 'ASSIST_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'ASSIST_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 5. Streaming Ask-Notes (SSE)
export async function handleAskNotes(req: Request, res: Response): Promise<void> {
  try {
    const { question, subjectName, unitName, languageMode, teacherName, sources } = req.body ?? {};
    if (typeof question !== 'string' || !question.trim() || question.length > LIMITS.maxPromptChars) {
      res.status(400).json({ ok: false, error: 'INVALID_QUESTION', message: 'Missing or oversized question.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY_UNCONFIGURED',
        message: 'Set GEMINI_API_KEY secret to stream live answers.',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const langInstruction =
      languageMode === 'de_only'
        ? 'Answer in crisp German Gymnasium style with exact Fachbegriffe.'
        : 'Explain in clear English while quoting exact German Fachbegriffe.';

    const stream = await ai.models.generateContentStream({
      model: MODELS.text,
      contents: `Student question (${subjectName || 'General'} - ${unitName || ''}): ${question.trim()}\n\nUploaded sources:\n${JSON.stringify(sources ?? []).slice(0, LIMITS.maxSourcesChars)}`,
      config: {
        systemInstruction: `You are a calm Socratic study coach for ${teacherName || 'the class teacher'}. Stay anchored to provided sources and cite exact pages ONLY if given. Keep replies concise (4 to 6 short lines) and end with 1 quick self-check question. ${langInstruction}`,
      },
    });

    for await (const chunk of stream) {
      const delta = chunk.text;
      if (delta) {
        res.write(`data: ${JSON.stringify({ delta })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    if (!res.headersSent) {
      const mapped = mapGeminiError(err, 'ASK_NOTES_FAILED');
      res.status(mapped.status).json(mapped.body);
    } else {
      res.write(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`);
      res.end();
    }
  }
}

// 6. Dual-Speaker Podcast TTS
export async function handlePodcastAudio(req: Request, res: Response): Promise<void> {
  try {
    const { lines } = req.body ?? {};
    if (!Array.isArray(lines) || lines.length === 0) {
      res.status(400).json({ ok: false, error: 'INVALID_LINES', message: 'Missing podcast lines.' });
      return;
    }

    const audioAi = getAudioGeminiClient();
    if (!audioAi) {
      res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY_UNCONFIGURED',
        message: 'Set GEMINI_API_KEY secret for Gemini TTS audio.',
      });
      return;
    }

    const script = lines
      .slice(0, 8)
      .map((line: { speaker?: string; text?: string }) => {
        const speaker = line.speaker === 'Ben' ? 'Ben' : 'Lina';
        return `${speaker}: ${String(line.text || '').slice(0, 320)}`;
      })
      .join('\n');

    const resp = await withRetry(() =>
      audioAi.models.generateContent({
        model: MODELS.tts,
        contents: script,
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                { speaker: 'Lina', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
                { speaker: 'Ben', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
              ],
            },
          },
        } as never,
      })
    );

    const part = resp.candidates?.[0]?.content?.parts?.[0] as
      | { inlineData?: { data?: string; mimeType?: string } }
      | undefined;

    if (!part?.inlineData?.data) {
      res.status(502).json({ ok: false, error: 'TTS_EMPTY', message: 'No audio returned by TTS model.' });
      return;
    }

    res.json({
      ok: true,
      data: {
        mimeType: part.inlineData.mimeType || 'audio/wav',
        audioBase64: part.inlineData.data,
      },
    });
  } catch (err) {
    const mapped = mapGeminiError(err, 'PODCAST_TTS_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 7. Audio Transcription
export async function handleTranscribe(req: Request, res: Response): Promise<void> {
  try {
    const { audioBase64, mimeType, languageHint } = req.body ?? {};
    if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
      res.status(400).json({ ok: false, error: 'INVALID_AUDIO', message: 'Missing audioBase64.' });
      return;
    }

    const safeMime =
      typeof mimeType === 'string' && ALLOWED_AUDIO_MIMES.has(mimeType.split(';')[0])
        ? mimeType.split(';')[0]
        : 'audio/webm';

    const transcript = await runGeminiJson({
      input: [
        { type: 'audio', data: cleanBase64(audioBase64), mime_type: safeMime },
        {
          type: 'text',
          text: `Transcribe this student study recording faithfully (${languageHint || 'German / English with Fachbegriffe'}). Return plain transcript text only.`,
        },
      ],
      systemInstruction: 'Return only the faithful plain-text transcript.',
      model: MODELS.transcribe,
      timeoutMs: LIMITS.mediaTimeoutMs,
    });

    res.json({ ok: true, data: { transcript } });
  } catch (err) {
    const mapped = mapGeminiError(err, 'TRANSCRIBE_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 8. Mistake Boss Fresh Variation Generator
export async function handleFreshVariation(req: Request, res: Response): Promise<void> {
  try {
    const { subjectName, unitName, weakSpot } = req.body ?? {};
    if (!weakSpot) {
      res.status(400).json({ ok: false, error: 'INVALID_WEAKSPOT', message: 'Missing weakSpot.' });
      return;
    }

    const raw = await runGeminiJson({
      input: `Create a fresh variation for ${subjectName || 'General'} (${unitName || ''}) targeting (${weakSpot.korrekturzeichen || 'concept'}) different from: "${String(weakSpot.variationPromptDe || '').slice(0, 600)}".`,
      systemInstruction:
        'Generate one fresh variation with clean numbers, short DE/EN prompts, an expected short answer key, and a 1-line hint. Return valid JSON only.',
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

    respondJsonResult(res, raw, 'VARIATION_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'VARIATION_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 9. Teacher DNA Auto-Extractor
export async function handleAnalyzeTeacherDna(req: Request, res: Response): Promise<void> {
  try {
    const { imageBase64, mimeType, fileName, subjectName, currentDna } = req.body ?? {};
    const contentBlocks: ContentBlock[] = [];
    if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
      const safeMime =
        typeof mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType)
          ? mimeType
          : 'image/jpeg';
      contentBlocks.push({
        type: safeMime === 'application/pdf' ? 'document' : 'image',
        mime_type: safeMime,
        data: cleanBase64(imageBase64),
      });
    }
    contentBlocks.push({
      type: 'text',
      text: `Analyze this returned graded ${subjectName || 'school'} exam (${fileName || 'past_test'}) and update Teacher DNA profile habits. Current profile: ${JSON.stringify(currentDna ?? {}).slice(0, 3000)}.`,
    });

    const raw = await runGeminiJson({
      input: contentBlocks,
      systemInstruction:
        'Calibrate German Gymnasium Teacher DNA profiles from real returned exams. Return valid JSON matching the schema.',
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
      timeoutMs: LIMITS.mediaTimeoutMs,
    });

    respondJsonResult(res, raw, 'DNA_ANALYZE_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'DNA_ANALYZE_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 10. Auto-Sorting School Dump Inbox
export async function handleSortInbox(req: Request, res: Response): Promise<void> {
  try {
    const { fileName, rawText, subjects, imageBase64, mimeType } = req.body ?? {};
    if (!fileName || typeof fileName !== 'string') {
      res.status(400).json({ ok: false, error: 'INVALID_FILE', message: 'File name required.' });
      return;
    }

    const prompt = `Classify this uploaded school document into one of these subjects: ${JSON.stringify(subjects ?? [])}.\nFile name: ${fileName.slice(0, 200)}.\nText: ${String(rawText ?? '').slice(0, 2000)}.\nDetect subjectId, concise topic title, docType (board_scan | worksheet | graded_lek | homework | note), date (YYYY-MM-DD), and preview snippet.`;

    const input: string | ContentBlock[] =
      typeof imageBase64 === 'string' &&
      imageBase64.length > 0 &&
      typeof mimeType === 'string' &&
      ALLOWED_IMAGE_MIMES.has(mimeType)
        ? [
            { type: 'text', text: prompt },
            {
              type: mimeType === 'application/pdf' ? 'document' : 'image',
              data: cleanBase64(imageBase64),
              mime_type: mimeType,
            },
          ]
        : prompt;

    const raw = await runGeminiJson({
      input,
      systemInstruction: 'Classify uploaded school materials into the correct subject hub. Return valid JSON only.',
      schema: {
        type: 'object',
        properties: {
          detectedSubjectId: { type: 'string' },
          detectedTopic: { type: 'string' },
          detectedDocType: { type: 'string' },
          detectedDate: { type: 'string' },
          previewSnippet: { type: 'string' },
        },
        required: [
          'detectedSubjectId',
          'detectedTopic',
          'detectedDocType',
          'detectedDate',
          'previewSnippet',
        ],
      },
    });

    respondJsonResult(res, raw, 'INBOX_SORT_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'INBOX_SORT_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 11. 1-Tap Word Popover Definition
export async function handleDefine(req: Request, res: Response): Promise<void> {
  try {
    const { word, subjectName, classGrade, languageMode } = req.body ?? {};
    if (!word || typeof word !== 'string' || word.length > LIMITS.maxWordChars) {
      res.status(400).json({ ok: false, error: 'INVALID_WORD', message: 'Valid word is required.' });
      return;
    }

    const raw = await runGeminiJson({
      input: `Give a crisp 1 to 2 sentence school definition for "${word.trim()}" in ${subjectName || 'school'} tuned to Grade ${classGrade || 8} (${languageMode === 'de_only' ? 'German' : 'English with German Fachbegriff'}). Include a 1-line example.`,
      systemInstruction: 'Provide concise grade-tuned school definitions. Return valid JSON only.',
      schema: {
        type: 'object',
        properties: {
          definition: { type: 'string' },
          example: { type: 'string' },
        },
        required: ['definition', 'example'],
      },
    });

    respondJsonResult(res, raw, 'DEFINE_FAILED');
  } catch (err) {
    const mapped = mapGeminiError(err, 'DEFINE_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}

// 12. Encyclopedia search stub (client falls back to static /data/encyclopedias/*.json when hits is empty)
export function handleEncyclopediaSearch(req: Request, res: Response): void {
  const subjectId = String(req.body?.subjectId || req.body?.subjectCode || '').trim();
  res.json({
    ok: true,
    subjectId,
    hits: [],
    note: 'Static encyclopedia JSON is served from Hosting under /data/encyclopedias/.',
  });
}

// 13. Encyclopedia cross-check endpoint (honest response, no fake grounded claims)
export async function handleCrossCheck(req: Request, res: Response): Promise<void> {
  try {
    const { subjectId, subjectName, unitName, question, languageMode, notes } = req.body ?? {};
    const safeNotes = Array.isArray(notes) ? notes.slice(0, 24) : [];
    const safeLang = languageMode === 'de_only' ? 'de_only' : 'en_de';

    if (!safeNotes.length && !question) {
      res.status(400).json({ ok: false, error: 'INVALID_INPUT', message: 'Notes or question required.' });
      return;
    }

    const raw = await runGeminiJson({
      input: `Review these student notes for subject "${subjectName || subjectId || 'General'}", unit "${unitName || ''}", question "${String(question || '').slice(0, 1200)}". Language: ${safeLang}.\nNotes: ${JSON.stringify(safeNotes).slice(0, 6000)}\nNote: No server-side encyclopedia index is attached to this Cloud Function yet, so clearly label verifiedMatches as note-level checks and do not invent page numbers.`,
      systemInstruction:
        'Check student notes for clarity, internal consistency, and common conceptual pitfalls without inventing external page citations. Return valid JSON only.',
      schema: {
        type: 'object',
        properties: {
          verdict: { type: 'string' },
          summary: { type: 'string' },
          verifiedMatches: { type: 'array', items: { type: 'string' } },
          discrepancies: { type: 'array', items: { type: 'string' } },
          missingFromNotes: { type: 'array', items: { type: 'string' } },
        },
        required: ['verdict', 'summary'],
      },
    });

    const parsed = safeJsonParse<Record<string, unknown>>(raw);
    if (!parsed) {
      res.status(502).json({ ok: false, error: 'CROSS_CHECK_FAILED', message: 'Cross-check response could not be parsed.' });
      return;
    }
    res.json({
      ok: true,
      engine: 'gemini',
      data: {
        ...parsed,
        encyclopediaSources: [],
      },
    });
  } catch (err) {
    const mapped = mapGeminiError(err, 'CROSS_CHECK_FAILED');
    res.status(mapped.status).json(mapped.body);
  }
}
