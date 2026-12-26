import { model, Schema, type Types } from 'mongoose';

export type ContractStatus = 'DRAFT' | 'APPROVED' | 'SUPERSEDED';
export interface ContractDocument { _id: Types.ObjectId; monitorId: Types.ObjectId; userId: Types.ObjectId; version: number; schema: unknown; sample: unknown; status: ContractStatus; capturedAt: Date; approvedAt: Date | null; createdAt: Date; updatedAt: Date; }

const contractSchema = new Schema<ContractDocument>({
  monitorId: { type: Schema.Types.ObjectId, ref: 'Monitor', required: true, index: true }, userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, version: { type: Number, required: true, min: 1 }, schema: { type: Schema.Types.Mixed, required: true }, sample: { type: Schema.Types.Mixed, required: true }, status: { type: String, enum: ['DRAFT', 'APPROVED', 'SUPERSEDED'], default: 'DRAFT', index: true }, capturedAt: { type: Date, default: Date.now }, approvedAt: { type: Date, default: null },
}, { timestamps: true });
contractSchema.index({ monitorId: 1, version: 1 }, { unique: true });
contractSchema.index({ monitorId: 1, status: 1, version: -1 });
export const ContractModel = model<ContractDocument>('Contract', contractSchema);
