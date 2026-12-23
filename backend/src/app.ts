import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasDatabaseUrl } from './prisma.js';
import { seedDatabase } from './seed.js';
import { publicRouter } from './routes/public.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isVercel = Boolean(process.env.VERCEL);
const app = express();

// Lazy safe auto-seed once per cold start when DATABASE_URL is connected
let seedAttempted = false;
async function ensureSeededOnce(): Promise<void> {
  if (seedAttempted || !hasDatabaseUrl) return;
  seedAttempted = true;
  try {
    const res = await seedDatabase(false);
    if (res.seeded) console.log('🌱', res.message);
  } catch (err) {
    console.warn('[SEED SKIP]', err instanceof Error ? err.message : err);
  }
}

const allowedOrigins = (
  process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:5175'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^http:\/\/localhost:\d+$/.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
      ) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '8mb' }));

// Trigger lazy auto-seed on API traffic
app.use('/api', (_req, _res, next) => {
  ensureSeededOnce().finally(next);
});

// Runtime uploads (/tmp on Vercel serverless, public/uploads locally)
const uploadsDir = isVercel ? '/tmp/efi-uploads' : path.resolve(__dirname, '../public/uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/media/uploads', express.static(uploadsDir));

// Bundled static assets (EFI official logo, field posters, program badges & editorial photos)
const bundledPublicDir = fs.existsSync(path.resolve(__dirname, '../public'))
  ? path.resolve(__dirname, '../public')
  : path.resolve(process.cwd(), 'public');
app.use('/media', express.static(bundledPublicDir));
app.use(express.static(bundledPublicDir));

app.get('/', (_req, res) => {
  res.json({
    service: 'EFI Pan-India Backend API',
    status: 'ok',
    database: hasDatabaseUrl ? 'prisma-postgresql (configured)' : 'DATABASE_URL not set',
    health: '/api/health',
  });
});

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api', publicRouter);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API ERROR]', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

export default app;
