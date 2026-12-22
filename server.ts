import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '1mb' }));

interface RetrievedRecord {
  id: string;
  entityType: string;
  title: string;
  date: string;
  summary: string;
  sourceCitation: string;
  repository?: string;
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    archive: 'The Great War Archive',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

app.post('/api/research', async (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  const records: RetrievedRecord[] = Array.isArray(req.body?.records) ? req.body.records.slice(0, 12) : [];

  if (!query) {
    res.status(400).json({ error: 'A historical research question is required.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'The AI Research Librarian requires a configured GEMINI_API_KEY in Settings > Secrets. You may still inspect the retrieved archival records below.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contextBlock = records.length > 0
      ? records
          .map(
            (r, i) =>
              `[RECORD ${i + 1}] ID: ${r.id} | Type: ${r.entityType} | Title: ${r.title} | Date: ${r.date}\nSummary: ${r.summary}\nSource: ${r.sourceCitation}${r.repository ? ` (${r.repository})` : ''}`
          )
          .join('\n\n')
      : 'No directly matching records were returned by local retrieval; answer only with widely established consensus historiography for 1914–1945 and explicitly note where the archive holds limited digitized records.';

    const systemInstruction = `You are the Senior Archival Research Librarian for THE GREAT WAR ARCHIVE (1914–1945), an international digital history museum.

RULES:
1. Ground your answer rigorously in the provided retrieved archive records and established consensus historiography of 1914–1945.
2. NEVER fabricate archival references, document call numbers, quotations, or casualty statistics.
3. Explicitly distinguish established historical facts from contested interpretations or incomplete evidence.
4. Treat atrocities, genocide (including the Holocaust), and civilian suffering with documentary solemnity and precision. Never glorify warfare or extremist ideology.
5. Cite the exact record IDs from the provided context when referencing them.
6. Keep prose scholarly, lucid, concise (2–4 focused paragraphs in 'answer'), and structured according to the JSON schema.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `RESEARCH QUERY: ${query}\n\nRETRIEVED ARCHIVAL EVIDENCE:\n${contextBlock}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description: 'Scholarly, source-grounded synthesis answering the historical query.',
            },
            establishedFacts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Key verified historical facts supported by archival consensus.',
            },
            historiographicalNotes: {
              type: Type.STRING,
              description: 'Explicit distinction of contested interpretations, debates, or evidentiary gaps.',
            },
            citedRecordIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exact IDs from the retrieved archival records cited in this response.',
            },
            recommendedFollowUps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2-3 suggested scholarly follow-up questions within 1914-1945.',
            },
          },
          required: ['answer', 'establishedFacts', 'historiographicalNotes', 'citedRecordIds', 'recommendedFollowUps'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'The research model returned an empty response.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({
      query,
      result: parsed,
      model: 'gemini-4-hydrogen',
      retrievedCount: records.length,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected error querying the research service.';
    console.error('[research-api]', message);
    res.status(502).json({
      error: `Unable to complete AI archival synthesis: ${message}`,
    });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Vite 8 emits `transport.connect(...)` inside /@vite/client even with hmr/ws disabled,
    // causing an unhandled WebSocket rejection on proxied HTTPS origins where port 24678 is closed.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const safeCode = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled: transport.connect skipped */'
        );
        res.status(200).type('application/javascript').send(safeCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Great War Archive listening on http://localhost:${PORT}`);
  });
}

startServer();
