import { prisma, hasDatabaseUrl } from './prisma.js';
import { seedDatabase } from './seed.js';

const TABLE_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "password_hash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'VOLUNTEER',
    "chapter" TEXT NOT NULL DEFAULT 'Chennai HQ',
    "wallet_address" TEXT,
    "bio" TEXT,
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "state_regions" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL UNIQUE,
    "code" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "chapter_tag" TEXT NOT NULL DEFAULT '',
    "active" INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS "district_stats" (
    "id" SERIAL PRIMARY KEY,
    "state_name" TEXT NOT NULL,
    "district_name" TEXT NOT NULL,
    "water_bodies_restored" INTEGER NOT NULL DEFAULT 0,
    "urban_forests_created" INTEGER NOT NULL DEFAULT 0,
    "ongoing_projects" INTEGER NOT NULL DEFAULT 0,
    "trees_planted" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "updated_at" TEXT NOT NULL,
    UNIQUE ("state_name", "district_name")
  )`,
  `CREATE TABLE IF NOT EXISTS "projects" (
    "id" SERIAL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "district" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL,
    "chapter" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Ongoing',
    "partner" TEXT NOT NULL,
    "area_acres" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "silt_removed_tons" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "capacity_liters" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "trees_planted" INTEGER NOT NULL DEFAULT 0,
    "biodiversity_index" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "latitude" DOUBLE PRECISION NOT NULL DEFAULT 13.0827,
    "longitude" DOUBLE PRECISION NOT NULL DEFAULT 80.2707,
    "year_started" INTEGER NOT NULL,
    "year_completed" INTEGER,
    "image_url" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "scientific_method" TEXT NOT NULL,
    "ledger_hash" TEXT,
    "featured" INTEGER NOT NULL DEFAULT 0,
    "created_at" TEXT NOT NULL,
    "updated_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "programs" (
    "id" SERIAL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "schedule" TEXT NOT NULL,
    "impact_metric" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "active" INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS "events" (
    "id" SERIAL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "title" TEXT NOT NULL,
    "program_id" INTEGER REFERENCES "programs"("id") ON DELETE SET NULL,
    "project_id" INTEGER REFERENCES "projects"("id") ON DELETE SET NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "date_iso" TEXT NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 100,
    "registered_count" INTEGER NOT NULL DEFAULT 0,
    "badge_tier" TEXT NOT NULL DEFAULT 'Riparian Scout',
    "status" TEXT NOT NULL DEFAULT 'Upcoming',
    "description" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "lead_name" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "volunteer_registrations" (
    "id" SERIAL PRIMARY KEY,
    "event_id" INTEGER REFERENCES "events"("id") ON DELETE SET NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "city" TEXT NOT NULL,
    "role_type" TEXT NOT NULL DEFAULT 'Citizen',
    "wallet_address" TEXT,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Confirmed',
    "proof_hash" TEXT,
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "donations" (
    "id" SERIAL PRIMARY KEY,
    "donor_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "amount_inr" DOUBLE PRECISION NOT NULL,
    "payment_method" TEXT NOT NULL,
    "project_id" INTEGER REFERENCES "projects"("id") ON DELETE SET NULL,
    "wallet_address" TEXT,
    "tx_ref" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Verified',
    "ledger_hash" TEXT,
    "tax_80g_ref" TEXT,
    "message" TEXT,
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "impact_ledger" (
    "id" SERIAL PRIMARY KEY,
    "block_index" INTEGER NOT NULL UNIQUE,
    "timestamp" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "entity_ref" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "payload_json" TEXT NOT NULL,
    "prev_hash" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "network_label" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "soulbound_badges" (
    "id" SERIAL PRIMARY KEY,
    "token_id" TEXT NOT NULL UNIQUE,
    "holder_name" TEXT NOT NULL,
    "holder_email" TEXT NOT NULL,
    "wallet_address" TEXT NOT NULL,
    "badge_name" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "project_id" INTEGER REFERENCES "projects"("id") ON DELETE SET NULL,
    "hours_verified" INTEGER NOT NULL DEFAULT 4,
    "issued_at" TEXT NOT NULL,
    "tx_hash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Minted'
  )`,
  `CREATE TABLE IF NOT EXISTS "blog_posts" (
    "id" SERIAL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "region_tag" TEXT NOT NULL,
    "project_id" INTEGER REFERENCES "projects"("id") ON DELETE SET NULL,
    "tags_json" TEXT NOT NULL DEFAULT '[]',
    "author_name" TEXT NOT NULL,
    "author_role" TEXT NOT NULL,
    "cover_image" TEXT NOT NULL,
    "read_time_min" INTEGER NOT NULL DEFAULT 5,
    "excerpt" TEXT NOT NULL,
    "content_md" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Published',
    "featured" INTEGER NOT NULL DEFAULT 0,
    "views" INTEGER NOT NULL DEFAULT 0,
    "claps" INTEGER NOT NULL DEFAULT 0,
    "proof_hash" TEXT,
    "published_at" TEXT,
    "created_at" TEXT NOT NULL,
    "updated_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "blog_comments" (
    "id" SERIAL PRIMARY KEY,
    "post_id" INTEGER NOT NULL REFERENCES "blog_posts"("id") ON DELETE CASCADE,
    "author_name" TEXT NOT NULL,
    "author_email" TEXT,
    "wallet_address" TEXT,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Approved',
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "before_after_slides" (
    "id" SERIAL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "project_id" INTEGER REFERENCES "projects"("id") ON DELETE SET NULL,
    "location" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "before_image_url" TEXT NOT NULL,
    "after_image_url" TEXT NOT NULL,
    "before_label" TEXT NOT NULL DEFAULT 'Before Restoration',
    "after_label" TEXT NOT NULL DEFAULT 'After Restoration',
    "before_metric" TEXT NOT NULL DEFAULT '',
    "after_metric" TEXT NOT NULL DEFAULT '',
    "caption" TEXT NOT NULL DEFAULT '',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" INTEGER NOT NULL DEFAULT 1,
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "youtube_stories" (
    "id" SERIAL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "youtube_url" TEXT NOT NULL,
    "youtube_id" TEXT,
    "state" TEXT NOT NULL,
    "district" TEXT NOT NULL DEFAULT '',
    "project_id" INTEGER REFERENCES "projects"("id") ON DELETE SET NULL,
    "category" TEXT NOT NULL DEFAULT 'Lake Story',
    "thumbnail_url" TEXT NOT NULL DEFAULT '',
    "duration_label" TEXT NOT NULL DEFAULT 'Film',
    "description" TEXT NOT NULL DEFAULT '',
    "featured" INTEGER NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "eco_pledges" (
    "id" SERIAL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "title" TEXT NOT NULL,
    "short_action" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "icon_emoji" TEXT NOT NULL,
    "color_hex" TEXT NOT NULL,
    "commit_count" INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS "waterbody_reports" (
    "id" SERIAL PRIMARY KEY,
    "waterbody_name" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "reporter_name" TEXT NOT NULL,
    "reporter_email" TEXT NOT NULL,
    "condition_notes" TEXT NOT NULL,
    "photo_url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'New',
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "subscribers" (
    "id" SERIAL PRIMARY KEY,
    "email" TEXT NOT NULL UNIQUE,
    "source" TEXT NOT NULL DEFAULT 'web',
    "wallet_address" TEXT,
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "contact_messages" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "city" TEXT,
    "inquiry_type" TEXT NOT NULL DEFAULT 'General',
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "created_at" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "site_settings" (
    "key" TEXT PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updated_at" TEXT NOT NULL
  )`,
];

let readyPromise: Promise<void> | null = null;
let verifiedReady = false;

async function initializeDatabase(): Promise<void> {
  // Fast check: if users + state_regions already exist and have data, skip DDL
  let tablesExist = false;
  try {
    await prisma.$queryRawUnsafe(`SELECT 1 FROM "users" LIMIT 1`);
    await prisma.$queryRawUnsafe(`SELECT 1 FROM "site_settings" LIMIT 1`);
    tablesExist = true;
  } catch {
    tablesExist = false;
  }

  if (!tablesExist) {
    console.log('🛠️ Creating missing PostgreSQL tables automatically...');
    for (const stmt of TABLE_STATEMENTS) {
      await prisma.$executeRawUnsafe(stmt);
    }
  }

  // Idempotent seed: only populates if state_regions is empty
  const res = await seedDatabase(false);
  if (res.seeded) {
    console.log('🌱', res.message);
  }
  verifiedReady = true;
}

export async function ensureDatabaseReady(): Promise<void> {
  if (verifiedReady || !hasDatabaseUrl) return;
  if (!readyPromise) {
    readyPromise = initializeDatabase().catch((err) => {
      // Allow retry on next request if cold-start init fails
      readyPromise = null;
      throw err;
    });
  }
  await readyPromise;
}
