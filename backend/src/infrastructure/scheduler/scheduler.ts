import { randomUUID } from 'node:crypto';
import { MonitorModel } from '../../modules/monitors/monitor.model.js';
import { runCheck } from '../../modules/checks/check-runner.js';

const MAX_CONCURRENCY = 5;
const LEASE_MS = 120_000;

export function startScheduler(): () => void {
  let running = 0;
  let stopped = false;
  const tick = async (): Promise<void> => {
    if (stopped || running >= MAX_CONCURRENCY) return;
    while (!stopped && running < MAX_CONCURRENCY) {
      const now = new Date(); const leaseToken = randomUUID();
      const monitor = await MonitorModel.findOneAndUpdate({ state: 'ACTIVE', activeContractId: { $ne: null }, nextRunAt: { $lte: now }, $or: [{ leaseUntil: null }, { leaseUntil: { $lte: now } }] }, { $set: { leaseUntil: new Date(now.getTime() + LEASE_MS), leaseToken } }, { new: true }).lean();
      if (!monitor) return;
      running += 1;
      void runCheck(monitor, { trigger: 'SCHEDULED', leaseToken }).catch((error: unknown) => console.error('Scheduled check failed', error)).finally(() => { running -= 1; });
    }
  };
  const timer = setInterval(() => { void tick(); }, 5_000);
  void tick();
  return () => { stopped = true; clearInterval(timer); };
}
