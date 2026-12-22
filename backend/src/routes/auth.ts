import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { hashPassword, verifyPassword, signToken, requireAuth, type AuthRequest, type UserRole } from '../auth.js';

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db
    .prepare('SELECT id, name, email, password_hash, role, chapter, wallet_address, bio FROM users WHERE LOWER(email) = LOWER(?)')
    .get(parsed.data.email.trim()) as
    | {
        id: number;
        name: string;
        email: string;
        password_hash: string;
        role: UserRole;
        chapter: string;
        wallet_address: string | null;
        bio: string | null;
      }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const authUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    chapter: user.chapter,
    wallet_address: user.wallet_address,
  };
  const token = signToken(authUser);

  res.json({
    token,
    user: { ...authUser, bio: user.bio },
  });
});

authRouter.post('/register', (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(8).max(100),
    chapter: z.string().max(80).default('Chennai HQ'),
    wallet_address: z.string().max(80).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration fields.', details: parsed.error.flatten() });
    return;
  }

  const exists = db
    .prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)')
    .get(parsed.data.email);
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, chapter, wallet_address, created_at)
       VALUES (?, ?, ?, 'VOLUNTEER', ?, ?, ?)`
    )
    .run(
      parsed.data.name,
      parsed.data.email.toLowerCase(),
      hashPassword(parsed.data.password),
      parsed.data.chapter,
      parsed.data.wallet_address ?? null,
      now
    );

  const authUser = {
    id: Number(info.lastInsertRowid),
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    role: 'VOLUNTEER' as UserRole,
    chapter: parsed.data.chapter,
    wallet_address: parsed.data.wallet_address ?? null,
  };
  res.status(201).json({ token: signToken(authUser), user: authUser });
});

authRouter.get('/me', requireAuth, (req: AuthRequest, res) => {
  const user = db
    .prepare('SELECT id, name, email, role, chapter, wallet_address, bio, created_at FROM users WHERE id = ?')
    .get(req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json(user);
});
