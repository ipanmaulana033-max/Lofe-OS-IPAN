import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { handleAssistantRequest } from './src/server/aiHandler';
import { handleTtsRequest } from './src/server/ttsHandler';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'life-os' });
  });

  app.post('/api/assistant', async (req, res) => {
    const result = await handleAssistantRequest(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/tts', async (req, res) => {
    const result = await handleTtsRequest(req.body);
    res.status(result.status).json(result.body);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`LIFE OS server listening on http://localhost:${port}`);
  });
}

startServer();
