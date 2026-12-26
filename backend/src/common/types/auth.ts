import type { Types } from 'mongoose';

declare global {
  namespace Express {
    interface Request {
      userId?: Types.ObjectId;
    }
  }
}

export function requireUserId(userId: Types.ObjectId | undefined): Types.ObjectId {
  if (!userId) throw new Error('Authenticated user ID is missing');
  return userId;
}
