import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client (API key stays strictly on the server)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL_ID = 'gemini-helium';

const MAX_TEXT_LENGTH = 100_000;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB raw decoded limit
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOC_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function stripBase64Prefix(raw: string): string {
  const idx = raw.indexOf(',');
  return raw.startsWith('data:') && idx !== -1 ? raw.slice(idx + 1) : raw;
}

function estimateBase64Bytes(b64: string): number {
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeJsonParse<T>(raw: string | undefined, fallbackLabel: string): T {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error(`Empty ${fallbackLabel} returned by AI.`);
  }
  return JSON.parse(cleaned) as T;
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('overloaded') ||
        msg.includes('ECONNRESET') ||
        msg.includes('ETIMEDOUT');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 502,
      message: 'The Gemini API key could not be verified. Please check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI usage limit reached right now. Please wait a moment and try again.',
    };
  }
  if (raw.includes('not set') || !process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'GEMINI_API_KEY is not configured yet. Please add it in Settings > Secrets.',
    };
  }
  return { status: 500, message: raw.slice(0, 260) || 'AI request failed. Please try again.' };
}

type InputBlock =
  | { type: 'text'; text: string }
  | { type: 'document'; mime_type: string; data: string }
  | { type: 'image'; mime_type: string; data: string };

async function buildMaterialBlocks(body: {
  text?: unknown;
  fileData?: unknown;
  fileMimeType?: unknown;
  fileName?: unknown;
}): Promise<{ blocks: InputBlock[]; extractedTextPreview: string; error?: string }> {
  const blocks: InputBlock[] = [];
  let text = sanitizeString(body.text, MAX_TEXT_LENGTH);
  let extractedTextPreview = text;

  const fileMimeType = sanitizeString(body.fileMimeType, 120).toLowerCase();
  const fileName = sanitizeString(body.fileName, 160);
  const rawFileData = typeof body.fileData === 'string' ? body.fileData : '';

  if (rawFileData) {
    const cleanB64 = stripBase64Prefix(rawFileData);
    const bytes = estimateBase64Bytes(cleanB64);
    if (bytes > MAX_UPLOAD_BYTES) {
      return { blocks: [], extractedTextPreview: '', error: 'Uploaded file exceeds the 10 MB limit.' };
    }

    const isDocx =
      fileMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileName.toLowerCase().endsWith('.docx');
    const isPdf = fileMimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
    const isPlainText =
      fileMimeType === 'text/plain' ||
      fileMimeType === 'text/markdown' ||
      fileName.toLowerCase().endsWith('.txt') ||
      fileName.toLowerCase().endsWith('.md');

    if (isDocx) {
      const buffer = Buffer.from(cleanB64, 'base64');
      const result = await mammoth.extractRawText({ buffer });
      const docxText = sanitizeString(result.value, MAX_TEXT_LENGTH);
      if (!docxText) {
        return { blocks: [], extractedTextPreview: '', error: 'Could not extract readable text from the Word document.' };
      }
      extractedTextPreview = text ? `${text}\n\n${docxText}` : docxText;
      blocks.push({ type: 'text', text: `Uploaded Word Document (${fileName || 'notes.docx'}):\n${docxText}` });
    } else if (isPdf) {
      blocks.push({ type: 'document', mime_type: 'application/pdf', data: cleanB64 });
      if (!extractedTextPreview) {
        extractedTextPreview = `[PDF Document: ${fileName || 'lecture-notes.pdf'}]`;
      }
    } else if (isPlainText) {
      const decoded = sanitizeString(Buffer.from(cleanB64, 'base64').toString('utf-8'), MAX_TEXT_LENGTH);
      if (!decoded) {
        return { blocks: [], extractedTextPreview: '', error: 'Uploaded text file appears to be empty.' };
      }
      extractedTextPreview = text ? `${text}\n\n${decoded}` : decoded;
      blocks.push({ type: 'text', text: `Uploaded Study Notes (${fileName || 'notes.txt'}):\n${decoded}` });
    } else if (ALLOWED_IMAGE_TYPES.has(fileMimeType)) {
      blocks.push({ type: 'image', mime_type: fileMimeType, data: cleanB64 });
      if (!extractedTextPreview) {
        extractedTextPreview = `[Image: ${fileName || 'study-page.jpg'}]`;
      }
    } else if (!ALLOWED_DOC_TYPES.has(fileMimeType)) {
      return {
        blocks: [],
        extractedTextPreview: '',
        error: 'Unsupported file type. Upload PDF, Word (.docx), TXT, Markdown, JPG, PNG, or WEBP.',
      };
    }
  }

  if (text) {
    blocks.push({ type: 'text', text: `Lecture Notes / Study Content:\n${text}` });
  }

  if (blocks.length === 0) {
    return { blocks: [], extractedTextPreview: '', error: 'Please paste study notes or upload a valid document.' };
  }

  return { blocks, extractedTextPreview: extractedTextPreview.slice(0, 6000) };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'StudyPilot API' });
  });

  // 1. AI Note Explainer (Deep Explanation Mode)
  app.post('/api/notes/explain', async (req, res) => {
    try {
      const level = sanitizeString(req.body?.level, 80) || 'University (Undergraduate)';
      const titleHint = sanitizeString(req.body?.title, 180);
      const subjectHint = sanitizeString(req.body?.subject, 100);

      const { blocks, extractedTextPreview, error } = await buildMaterialBlocks(req.body ?? {});
      if (error) {
        res.status(400).json({ error });
        return;
      }

      const systemInstruction = `You are StudyPilot, an exceptionally clear academic tutor helping Nigerian and international students deeply understand complex lecture notes without losing academic accuracy.
Adapt all explanations, analogies, and exam pointers to the student's level: ${level}.
Use relatable, clear real-world analogies (including everyday African/Nigerian academic or daily-life contexts where naturally helpful, without forcing stereotypes).
Never omit essential definitions, formulas, dates, mechanisms, or exceptions. Return strictly valid JSON matching the requested schema.`;

      const promptText = `Analyze the provided study material${titleHint ? ` titled "${titleHint}"` : ''}${subjectHint ? ` in ${subjectHint}` : ''}.
Produce a comprehensive, crystal-clear explanation structured for fast comprehension and exam mastery.`;

      const interaction = await callGeminiWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction: systemInstruction,
          input: [...blocks, { type: 'text', text: promptText }],
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Clean academic title for the note.' },
                subject: { type: 'string', description: 'Detected academic subject/course area.' },
                plainOverview: { type: 'string', description: 'Simple 3-4 sentence overview anyone can understand immediately.' },
                coreConcepts: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      heading: { type: 'string' },
                      simpleExplanation: { type: 'string' },
                      analogy: { type: 'string', description: 'Clear everyday analogy making the concept stick.' },
                      academicDetail: { type: 'string', description: 'Precise academic definition, formula, or nuance to preserve rigor.' },
                    },
                    required: ['heading', 'simpleExplanation', 'analogy', 'academicDetail'],
                  },
                },
                keyTerms: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      term: { type: 'string' },
                      definition: { type: 'string' },
                    },
                    required: ['term', 'definition'],
                  },
                },
                formulasOrPrinciples: {
                  type: 'array',
                  items: { type: 'string' },
                },
                examTips: {
                  type: 'array',
                  items: { type: 'string' },
                },
                commonMistakes: {
                  type: 'array',
                  items: { type: 'string' },
                },
                estimatedReadMinutes: { type: 'integer' },
              },
              required: [
                'title',
                'subject',
                'plainOverview',
                'coreConcepts',
                'keyTerms',
                'formulasOrPrinciples',
                'examTips',
                'commonMistakes',
                'estimatedReadMinutes',
              ],
            },
          },
        }),
      );

      const explanation = safeJsonParse<Record<string, unknown>>(interaction.output_text, 'note explanation');
      res.json({ explanation, sourcePreview: extractedTextPreview });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Quick Learning Mode (2-10 minute micro-lessons & flashcards)
  app.post('/api/notes/quick-lesson', async (req, res) => {
    try {
      const rawMinutes = Number(req.body?.minutes);
      const minutes = [2, 5, 10].includes(rawMinutes) ? rawMinutes : 5;
      const level = sanitizeString(req.body?.level, 80) || 'University (Undergraduate)';

      const { blocks, extractedTextPreview, error } = await buildMaterialBlocks(req.body ?? {});
      if (error) {
        res.status(400).json({ error });
        return;
      }

      const cardCount = minutes === 2 ? 4 : minutes === 5 ? 6 : 9;
      const systemInstruction = `You are StudyPilot's Quick Learning Mode designer. Convert lengthy academic material into crisp, high-retention micro-lessons a student can genuinely master in ${minutes} minutes at the ${level} level. Zero fluff, crystal-clear logic, exam-ready precision. Return strictly valid JSON.`;

      const interaction = await callGeminiWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction: systemInstruction,
          input: [
            ...blocks,
            {
              type: 'text',
              text: `Turn this material into a ${minutes}-minute Quick Learning session with exactly ${cardCount} bite-sized lesson cards, 3 ultra-concise takeaway rules, and 3 quick active-recall self-check prompts with answers.`,
            },
          ],
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                subject: { type: 'string' },
                durationMinutes: { type: 'integer' },
                hook: { type: 'string', description: 'One punchy sentence stating why this topic matters in exams.' },
                cards: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      stepTitle: { type: 'string' },
                      coreIdea: { type: 'string', description: '2-3 crisp sentences max.' },
                      memoryAnchor: { type: 'string', description: 'Short mnemonic, example, or mental shortcut.' },
                      checkQuestion: { type: 'string', description: 'Quick mental check question.' },
                      checkAnswer: { type: 'string', description: 'Concise answer.' },
                    },
                    required: ['stepTitle', 'coreIdea', 'memoryAnchor', 'checkQuestion', 'checkAnswer'],
                  },
                },
                threePointSummary: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
              required: ['title', 'subject', 'durationMinutes', 'hook', 'cards', 'threePointSummary'],
            },
          },
        }),
      );

      const quickLesson = safeJsonParse<Record<string, unknown>>(interaction.output_text, 'quick lesson');
      res.json({ quickLesson, sourcePreview: extractedTextPreview });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. AI CBT Question Generator
  app.post('/api/cbt/generate', async (req, res) => {
    try {
      const rawCount = Number(req.body?.count);
      const count = Math.min(20, Math.max(5, Number.isFinite(rawCount) ? Math.round(rawCount) : 10));
      const difficulty = sanitizeString(req.body?.difficulty, 40) || 'Mixed';
      const level = sanitizeString(req.body?.level, 80) || 'University (Undergraduate)';
      const topic = sanitizeString(req.body?.topic, 220);
      const subject = sanitizeString(req.body?.subject, 120) || 'General Studies';

      let blocks: InputBlock[] = [];
      if (req.body?.text || req.body?.fileData) {
        const parsed = await buildMaterialBlocks(req.body ?? {});
        if (parsed.error) {
          res.status(400).json({ error: parsed.error });
          return;
        }
        blocks = parsed.blocks;
      } else if (topic) {
        blocks = [
          {
            type: 'text',
            text: `Generate examination-grade CBT questions on the subject "${subject}", focusing on topic "${topic}", appropriate for ${level} students (aligned with rigorous Nigerian university / WAEC / JAMB standards where applicable).`,
          },
        ];
      } else {
        res.status(400).json({ error: 'Provide a topic, paste lecture notes, or upload a document to generate questions.' });
        return;
      }

      const systemInstruction = `You are StudyPilot's senior exam setter and academic assessor. Create realistic, unambiguous multiple-choice CBT questions that test TRUE CONCEPTUAL UNDERSTANDING, application, and reasoning—NOT lazy word-matching or trick wording.
Every question MUST have:
- Exactly 4 plausible, distinct answer options.
- One unambiguously correct answer index (0 to 3).
- A clear, detailed step-by-step explanation showing WHY the right answer is right and WHY key distractors are wrong.
- Difficulty tag matching "${difficulty}" (or balanced mix of Foundational, Standard, Challenging if Mixed).
- Specific sub-topic label so the Weakness Detector can group accuracy accurately.
- Cognitive level (Comprehension, Application, Analysis, or Evaluation).`;

      const interaction = await callGeminiWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction: systemInstruction,
          input: [
            ...blocks,
            {
              type: 'text',
              text: `Generate exactly ${count} unique multiple-choice questions. Return strictly valid JSON matching the schema.`,
            },
          ],
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                examTitle: { type: 'string' },
                subject: { type: 'string' },
                questions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      question: { type: 'string' },
                      options: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                      correctIndex: { type: 'integer' },
                      explanation: { type: 'string' },
                      difficulty: { type: 'string', enum: ['Foundational', 'Standard', 'Challenging'] },
                      topic: { type: 'string' },
                      cognitiveLevel: { type: 'string', enum: ['Recall', 'Comprehension', 'Application', 'Analysis'] },
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation', 'difficulty', 'topic', 'cognitiveLevel'],
                  },
                },
              },
              required: ['examTitle', 'subject', 'questions'],
            },
          },
        }),
      );

      const generated = safeJsonParse<{
        examTitle: string;
        subject: string;
        questions: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          difficulty: string;
          topic: string;
          cognitiveLevel: string;
        }>;
      }>(interaction.output_text, 'CBT questions');

      // Normalize strictly to 4 options and valid correctIndex 0..3
      const normalizedQuestions = (generated.questions || [])
        .filter((q) => Array.isArray(q.options) && q.options.length >= 4 && typeof q.question === 'string')
        .slice(0, count)
        .map((q, idx) => ({
          id: `q-${Date.now()}-${idx}`,
          question: q.question,
          options: q.options.slice(0, 4),
          correctIndex: q.correctIndex >= 0 && q.correctIndex <= 3 ? q.correctIndex : 0,
          explanation: q.explanation || 'Review the core concept carefully.',
          difficulty: ['Foundational', 'Standard', 'Challenging'].includes(q.difficulty) ? q.difficulty : 'Standard',
          topic: q.topic || topic || subject,
          cognitiveLevel: q.cognitiveLevel || 'Comprehension',
        }));

      if (normalizedQuestions.length === 0) {
        throw new Error('AI did not return valid multiple-choice questions. Please try again.');
      }

      res.json({
        examTitle: generated.examTitle || `${subject} CBT Practice`,
        subject: generated.subject || subject,
        questions: normalizedQuestions,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. AI Personal Tutor (Stateless multi-turn + optional image upload)
  app.post('/api/tutor/chat', async (req, res) => {
    try {
      const message = sanitizeString(req.body?.message, 6000);
      const level = sanitizeString(req.body?.level, 80) || 'University (Undergraduate)';
      const style = sanitizeString(req.body?.style, 80) || 'Step-by-step';
      const subject = sanitizeString(req.body?.subject, 100);
      const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-16) : [];
      const imageData = typeof req.body?.imageData === 'string' ? req.body.imageData : '';
      const imageMimeType = sanitizeString(req.body?.imageMimeType, 60).toLowerCase();

      if (!message && !imageData) {
        res.status(400).json({ error: 'Please type a question or attach a problem image.' });
        return;
      }

      const systemInstruction = `You are StudyPilot, a patient, sharp personal academic tutor built for Nigerian and international students.
Student level: ${level}.
Preferred teaching style: ${style}.
${subject ? `Current subject context: ${subject}.` : ''}

Guidelines:
- Break difficult ideas down step by step using numbered steps and clean short paragraphs.
- Adapt vocabulary and rigor to the student's level.
- When helpful, include a clear everyday example or worked calculation.
- When the student asks for Socratic hints, guide them with targeted questions instead of giving the final answer right away.
- End with one short follow-up prompt offering either a quick check question or a deeper dive.
- Format cleanly with standard Markdown headings, bold key terms, bullet points, and clear equation lines (avoid raw HTML).`;

      const inputSteps: Array<Record<string, unknown>> = [];
      for (const item of rawHistory) {
        if (!item || typeof item !== 'object') continue;
        const role = (item as { role?: string }).role;
        const content = sanitizeString((item as { content?: string }).content, 4000);
        if (!content) continue;
        if (role === 'user') {
          inputSteps.push({ type: 'user_input', content: [{ type: 'text', text: content }] });
        } else if (role === 'assistant') {
          inputSteps.push({ type: 'model_output', content: [{ type: 'text', text: content }] });
        }
      }

      const currentContent: Array<Record<string, unknown>> = [];
      if (imageData) {
        const cleanB64 = stripBase64Prefix(imageData);
        if (estimateBase64Bytes(cleanB64) > MAX_UPLOAD_BYTES) {
          res.status(400).json({ error: 'Attached image exceeds 10 MB limit.' });
          return;
        }
        if (!ALLOWED_IMAGE_TYPES.has(imageMimeType)) {
          res.status(400).json({ error: 'Only JPG, PNG, and WEBP images are supported.' });
          return;
        }
        currentContent.push({ type: 'image', mime_type: imageMimeType, data: cleanB64 });
      }
      currentContent.push({
        type: 'text',
        text: message || 'Please examine this study image and explain the concept or solve the problem step by step.',
      });
      inputSteps.push({ type: 'user_input', content: currentContent });

      const interaction = await callGeminiWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction: systemInstruction,
          input: inputSteps as never,
          store: false,
        }),
      );

      const reply = interaction.output_text?.trim();
      if (!reply) {
        throw new Error('No response text returned from tutor.');
      }
      res.json({ reply });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Weakness Detector Remediation Advice
  app.post('/api/weakness/analyze', async (req, res) => {
    try {
      const topics = Array.isArray(req.body?.topics) ? req.body.topics.slice(0, 30) : [];
      if (topics.length === 0) {
        res.status(400).json({ error: 'Complete at least one CBT exam before requesting weakness analysis.' });
        return;
      }

      const formatted = topics
        .map((t: { subject?: string; topic?: string; accuracy?: number; attempted?: number }) =>
          `- ${sanitizeString(t.subject, 80)} / ${sanitizeString(t.topic, 120)}: ${Number(t.accuracy) || 0}% (${Number(t.attempted) || 0} questions)`,
        )
        .join('\n');

      const interaction = await callGeminiWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            'You are StudyPilot\'s academic diagnostic coach. Analyze real student CBT topic scores and return sharp, realistic remediation advice focusing first on the lowest-scoring high-impact areas. Return strictly valid JSON.',
          input: `Analyze this student's CBT performance breakdown:\n${formatted}\n\nProvide a clear summary, top 3 priority weaknesses with specific study actions, and a quick confidence boost.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                overallAssessment: { type: 'string' },
                priorityActions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      topic: { type: 'string' },
                      whyItMatters: { type: 'string' },
                      nextStep: { type: 'string' },
                      suggestedDrillMinutes: { type: 'integer' },
                    },
                    required: ['topic', 'whyItMatters', 'nextStep', 'suggestedDrillMinutes'],
                  },
                },
                studyMethodTip: { type: 'string' },
              },
              required: ['overallAssessment', 'priorityActions', 'studyMethodTip'],
            },
          },
        }),
      );

      const analysis = safeJsonParse<Record<string, unknown>>(interaction.output_text, 'weakness analysis');
      res.json({ analysis });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Personalised Study Planner Generator
  app.post('/api/planner/generate', async (req, res) => {
    try {
      const examName = sanitizeString(req.body?.examName, 140) || 'Upcoming Examination';
      const examDate = sanitizeString(req.body?.examDate, 40);
      const dailyHours = Math.min(10, Math.max(1, Number(req.body?.dailyHours) || 2));
      const subjects = Array.isArray(req.body?.subjects)
        ? req.body.subjects.map((s: unknown) => sanitizeString(s, 80)).filter(Boolean).slice(0, 12)
        : [];
      const weakTopics = Array.isArray(req.body?.weakTopics)
        ? req.body.weakTopics.map((s: unknown) => sanitizeString(s, 100)).filter(Boolean).slice(0, 12)
        : [];

      if (subjects.length === 0) {
        res.status(400).json({ error: 'Please add at least one subject to build your study schedule.' });
        return;
      }

      const todayStr = new Date().toISOString().slice(0, 10);
      const prompt = `Build a realistic, high-impact 7-day study schedule starting from ${todayStr} preparing for "${examName}"${examDate ? ` on ${examDate}` : ''}.
Daily available study time: ${dailyHours} hour(s).
Subjects: ${subjects.join(', ')}.
${weakTopics.length > 0 ? `Priority weak areas (allocate extra time & active recall): ${weakTopics.join(', ')}.` : ''}
Use realistic spaced repetition, active recall, Quick Learning bursts, and CBT mock practice.`;

      const interaction = await callGeminiWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            'You are StudyPilot\'s study schedule architect. Build balanced, sustainable, realistic study timetables that respect students\' limited daily hours and prevent burnout. Return strictly valid JSON.',
          input: prompt,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                planTitle: { type: 'string' },
                strategyNote: { type: 'string' },
                days: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      dayLabel: { type: 'string', description: 'e.g. Day 1 · Monday' },
                      focusTheme: { type: 'string' },
                      sessions: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            subject: { type: 'string' },
                            topic: { type: 'string' },
                            activityType: { type: 'string', enum: ['Deep Study', 'Quick Lesson', 'CBT Practice', 'Revision'] },
                            durationMinutes: { type: 'integer' },
                          },
                          required: ['subject', 'topic', 'activityType', 'durationMinutes'],
                        },
                      },
                    },
                    required: ['dayLabel', 'focusTheme', 'sessions'],
                  },
                },
              },
              required: ['planTitle', 'strategyNote', 'days'],
            },
          },
        }),
      );

      const plan = safeJsonParse<Record<string, unknown>>(interaction.output_text, 'study plan');
      res.json({ plan });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. Community AI Hint helper
  app.post('/api/community/hint', async (req, res) => {
    try {
      const question = sanitizeString(req.body?.question, 2500);
      const subject = sanitizeString(req.body?.subject, 80) || 'General';
      if (!question) {
        res.status(400).json({ error: 'Question text is required.' });
        return;
      }

      const interaction = await callGeminiWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction:
            'You are StudyPilot helping in a student study forum. Give a clear, encouraging, concise conceptual hint and the first 2 steps to solve the student\'s question (3-5 crisp sentences total).',
          input: `Subject: ${subject}\nStudent question: ${question}`,
          store: false,
        }),
      );

      res.json({ hint: interaction.output_text?.trim() || 'Start by identifying the core definition and known quantities.' });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Serve frontend (Vite dev middleware in dev, dist static in prod)
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyPilot server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StudyPilot server:', err);
  process.exit(1);
});
