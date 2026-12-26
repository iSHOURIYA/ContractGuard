import { Router } from 'express';
import mongoose, { Types } from 'mongoose';
import { authenticate } from '../../common/middleware/authenticate.js';
import { requireUserId } from '../../common/types/auth.js';
import { AppError } from '../../common/errors/app-error.js';
import { MonitorModel } from '../monitors/monitor.model.js';
import { ContractModel } from './contract.model.js';
import { executeGet } from '../../infrastructure/http/executor.js';
import { inferSchema } from '../../engines/contract/infer-schema.js';

async function ownedMonitor(id: string, userId: Types.ObjectId) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'INVALID_ID', 'Invalid monitor ID');
  const monitor = await MonitorModel.findOne({ _id: id, userId });
  if (!monitor) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
  return monitor;
}

export function createContractRouter(jwtSecret: string): Router {
  const router = Router();
  router.use(authenticate(jwtSecret));

  router.post('/monitors/:id/contracts/capture', async (req, res) => {
    const monitor = await ownedMonitor(req.params.id, requireUserId(req.userId));
    const response = await executeGet(monitor.request.url, monitor.config.timeoutMs);
    if (response.status !== monitor.config.expectedStatusCode) throw new AppError(502, 'BASELINE_STATUS_MISMATCH', `Expected HTTP ${monitor.config.expectedStatusCode} but received ${response.status}`);
    const latest = await ContractModel.findOne({ monitorId: monitor._id }).sort({ version: -1 }).select('version').lean();
    const contract = await ContractModel.create({ monitorId: monitor._id, userId: monitor.userId, version: (latest?.version ?? 0) + 1, schema: inferSchema(response.body), sample: response.body, status: 'DRAFT', capturedAt: new Date(), approvedAt: null });
    res.status(201).json({ success: true, data: contract });
  });

  router.get('/monitors/:id/contracts', async (req, res) => {
    const monitor = await ownedMonitor(req.params.id, requireUserId(req.userId));
    const contracts = await ContractModel.find({ monitorId: monitor._id, userId: monitor.userId }).sort({ version: -1 }).lean();
    res.json({ success: true, data: contracts });
  });

  router.get('/contracts/:id', async (req, res) => {
    if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid contract ID');
    const contract = await ContractModel.findOne({ _id: req.params.id, userId: requireUserId(req.userId) }).lean();
    if (!contract) throw new AppError(404, 'CONTRACT_NOT_FOUND', 'Contract not found');
    res.json({ success: true, data: contract });
  });

  router.post('/contracts/:id/approve', async (req, res) => {
    if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(400, 'INVALID_ID', 'Invalid contract ID');
    const userId = requireUserId(req.userId);
    const session = await mongoose.startSession();
    let approved;
    try {
      await session.withTransaction(async () => {
        const candidate = await ContractModel.findOne({ _id: req.params.id, userId, status: 'DRAFT' }).session(session);
        if (!candidate) throw new AppError(404, 'CONTRACT_NOT_FOUND', 'Draft contract not found');
        await ContractModel.updateMany({ monitorId: candidate.monitorId, userId, status: 'APPROVED' }, { $set: { status: 'SUPERSEDED' } }, { session });
        candidate.status = 'APPROVED'; candidate.approvedAt = new Date(); await candidate.save({ session });
        await MonitorModel.updateOne({ _id: candidate.monitorId, userId }, { $set: { activeContractId: candidate._id, state: 'ACTIVE', nextRunAt: new Date() } }, { session });
        approved = candidate.toObject();
      });
    } finally { await session.endSession(); }
    res.json({ success: true, data: approved });
  });
  return router;
}
