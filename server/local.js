import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app.js';
import { getEnv } from './config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = createApp();
const { port, isProd } = getEnv();

if (isProd || process.env.SERVE_DIST === '1') {
  const distDir = path.resolve(__dirname, '..', 'dist');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`[NovaAgent API] Listening on http://localhost:${port}`);
});
