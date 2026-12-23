import { PrismaClient } from '@prisma/client';

// Support standard DATABASE_URL (Prisma Postgres) as well as legacy Vercel Postgres env names
const dbUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.PRISMA_DATABASE_URL ||
  process.env.POSTGRES_URL;

const globalForPrisma = globalThis as unknown as {
  __efiPrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.__efiPrisma ||
  new PrismaClient(
    dbUrl
      ? {
          datasources: {
            db: { url: dbUrl },
          },
        }
      : undefined
  );

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__efiPrisma = prisma;
}

export const hasDatabaseUrl = Boolean(dbUrl);
