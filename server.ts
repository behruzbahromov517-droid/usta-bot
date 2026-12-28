import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import JSZip from 'jszip';
import { getModeById } from './src/shared/modes.ts';
import type { GroundingSource } from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-helium';

const ALLOWED_IMAGE_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mapApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('gemini_api_key is not configured')) {
    return {
      status: 500,
      message: "API kaliti sozlanmagan. Iltimos, Settings > Secrets bo'limini tekshiring.",
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: "So'rovlar limiti vaqtincha tugadi. Biroz kutib qayta urinib ko'ring.",
    };
  }
  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key')
  ) {
    return {
      status: 403,
      message: "API kaliti noto'g'ri yoki ruxsat yo'q. Settings > Secrets bo'limini tekshiring.",
    };
  }
  return {
    status: 502,
    message: "Javob olishda vaqtinchalik xatolik yuz berdi. Qayta urinib ko'ring.",
  };
}

interface IncomingAttachment {
  mimeType: string;
  data: string;
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
  attachments?: IncomingAttachment[];
}

type InputContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; mime_type: string; data: string };

type InputStep =
  | { type: 'user_input'; content: InputContentBlock[] }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> };

function buildInteractionInput(messages: IncomingMessage[]): InputStep[] {
  const trimmed = messages.slice(-24);
  const steps: InputStep[] = [];

  for (const msg of trimmed) {
    if (msg.role === 'user') {
      const content: InputContentBlock[] = [];
      if (Array.isArray(msg.attachments)) {
        for (const att of msg.attachments.slice(0, 4)) {
          if (
            att &&
            typeof att.data === 'string' &&
            att.data.length > 0 &&
            typeof att.mimeType === 'string' &&
            ALLOWED_IMAGE_MIME.has(att.mimeType)
          ) {
            content.push({
              type: 'image',
              mime_type: att.mimeType,
              data: att.data,
            });
          }
        }
      }
      const cleanText = typeof msg.text === 'string' ? msg.text.trim() : '';
      if (cleanText.length > 0) {
        content.push({ type: 'text', text: cleanText });
      } else if (content.length > 0) {
        content.push({ type: 'text', text: "Ushbu rasmni tahlil qilib, tushuntirib ber." });
      }
      if (content.length > 0) {
        steps.push({ type: 'user_input', content });
      }
    } else if (msg.role === 'assistant') {
      const cleanText = typeof msg.text === 'string' ? msg.text.trim() : '';
      if (cleanText.length > 0) {
        steps.push({
          type: 'model_output',
          content: [{ type: 'text', text: cleanText }],
        });
      }
    }
  }

  return steps;
}

function collectCitationsFromAnnotations(
  annotations: unknown,
  sink: Map<string, GroundingSource>
) {
  if (!Array.isArray(annotations)) return;
  for (const ann of annotations) {
    if (
      ann &&
      typeof ann === 'object' &&
      (ann as { type?: unknown }).type === 'url_citation' &&
      typeof (ann as { url?: unknown }).url === 'string'
    ) {
      const url = (ann as { url: string }).url;
      if (!url.startsWith('http://') && !url.startsWith('https://')) continue;
      if (!sink.has(url)) {
        const title = (ann as { title?: unknown }).title;
        sink.set(url, {
          url,
          title: typeof title === 'string' && title.trim() ? title.trim() : undefined,
        });
      }
    }
  }
}

function collectCitationsFromStep(step: unknown, sink: Map<string, GroundingSource>) {
  if (!step || typeof step !== 'object') return;
  const s = step as { type?: unknown; content?: unknown };
  if (s.type === 'model_output' && Array.isArray(s.content)) {
    for (const block of s.content) {
      if (block && typeof block === 'object' && (block as { type?: unknown }).type === 'text') {
        collectCitationsFromAnnotations((block as { annotations?: unknown }).annotations, sink);
      }
    }
  }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '15mb' }));

app.post('/api/chat', async (req: Request, res: Response) => {
  const { messages, modeId, thinkingLevel, webSearch, customInstruction } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "Xabarlar ro'yxati bo'sh bo'lmasligi kerak." });
    return;
  }

  const input = buildInteractionInput(messages);
  if (input.length === 0) {
    res.status(400).json({ error: "Yuborish uchun matn yoki rasm kiriting." });
    return;
  }

  const mode = getModeById(typeof modeId === 'string' ? modeId : undefined);
  const userNote =
    typeof customInstruction === 'string' ? customInstruction.trim().slice(0, 1000) : '';
  const systemInstruction = userNote
    ? `${mode.systemInstruction}\n\nFoydalanuvchining shaxsiy qo'shimcha ko'rsatmasi: ${userNote}`
    : mode.systemInstruction;

  const level: 'low' | 'high' = thinkingLevel === 'low' ? 'low' : 'high';
  const useSearch = webSearch === true;

  let ai: GoogleGenAI;
  try {
    ai = getGeminiClient();
  } catch (err) {
    const mapped = mapApiError(err);
    res.status(mapped.status).json({ error: mapped.message });
    return;
  }

  let closed = false;
  req.on('close', () => {
    closed = true;
  });

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    if (closed || res.writableEnded) return;
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const stream = await ai.interactions.create({
      model: MODEL,
      input,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: level },
      ...(useSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
      stream: true,
      store: false,
    });

    const citations = new Map<string, GroundingSource>();

    for await (const event of stream) {
      if (closed) break;

      if (event.event_type === 'step.delta') {
        const delta = event.delta as { type?: unknown; text?: unknown; annotations?: unknown };
        if (delta.type === 'text' && typeof delta.text === 'string' && delta.text.length > 0) {
          sendEvent({ type: 'delta', text: delta.text });
        }
        if (delta.annotations) {
          collectCitationsFromAnnotations(delta.annotations, citations);
        }
      } else if (event.event_type === 'step.stop') {
        const ev = event as { step?: unknown };
        collectCitationsFromStep(ev.step, citations);
      } else if (event.event_type === 'interaction.completed') {
        const ev = event as { interaction?: { steps?: unknown[] } };
        if (Array.isArray(ev.interaction?.steps)) {
          for (const step of ev.interaction.steps) {
            collectCitationsFromStep(step, citations);
          }
        }
      }
    }

    if (citations.size > 0) {
      sendEvent({ type: 'sources', sources: Array.from(citations.values()).slice(0, 8) });
    }
    sendEvent({ type: 'done' });
  } catch (err) {
    if (!closed) {
      const mapped = mapApiError(err);
      sendEvent({ type: 'error', message: mapped.message });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

app.post('/api/chat/title', async (req: Request, res: Response) => {
  const { userMessage, assistantMessage } = req.body ?? {};
  const prompt = typeof userMessage === 'string' ? userMessage.trim().slice(0, 600) : '';
  const reply = typeof assistantMessage === 'string' ? assistantMessage.trim().slice(0, 400) : '';

  if (!prompt) {
    res.status(400).json({ error: 'Matn topilmadi' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Quyidagi suhbat uchun 2 dan 5 ta so'zgacha bo'lgan qisqa, aniq sarlavha yoz. Faqat sarlavhaning o'zini qaytar, qo'shtirnoq va nuqta qo'yma. Foydalanuvchi qaysi tilda yozgan bo'lsa o'sha tilda yoz.\n\nSavol: ${prompt}\nJavob: ${reply}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    const rawTitle = (interaction.output_text ?? '')
      .replace(/["'«»`]/g, '')
      .replace(/[.!?]+$/, '')
      .trim()
      .slice(0, 60);

    res.json({ title: rawTitle });
  } catch (err) {
    const mapped = mapApiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', '.aistudio', '.vite']);

function shouldExcludeFile(relativePath: string, name: string): boolean {
  if (name === '.env') return true;
  if (name.startsWith('.env.') && name !== '.env.example') return true;
  if (name.endsWith('.log') || name.endsWith('.zip')) return true;
  if (relativePath.startsWith('server.js')) return true;
  return false;
}

function addDirectoryToZip(zip: JSZip, rootDir: string, currentDir: string) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      addDirectoryToZip(zip, rootDir, fullPath);
    } else if (entry.isFile()) {
      if (shouldExcludeFile(relPath, entry.name)) continue;
      zip.file(relPath, fs.readFileSync(fullPath));
    }
  }
}

app.get('/api/export-zip', async (_req: Request, res: Response) => {
  try {
    const zip = new JSZip();
    addDirectoryToZip(zip, __dirname, __dirname);
    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="ustabot-source.zip"');
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch {
    res.status(500).json({ error: 'ZIP arxivini yaratishda xatolik yuz berdi.' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UstaBot server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
