import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env, isSupabaseReady } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import dashboardRoutes from './routes/dashboardRoutes.js';
import authRoutes from './routes/authRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import invitationRoutes from './routes/invitationRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import pollRoutes from './routes/pollRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import profileRoutes from './routes/profileRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', limiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'TravelMate API',
      supabaseConfigured: isSupabaseReady,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/invitations', invitationRoutes);
  app.use('/api/expenses', expenseRoutes);
  app.use('/api/polls', pollRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/profile', profileRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`TravelMate API listening on http://localhost:${env.port}`);
    if (!isSupabaseReady) {
      console.warn(
        'Warning: SUPABASE_URL or SUPABASE_SECRET_KEY is missing in backend/.env'
      );
    }
  });
}
