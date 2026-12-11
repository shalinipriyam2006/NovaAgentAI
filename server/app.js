import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { attachSession } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import conversationsRoutes from './routes/conversations.js';
import emailRoutes from './routes/email.js';
import emailsRoutes from './routes/emails.js';
import healthRoutes from './routes/health.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());
  app.use('/api', attachSession);

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/conversations', conversationsRoutes);
  app.use('/api/email', emailRoutes);
  app.use('/api/emails', emailsRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', errorHandler);
  return app;
}

const app = createApp();
export default app;
