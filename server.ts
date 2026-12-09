import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  buildAdvisorSystemInstruction,
  validateAdvisorPrompt,
  type SiteId,
} from './src/utils/portalLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI | null {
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/advisor', async (req: Request, res: Response) => {
    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt : '';
    const site: SiteId = req.body?.site === 'draco' ? 'draco' : 'rocks';

    const promptError = validateAdvisorPrompt(rawPrompt);
    if (promptError) {
      res.status(400).json({ error: promptError });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets to enable live responses.',
      });
      return;
    }

    try {
      let response;
      try {
        response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: rawPrompt.trim(),
          config: {
            systemInstruction: buildAdvisorSystemInstruction(site),
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
      } catch (firstErr: unknown) {
        const firstMsg = firstErr instanceof Error ? firstErr.message : '';
        if (firstMsg.includes('503') || firstMsg.toLowerCase().includes('unavailable')) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: rawPrompt.trim(),
            config: {
              systemInstruction: buildAdvisorSystemInstruction(site),
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
        } else {
          throw firstErr;
        }
      }

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({ error: 'The model returned an empty response. Please try again.' });
        return;
      }

      res.json({ text, model: MODEL_NAME });
    } catch (err: unknown) {
      let message =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to reach Gemini API right now.';

      try {
        const parsed = JSON.parse(message) as { error?: { message?: string } };
        if (parsed?.error?.message) {
          message = parsed.error.message;
        }
      } catch {
        // Keep plain string message if not JSON
      }

      const lower = message.toLowerCase();
      if (lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
        res.status(403).json({
          error:
            'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (lower.includes('resource_exhausted') || lower.includes('429')) {
        res.status(429).json({
          error:
            'Rate limit or quota reached for the current API key. Please try again shortly or check Settings > Secrets.',
        });
        return;
      }
      if (lower.includes('high demand') || lower.includes('unavailable')) {
        res.status(503).json({ error: message });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
