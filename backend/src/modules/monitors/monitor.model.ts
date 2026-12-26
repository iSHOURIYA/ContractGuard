import { model, Schema, type Types } from 'mongoose';

export type MonitorState = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
export type MonitorHealth = 'UNKNOWN' | 'HEALTHY' | 'DEGRADED' | 'FAILING';

export interface MonitorDocument {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  description?: string;
  request: { url: string; method: 'GET' };
  config: { intervalSeconds: number; timeoutMs: number; latencyThresholdMs: number; expectedStatusCode: number; failureThreshold: number; recoveryThreshold: number };
  assertions: Array<{ id: string; path: string; operator: string; expected?: unknown }>;
  activeContractId: Types.ObjectId | null;
  state: MonitorState;
  health: MonitorHealth;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  lastCheckedAt: Date | null;
  nextRunAt: Date | null;
  leaseUntil: Date | null;
  leaseToken: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const monitorSchema = new Schema<MonitorDocument>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 1000 },
  request: { url: { type: String, required: true }, method: { type: String, enum: ['GET'], default: 'GET' } },
  config: {
    intervalSeconds: { type: Number, required: true, min: 30, default: 60 },
    timeoutMs: { type: Number, required: true, min: 100, max: 120_000, default: 5_000 },
    latencyThresholdMs: { type: Number, required: true, min: 1, default: 1_500 },
    expectedStatusCode: { type: Number, required: true, min: 100, max: 599, default: 200 },
    failureThreshold: { type: Number, required: true, min: 1, default: 2 },
    recoveryThreshold: { type: Number, required: true, min: 1, default: 2 },
  },
  assertions: [{ id: String, path: String, operator: String, expected: Schema.Types.Mixed }],
  activeContractId: { type: Schema.Types.ObjectId, ref: 'Contract', default: null },
  state: { type: String, enum: ['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED'], default: 'DRAFT', index: true },
  health: { type: String, enum: ['UNKNOWN', 'HEALTHY', 'DEGRADED', 'FAILING'], default: 'UNKNOWN' },
  consecutiveFailures: { type: Number, default: 0, min: 0 },
  consecutiveSuccesses: { type: Number, default: 0, min: 0 },
  lastCheckedAt: { type: Date, default: null },
  nextRunAt: { type: Date, default: null, index: true },
  leaseUntil: { type: Date, default: null },
  leaseToken: { type: String, default: null },
}, { timestamps: true });

monitorSchema.index({ userId: 1, createdAt: -1 });
monitorSchema.index({ state: 1, nextRunAt: 1, leaseUntil: 1 });

export const MonitorModel = model<MonitorDocument>('Monitor', monitorSchema);
