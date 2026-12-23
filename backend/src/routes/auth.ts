import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { hashPassword, verifyPassword, signToken, requireAuth, type AuthRequest, type UserRole } from '../auth.js';

export const authRouter = Router();

const wrap = (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };

authRouter.post('/login', wrap(async (req, res) => {
  const parsed = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: parsed.data.email.trim(), mode: 'insensitive' } },
  });

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const authUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserRole,
    chapter: user.chapter,
    wallet_address: user.wallet_address,
  };
  res.json({ token: signToken(authUser), user: { ...authUser, bio: user.bio } });
}));

authRouter.post('/register', wrap(async (req, res) => {
  const parsed = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(8).max(100),
    chapter: z.string().max(80).default('Chennai HQ'),
    wallet_address: z.string().max(80).optional().nullable(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration fields.', details: parsed.error.flatten() });
    return;
  }

  const exists = await prisma.user.findFirst({
    where: { email: { equals: parsed.data.email, mode: 'insensitive' } },
    select: { id: true },
  });
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const created = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      password_hash: hashPassword(parsed.data.password),
      role: 'VOLUNTEER',
      chapter: parsed.data.chapter,
      wallet_address: parsed.data.wallet_address ?? null,
      created_at: new Date().toISOString(),
    },
  });

  const authUser = {
    id: created.id,
    name: created.name,
    email: created.email,
    role: 'VOLUNTEER' as UserRole,
    chapter: created.chapter,
    wallet_address: created.wallet_address,
  };
  res.status(201).json({ token: signToken(authUser), user: authUser });
}));

authRouter.get('/me', requireAuth, wrap(async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, role: true, chapter: true, wallet_address: true, bio: true, created_at: true },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json(user);
}));
