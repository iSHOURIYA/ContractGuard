import { model, Schema, type Types } from 'mongoose';
import type { CheckOutcome, Violation } from '../../engines/contract/types.js';

export interface CheckDocument { _id: Types.ObjectId; monitorId: Types.ObjectId; userId: Types.ObjectId; contractId: Types.ObjectId | null; runId: string; outcome: CheckOutcome; httpStatus?: number; latencyMs?: number; responseSizeBytes: number; availabilityPassed: boolean; contractPassed: boolean; assertionsPassed: boolean; latencyPassed: boolean; violations: unknown[]; errorCode?: string; errorMessage?: string; trigger: 'MANUAL' | 'SCHEDULED'; checkedAt: Date; expiresAt: Date; createdAt: Date; }

const checkSchema = new Schema<CheckDocument>({
  monitorId: { type: Schema.Types.ObjectId, ref: 'Monitor', required: true, index: true }, userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, contractId: { type: Schema.Types.ObjectId, ref: 'Contract', default: null }, runId: { type: String, required: true, unique: true, index: true }, outcome: { type: String, enum: ['PASS', 'WARNING', 'FAIL', 'ERROR'], required: true, index: true }, httpStatus: { type: Number, min: 100, max: 599 }, latencyMs: { type: Number, min: 0 }, responseSizeBytes: { type: Number, required: true, min: 0, default: 0 }, availabilityPassed: { type: Boolean, required: true }, contractPassed: { type: Boolean, required: true }, assertionsPassed: { type: Boolean, required: true }, latencyPassed: { type: Boolean, required: true }, violations: { type: Schema.Types.Mixed, default: [] }, errorCode: String, errorMessage: String, trigger: { type: String, enum: ['MANUAL', 'SCHEDULED'], required: true }, checkedAt: { type: Date, required: true, default: Date.now, index: true }, expiresAt: { type: Date, required: true, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
}, { versionKey: false });
checkSchema.index({ monitorId: 1, checkedAt: -1 });
checkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const CheckModel = model<CheckDocument>('Check', checkSchema);
