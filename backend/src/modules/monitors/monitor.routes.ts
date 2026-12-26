import { Router } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { MonitorModel } from './monitor.model.js';
import { AppError } from '../../common/errors/app-error.js';
import { authenticate } from '../../common/middleware/authenticate.js';
import { requireUserId } from '../../common/types/auth.js';

const assertionSchema = z.object({ id: z.string().min(1).max(100), path: z.string().regex(/^\/(?:[^/~]|~[01])*(?:\/(?:[^/~]|~[01])*)*$/), operator: z.enum(['EXISTS', 'EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN', 'GREATER_THAN_OR_EQUAL', 'LESS_THAN_OR_EQUAL', 'CONTAINS', 'IN']), expected: z.unknown().optional() });
const monitorInputSchema = z.object({ name: z.string().trim().min(1).max(150), description: z.string().trim().max(1000).optional(), request: z.object({ url: z.string().url(), method: z.literal('GET').default('GET') }), config: z.object({ intervalSeconds: z.number().int().min(30).max(86_400).optional(), timeoutMs: z.number().int().min(100).max(120_000).optional(), latencyThresholdMs: z.number().int().min(1).max(120_000).optional(), expectedStatusCode: z.number().int().min(100).max(599).optional(), failureThreshold: z.number().int().min(1).max(100).optional(), recoveryThreshold: z.number().int().min(1).max(100).optional() }).default({}), assertions: z.array(assertionSchema).max(50).default([]) });

export function createMonitorRouter(jwtSecret: string): Router {
  const router = Router();
  router.use(authenticate(jwtSecret));

  router.post('/', async (req, res) => {
    const parsed = monitorInputSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid monitor configuration', parsed.error.issues);
    const userId = requireUserId(req.userId);
    const monitor = await MonitorModel.create({ ...parsed.data, userId, state: 'DRAFT', health: 'UNKNOWN' });
    res.status(201).json({ success: true, data: monitor });
  });

  router.get('/', async (req, res) => {
    const monitors = await MonitorModel.find({ userId: requireUserId(req.userId), state: { $ne: 'ARCHIVED' } }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: monitors });
  });

  router.get('/:id', async (req, res) => {
    if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid monitor ID');
    const monitor = await MonitorModel.findOne({ _id: req.params.id, userId: requireUserId(req.userId) }).lean();
    if (!monitor) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
    res.json({ success: true, data: monitor });
  });

  router.delete('/:id', async (req, res) => {
    if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid monitor ID');
    const monitor = await MonitorModel.findOneAndUpdate({ _id: req.params.id, userId: requireUserId(req.userId) }, { $set: { state: 'ARCHIVED', nextRunAt: null, leaseUntil: null, leaseToken: null } }, { new: true }).lean();
    if (!monitor) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
    res.json({ success: true, data: monitor });
  });
  return router;
}
