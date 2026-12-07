import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import parseResumeHandler from './api/parse-resume.js';
import matchJobHandler from './api/match-job.js';
import nlSearchHandler from './api/nl-search.js';

dotenv.config();

async function startServer() {
  const app = express();
  const port = process.env.PORT || 3000;

  // Match Vercel's ~4.5 MB serverless request limit (3 MB binary file -> ~4 MB base64 JSON)
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ limit: '5mb', extended: true }));

  app.use((err: any, _req: any, res: any, next: any) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      return res.status(413).json({
        error: 'File too large (max 3 MB). Please compress or upload a smaller file.',
        errorCode: 'file_too_large'
      });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: 'Invalid JSON request payload.',
        errorCode: 'invalid_json'
      });
    }
    return next(err);
  });

  // Delegate local dev API routes to the exact same Vercel serverless handlers in /api
  app.all('/api/parse-resume', (req, res) => parseResumeHandler(req, res));
  app.all('/api/match-job', (req, res) => matchJobHandler(req, res));
  app.all('/api/nl-search', (req, res) => nlSearchHandler(req, res));

  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'API route not found.' });
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
