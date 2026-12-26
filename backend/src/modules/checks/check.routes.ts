import { Router } from 'express';
import { Types } from 'mongoose';
import { authenticate } from '../../common/middleware/authenticate.js';
import { requireUserId } from '../../common/types/auth.js';
import { AppError } from '../../common/errors/app-error.js';
import { MonitorModel } from '../monitors/monitor.model.js';
import { CheckModel } from './check.model.js';

export function createCheckRouter(jwtSecret: string): Router {
  const router = Router(); router.use(authenticate(jwtSecret));
  router.get('/monitors/:id/checks', async (req, res) => {
    if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid monitor ID');
    const userId = requireUserId(req.userId); const monitor = await MonitorModel.exists({ _id: req.params.id, userId });
    if (!monitor) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
    const limit = Math.min(Number(req.query.limit) || 50, 100); const checks = await CheckModel.find({ monitorId: req.params.id, userId }).sort({ checkedAt: -1 }).limit(limit).lean();
    res.json({ success: true, data: checks });
  });
  router.get('/checks/:id', async (req, res) => {
    if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid check ID');
    const check = await CheckModel.findOne({ _id: req.params.id, userId: requireUserId(req.userId) }).lean();
    if (!check) throw new AppError(404, 'CHECK_NOT_FOUND', 'Check not found');
    res.json({ success: true, data: check });
  });
  return router;
}
