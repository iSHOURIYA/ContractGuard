import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { UserModel } from './user.model.js';
import { AppError } from '../../common/errors/app-error.js';
import { authenticate } from '../../common/middleware/authenticate.js';
import { requireUserId } from '../../common/types/auth.js';

const credentialsSchema = z.object({ name: z.string().trim().min(1).max(100).optional(), email: z.string().trim().email().max(320), password: z.string().min(8).max(72) });

export function createAuthRouter(jwtSecret: string): Router {
  const router = Router();
  router.post('/register', async (req, res) => {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success || !parsed.data.name) throw new AppError(400, 'VALIDATION_ERROR', 'Name, email and password are required', parsed.success ? [] : parsed.error.issues);
    const existing = await UserModel.exists({ email: parsed.data.email });
    if (existing) throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists');
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await UserModel.create({ name: parsed.data.name, email: parsed.data.email, passwordHash });
    const token = jwt.sign({ sub: user._id.toString() }, jwtSecret, { algorithm: 'HS256', expiresIn: '1h' });
    res.status(201).json({ success: true, data: { token, user: { id: user._id, name: user.name, email: user.email } } });
  });

  router.post('/login', async (req, res) => {
    const parsed = credentialsSchema.omit({ name: true }).safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid email or password', parsed.error.issues);
    const user = await UserModel.findOne({ email: parsed.data.email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    const token = jwt.sign({ sub: user._id.toString() }, jwtSecret, { algorithm: 'HS256', expiresIn: '1h' });
    res.json({ success: true, data: { token, user: { id: user._id, name: user.name, email: user.email } } });
  });

  router.get('/me', authenticate(jwtSecret), async (req, res) => {
    const user = await UserModel.findById(requireUserId(req.userId)).select('name email createdAt');
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    res.json({ success: true, data: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt } });
  });
  return router;
}
