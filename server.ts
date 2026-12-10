import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const VALID_LEVELS = new Set(['GREEN', 'YELLOW', 'RED']);
const VALID_AUDIENCES = new Set(['student', 'counselor']);

interface GeminiModelCandidate {
  model: string;
  thinkingLevel: ThinkingLevel;
  timeoutMs: number;
}

// Prioritize fast, high-availability Gemini Flash Lite for real-time student chat & summaries,
// with automatic server-side failover to Gemini 4 Hydrogen if needed.
const GEMINI_MODEL_CANDIDATES: GeminiModelCandidate[] = [
  { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 14000 },
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 14000 },
];

const URGENT_SAFETY_PATTERNS = [
  /\bkill myself\b/i,
  /\bend my life\b/i,
  /\bsuicid(e|al)\b/i,
  /\bself[- ]?harm\b/i,
  /\bhurt(ing)? myself\b/i,
  /\bwant to die\b/i,
  /\bdon'?t want to live\b/i,
  /\bno reason to live\b/i,
  /\bin immediate danger\b/i,
  /\boverdos(e|ing)\b/i,
];

function containsUrgentSafetySignal(text: string): boolean {
  return URGENT_SAFETY_PATTERNS.some((pattern) => pattern.test(text));
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeStringList(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((item) => sanitizeString(item, maxLen))
    .filter(Boolean);
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|timed out|ECONNRESET|fetch failed|high demand/i.test(
    msg
  );
}

function classifyGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(raw)) {
    return {
      status: 502,
      message:
        'Gemini API key authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached right now. Showing predefined guided wellbeing support.',
    };
  }
  if (/503|UNAVAILABLE|high demand|timed out/i.test(raw)) {
    return {
      status: 503,
      message:
        'Gemini AI models are temporarily busy. Showing predefined guided wellbeing support.',
    };
  }
  return {
    status: 502,
    message: 'Gemini AI service is temporarily unavailable. Showing predefined guided support.',
  };
}

async function generateStructuredJsonWithFallback<T>(params: {
  ai: GoogleGenAI;
  contents: string | Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
}): Promise<{ data: T; model: string }> {
  let lastError: unknown = null;

  for (const candidate of GEMINI_MODEL_CANDIDATES) {
    try {
      const response = await withTimeout(
        params.ai.models.generateContent({
          model: candidate.model,
          contents: params.contents,
          config: {
            systemInstruction: params.systemInstruction,
            thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          },
        }),
        candidate.timeoutMs,
        candidate.model
      );

      const rawText = extractJsonObject(response.text ?? '');
      if (!rawText) {
        throw new Error(`${candidate.model} returned an empty response.`);
      }

      const parsed = JSON.parse(rawText) as T;
      return { data: parsed, model: candidate.model };
    } catch (err: unknown) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[CampusWell AI] Model ${candidate.model} failed: ${errMsg}`);
      if (!isRetryableGeminiError(err)) {
        // Non-retryable (e.g., invalid API key): fail fast without wasting time on secondary model
        if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(errMsg)) {
          break;
        }
      }
    }
  }

  throw lastError ?? new Error('All Gemini models failed to respond.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getGeminiClient()),
      primaryModel: GEMINI_MODEL_CANDIDATES[0].model,
    });
  });

  app.post('/api/early-warning/explain', async (req, res) => {
    try {
      const body = req.body ?? {};
      const warningLevel = sanitizeString(body.warningLevel, 16).toUpperCase();
      const audience = sanitizeString(body.audience, 16).toLowerCase();
      const moodLabel = sanitizeString(body.moodLabel, 32);
      const sleepQuality = sanitizeString(body.sleepQuality, 32);
      const stress = typeof body.stress === 'number' ? body.stress : NaN;
      const requestedSupport = Boolean(body.requestedSupport);
      const urgentSafetyFlag = Boolean(body.urgentSafetyFlag);
      const trendSummary = sanitizeString(body.trendSummary, 280);
      const triggeredReasons = sanitizeStringList(body.triggeredReasons, 6, 180);
      const availableResources = sanitizeStringList(body.availableResources, 6, 140);

      if (
        !VALID_LEVELS.has(warningLevel) ||
        !VALID_AUDIENCES.has(audience) ||
        !moodLabel ||
        !sleepQuality ||
        Number.isNaN(stress) ||
        stress < 1 ||
        stress > 10
      ) {
        res.status(400).json({ error: 'Invalid early warning analysis payload.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Displaying verified rule-based analysis.',
        });
        return;
      }

      const audienceGuidance =
        audience === 'student'
          ? 'Address the student directly in warm, encouraging, non-alarming second-person language ("you"). Avoid clinical jargon or frightening labels.'
          : 'Address a university student-care counselor concisely in objective, compassionate, support-oriented language focused on non-intrusive outreach.';

      const systemInstruction = [
        'You are the empathetic explanation assistant for CampusWell AI, a university Student Wellbeing Early Warning System.',
        audienceGuidance,
        'STRICT SAFETY RULES:',
        '1. This system is NOT a medical or clinical diagnostic tool.',
        '2. NEVER diagnose, claim, or predict depression, anxiety disorders, suicide, or any clinical mental-health condition.',
        '3. NEVER label any student as mentally ill or unstable.',
        '4. Frame warning levels strictly as support priorities (GREEN = Normal, YELLOW = Needs Attention, RED = Priority Follow-up).',
        '5. If requestedSupport or urgentSafetyFlag is true, prioritize timely human counselor connection and remind of 24/7 campus care or emergency support.',
        '6. Keep the explanation concise (2-3 plain sentences), empathetic, grounded strictly in the provided check-in signals, with 2-4 contributing factors, 2-3 practical next steps, and 2-3 relevant university resources from the provided campus list.',
      ].join('\n');

      const prompt = JSON.stringify({
        warningLevel,
        audience,
        latestCheckIn: {
          mood: moodLabel,
          stressOutOf10: stress,
          sleepQuality,
          requestedCounselorSupport: requestedSupport,
          urgentSafetyIndicator: urgentSafetyFlag,
        },
        trendSummary,
        triggeredRuleReasons: triggeredReasons,
        universitySupportResources: availableResources,
      });

      const { data: parsed, model } = await generateStructuredJsonWithFallback<{
        explanation?: string;
        contributingFactors?: string[];
        recommendedNextSteps?: string[];
        relevantResources?: string[];
      }>({
        ai,
        contents: `Generate an empathetic, non-diagnostic early warning explanation for this student wellbeing summary:\n${prompt}`,
        systemInstruction,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: {
              type: Type.STRING,
              description:
                'Concise 2-3 sentence empathetic, plain-language explanation of the warning level and trend without clinical diagnosis.',
            },
            contributingFactors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 4 brief factual factors drawn directly from the check-in data.',
            },
            recommendedNextSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 supportive, practical, human-centered next steps.',
            },
            relevantResources: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 relevant university support resources from the campus list.',
            },
          },
          required: [
            'explanation',
            'contributingFactors',
            'recommendedNextSteps',
            'relevantResources',
          ],
        },
      });

      const explanation = sanitizeString(parsed.explanation, 600);
      if (!explanation) {
        res.status(502).json({ error: 'Gemini returned an empty explanation.' });
        return;
      }

      res.json({
        explanation,
        contributingFactors: sanitizeStringList(parsed.contributingFactors, 5, 180),
        recommendedNextSteps: sanitizeStringList(parsed.recommendedNextSteps, 4, 200),
        relevantResources: sanitizeStringList(parsed.relevantResources, 4, 160),
        source: 'gemini',
        model,
      });
    } catch (err: unknown) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  app.post('/api/support-assistant/chat', async (req, res) => {
    try {
      const body = req.body ?? {};
      const message = sanitizeString(body.message, 1200);
      const studentFirstName = sanitizeString(body.studentFirstName, 40) || 'there';
      const availableResources = sanitizeStringList(body.availableResources, 6, 160);
      const rawHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];

      if (!message) {
        res.status(400).json({ error: 'Please enter a message before sending.' });
        return;
      }

      // Deterministic immediate safety override: never rely solely on AI in emergencies
      if (containsUrgentSafetySignal(message)) {
        res.json({
          reply:
            'It sounds like you may be going through a very difficult moment, and your immediate safety matters most. I am an automated wellbeing assistant and cannot provide crisis care—please reach out to a real person right now. Call or text 988 (Suicide & Crisis Lifeline), call emergency services (911) if you are in immediate danger, contact the 24/7 Campus Student Care Line at (555) 234-9900, or reach out to a trusted friend, family member, or residence advisor nearby.',
          suggestedActivities: [
            'Call or text 988 right now to connect immediately with a trained crisis counselor.',
            'Call or text the 24/7 Campus Student Care Line at (555) 234-9900 or contact emergency services (911).',
            'Reach out to a trusted friend, roommate, family member, or residence advisor so you are not alone.',
          ],
          recommendedResources: [
            'Emergency Services: Call 911 (immediate danger)',
            '988 Suicide & Crisis Lifeline: Call or text 988 (24/7, free, confidential)',
            '24/7 Campus Student Care & Support Line: Call or text (555) 234-9900',
          ],
          encourageCounselor: true,
          urgentSafetyFlag: true,
          source: 'system',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Showing predefined guided wellbeing support.',
        });
        return;
      }

      const resourceListText =
        availableResources.length > 0
          ? availableResources.join('; ')
          : 'Campus Counseling & Wellness Center (Alder Hall, Suite 210); 24/7 Student Care Line (555) 234-9900; Academic Coaching & Exam Pacing (Commons Library, Room 114); Peer Wellness & Mindfulness Circles (Student Union Atrium, Lounge B)';

      const systemInstruction = [
        `You are the CampusWell AI Support Assistant helping a university student named ${studentFirstName}.`,
        'ROLE & TONE:',
        '- Be warm, empathetic, calm, conversational, and non-judgmental.',
        '- Maintain awareness of earlier messages in the conversation and respond directly to the student’s specific situation.',
        '- Support students on academic stress, exam pressure, sleep difficulties, time management, loneliness, motivation, general emotional wellbeing, and finding university support.',
        '- Offer 2 to 3 practical, manageable wellbeing activities tailored to what the student shared (e.g., short breathing exercises, grounding, study breaks, daily routines, reaching out to trusted people).',
        `- Recommend 1 to 3 relevant university support services chosen from this campus directory: ${resourceListText}.`,
        '- Set encourageCounselor=true when ongoing stress, low mood, loneliness, sleep strain, or explicit support questions make speaking with a campus counselor helpful.',
        'STRICT SAFETY & ETHICAL BOUNDARIES:',
        '1. You are a wellbeing support tool—NOT a therapist, counselor, or medical professional.',
        '2. NEVER diagnose mental health or medical conditions.',
        '3. NEVER prescribe or recommend medications, supplements, or clinical treatment plans.',
        '4. NEVER make unsupported medical claims.',
        '5. If the student expresses immediate danger, feeling unsafe, or self-harm, set urgentSafetyFlag=true and immediately direct them to emergency services (911), 988 Lifeline, 24/7 Campus Student Care Line (555) 234-9900, and a trusted person.',
        '6. Keep your main reply warm, direct, and concise (3-5 sentences).',
      ].join('\n');

      // Build structured multi-turn Gemini conversation contents
      const conversationContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> =
        [];

      for (const turn of rawHistory) {
        const item = turn as { sender?: unknown; text?: unknown };
        const text = sanitizeString(item?.text, 600);
        if (!text) continue;
        const role: 'user' | 'model' = item?.sender === 'student' ? 'user' : 'model';
        // Skip leading model greeting before first user message so turn alternation stays valid
        if (conversationContents.length === 0 && role === 'model') continue;
        // Avoid duplicate consecutive user message if caller already included latest message in history
        const prev = conversationContents[conversationContents.length - 1];
        if (prev && prev.role === role) {
          prev.parts.push({ text });
        } else {
          conversationContents.push({ role, parts: [{ text }] });
        }
      }

      // Ensure the latest student message is the final user turn
      const lastTurn = conversationContents[conversationContents.length - 1];
      const alreadyHasLatest =
        lastTurn &&
        lastTurn.role === 'user' &&
        lastTurn.parts.some((p) => p.text === message);
      if (!alreadyHasLatest) {
        if (lastTurn && lastTurn.role === 'user') {
          lastTurn.parts.push({ text: message });
        } else {
          conversationContents.push({ role: 'user', parts: [{ text: message }] });
        }
      }

      const { data: parsed, model } = await generateStructuredJsonWithFallback<{
        reply?: string;
        suggestedActivities?: string[];
        recommendedResources?: string[];
        encourageCounselor?: boolean;
        urgentSafetyFlag?: boolean;
      }>({
        ai,
        contents: conversationContents,
        systemInstruction,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description:
                'Warm, empathetic, contextual 3-5 sentence supportive reply directly addressing the student.',
            },
            suggestedActivities: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                '2 to 3 practical, manageable wellbeing activities or coping steps tailored to the student.',
            },
            recommendedResources: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                '1 to 3 relevant university support services from the provided campus directory.',
            },
            encourageCounselor: {
              type: Type.BOOLEAN,
              description:
                'True when connecting with a campus counselor would be genuinely helpful.',
            },
            urgentSafetyFlag: {
              type: Type.BOOLEAN,
              description:
                'True ONLY if the message indicates immediate danger, crisis, or possible self-harm.',
            },
          },
          required: [
            'reply',
            'suggestedActivities',
            'recommendedResources',
            'encourageCounselor',
            'urgentSafetyFlag',
          ],
        },
      });

      const reply = sanitizeString(parsed.reply, 1200);
      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty reply.' });
        return;
      }

      res.json({
        reply,
        suggestedActivities: sanitizeStringList(parsed.suggestedActivities, 4, 220),
        recommendedResources: sanitizeStringList(parsed.recommendedResources, 4, 180),
        encourageCounselor: Boolean(parsed.encourageCounselor),
        urgentSafetyFlag: Boolean(parsed.urgentSafetyFlag),
        source: 'gemini',
        model,
      });
    } catch (err: unknown) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  // Ensure any unmatched /api/* route returns a consistent JSON string error
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Always return JSON for API error middleware (e.g. malformed JSON request bodies)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      console.error('[CampusWell AI] API middleware error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(400).json({ error: 'Invalid API request format.' });
      return;
    }
    next(err);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusWell AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CampusWell AI server:', err);
  process.exit(1);
});
