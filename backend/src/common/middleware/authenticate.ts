import jwt, { type JwtPayload } from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { AppError } from '../errors/app-error.js';

interface AuthPayload extends JwtPayload { sub: string; }

export function authenticate(secret: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.header('authorization');
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) return next(new AppError(401, 'UNAUTHORIZED', 'Bearer token is required'));
    try {
      const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
      if (typeof decoded === 'string' || typeof decoded.sub !== 'string' || !Types.ObjectId.isValid(decoded.sub)) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Invalid authentication token'));
      }
      req.userId = new Types.ObjectId((decoded as AuthPayload).sub);
      return next();
    } catch {
      return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired authentication token'));
    }
  };
}
