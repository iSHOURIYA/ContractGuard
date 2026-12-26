import type { RequestHandler } from 'express';

export function corsMiddleware(origins: string): RequestHandler {
  const allowedOrigins = new Set(origins.split(',').map((origin) => origin.trim()).filter(Boolean));

  return (req, res, next) => {
    const origin = req.header('origin');
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Request-Id');
      res.setHeader('Access-Control-Max-Age', '600');
    }

    if (req.method === 'OPTIONS') {
      if (origin && !allowedOrigins.has(origin)) {
        res.status(403).json({ success: false, error: { code: 'CORS_ORIGIN_DENIED', message: 'Origin is not allowed' } });
        return;
      }
      res.status(204).end();
      return;
    }
    next();
  };
}
