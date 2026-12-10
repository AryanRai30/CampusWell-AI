import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleEarlyWarningExplain,
  handleHealthCheck,
  handleSupportAssistantChat,
} from './api/_lib/geminiBackend.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    const result = handleHealthCheck();
    res.status(result.status).json(result.body);
  });

  app.post('/api/early-warning/explain', async (req, res) => {
    const result = await handleEarlyWarningExplain(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/support-assistant/chat', async (req, res) => {
    const result = await handleSupportAssistantChat(req.body);
    res.status(result.status).json(result.body);
  });

  // Ensure any unmatched /api/* route returns a consistent JSON string error
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Always return JSON for API error middleware (e.g. malformed JSON request bodies)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      console.error(
        '[CampusWell AI] API middleware error:',
        err instanceof Error ? err.message : 'Unknown error'
      );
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
