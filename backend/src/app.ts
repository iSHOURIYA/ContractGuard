import express from 'express';
import { errorHandler } from './common/middleware/error-handler.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createMonitorRouter } from './modules/monitors/monitor.routes.js';
import { databaseReady } from './config/database.js';
import { corsMiddleware } from './common/middleware/cors.js';

export function createApp(jwtSecret = 'development-only-secret-change-me-please', frontendOrigins = 'https://cg.shouriya.tech') {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));
  app.use(corsMiddleware(frontendOrigins));

  app.use('/api/v1/auth', createAuthRouter(jwtSecret));
  app.use('/api/v1/monitors', createMonitorRouter(jwtSecret));

  app.get('/api/v1/health/live', (_req, res) => {
    res.json({ success: true, data: { status: 'alive' } });
  });

  app.get('/api/v1/health/ready', (_req, res) => {
    const ready = databaseReady();
    res.status(ready ? 200 : 503).json({ success: ready, data: { status: ready ? 'ready' : 'not_ready' } });
  });

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  app.use(errorHandler);
  return app;
}
