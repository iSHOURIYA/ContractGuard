import { Router } from 'express';
import { Types } from 'mongoose';
import { authenticate } from '../../common/middleware/authenticate.js';
import { requireUserId } from '../../common/types/auth.js';
import { AppError } from '../../common/errors/app-error.js';
import { CheckModel } from '../checks/check.model.js';
import { MonitorModel } from '../monitors/monitor.model.js';
import { IncidentModel } from '../incidents/incident.model.js';

function metrics(checks: Array<{ outcome: string; availabilityPassed: boolean; contractPassed: boolean; latencyMs?: number }>) {
  const executed = checks.length; const available = checks.filter((check) => check.availabilityPassed).length; const evaluable = checks.filter((check) => check.contractPassed !== false).length; const compliant = checks.filter((check) => check.contractPassed).length; const latencies = checks.flatMap((check) => typeof check.latencyMs === 'number' ? [check.latencyMs] : []).sort((a, b) => a - b);
  return { executedChecks: executed, availabilityPercent: executed ? Number((available / executed * 100).toFixed(2)) : null, contractCompliancePercent: evaluable ? Number((compliant / evaluable * 100).toFixed(2)) : null, averageLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null, p95LatencyMs: latencies.length ? latencies[Math.min(latencies.length - 1, Math.ceil(latencies.length * 0.95) - 1)] : null };
}

export function createAnalyticsRouter(jwtSecret: string): Router {
  const router = Router(); router.use(authenticate(jwtSecret));
  router.get('/analytics/overview', async (req, res) => { const userId = requireUserId(req.userId); const checks = await CheckModel.find({ userId }).select('outcome availabilityPassed contractPassed latencyMs').lean(); const openIncidents = await IncidentModel.countDocuments({ userId, status: { $in: ['OPEN', 'ACKNOWLEDGED'] } }); res.json({ success: true, data: { ...metrics(checks), openIncidents } }); });
  router.get('/monitors/:id/analytics', async (req, res) => { if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid monitor ID'); const userId = requireUserId(req.userId); if (!await MonitorModel.exists({ _id: req.params.id, userId })) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor not found'); const checks = await CheckModel.find({ monitorId: req.params.id, userId }).select('outcome availabilityPassed contractPassed latencyMs').lean(); res.json({ success: true, data: metrics(checks) }); });
  return router;
}
