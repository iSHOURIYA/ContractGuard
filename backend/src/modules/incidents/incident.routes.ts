import { Router } from 'express';
import { Types } from 'mongoose';
import { authenticate } from '../../common/middleware/authenticate.js';
import { requireUserId } from '../../common/types/auth.js';
import { AppError } from '../../common/errors/app-error.js';
import { IncidentModel } from './incident.model.js';
import { MonitorModel } from '../monitors/monitor.model.js';

export function createIncidentRouter(jwtSecret: string): Router {
  const router = Router(); router.use(authenticate(jwtSecret));
  router.get('/incidents', async (req, res) => { const incidents = await IncidentModel.find({ userId: requireUserId(req.userId) }).sort({ lastSeenAt: -1 }).lean(); res.json({ success: true, data: incidents }); });
  router.get('/monitors/:id/incidents', async (req, res) => { if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid monitor ID'); const userId = requireUserId(req.userId); if (!await MonitorModel.exists({ _id: req.params.id, userId })) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor not found'); const incidents = await IncidentModel.find({ monitorId: req.params.id, userId }).sort({ lastSeenAt: -1 }).lean(); res.json({ success: true, data: incidents }); });
  router.get('/incidents/:id', async (req, res) => { if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid incident ID'); const incident = await IncidentModel.findOne({ _id: req.params.id, userId: requireUserId(req.userId) }).lean(); if (!incident) throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found'); res.json({ success: true, data: incident }); });
  router.post('/incidents/:id/acknowledge', async (req, res) => { if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid incident ID'); const incident = await IncidentModel.findOneAndUpdate({ _id: req.params.id, userId: requireUserId(req.userId), status: 'OPEN' }, { $set: { status: 'ACKNOWLEDGED', acknowledgedAt: new Date() } }, { new: true }).lean(); if (!incident) throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Open incident not found'); res.json({ success: true, data: incident }); });
  return router;
}
