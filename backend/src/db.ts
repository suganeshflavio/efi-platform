import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isVercel = Boolean(process.env.VERCEL);
const defaultDbPath = isVercel
  ? '/tmp/efi.db'
  : path.resolve(__dirname, '../data/efi.db');
const dbPath = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : defaultDbPath;

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function ensureColumn(table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'VOLUNTEER',
      chapter TEXT NOT NULL DEFAULT 'Chennai HQ',
      wallet_address TEXT,
      bio TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS state_regions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL,
      zone TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      chapter_tag TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS district_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      state_name TEXT NOT NULL,
      district_name TEXT NOT NULL,
      water_bodies_restored INTEGER NOT NULL DEFAULT 0,
      urban_forests_created INTEGER NOT NULL DEFAULT 0,
      ongoing_projects INTEGER NOT NULL DEFAULT 0,
      trees_planted INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE(state_name, district_name)
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL,
      chapter TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Ongoing',
      partner TEXT NOT NULL,
      area_acres REAL NOT NULL DEFAULT 0,
      silt_removed_tons REAL NOT NULL DEFAULT 0,
      capacity_liters REAL NOT NULL DEFAULT 0,
      trees_planted INTEGER NOT NULL DEFAULT 0,
      biodiversity_index REAL NOT NULL DEFAULT 0,
      latitude REAL NOT NULL DEFAULT 13.0827,
      longitude REAL NOT NULL DEFAULT 80.2707,
      year_started INTEGER NOT NULL,
      year_completed INTEGER,
      image_url TEXT NOT NULL,
      summary TEXT NOT NULL,
      scientific_method TEXT NOT NULL,
      ledger_hash TEXT,
      featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      schedule TEXT NOT NULL,
      impact_metric TEXT NOT NULL,
      icon TEXT NOT NULL,
      image_url TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      venue TEXT NOT NULL,
      date_iso TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 100,
      registered_count INTEGER NOT NULL DEFAULT 0,
      badge_tier TEXT NOT NULL DEFAULT 'Riparian Scout',
      status TEXT NOT NULL DEFAULT 'Upcoming',
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      lead_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS volunteer_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      city TEXT NOT NULL,
      role_type TEXT NOT NULL DEFAULT 'Citizen',
      wallet_address TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      proof_hash TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      donor_name TEXT NOT NULL,
      email TEXT NOT NULL,
      amount_inr REAL NOT NULL,
      payment_method TEXT NOT NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      wallet_address TEXT,
      tx_ref TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Verified',
      ledger_hash TEXT,
      tax_80g_ref TEXT,
      message TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS impact_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      block_index INTEGER NOT NULL UNIQUE,
      timestamp TEXT NOT NULL,
      event_type TEXT NOT NULL,
      entity_ref TEXT NOT NULL,
      title TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      prev_hash TEXT NOT NULL,
      hash TEXT NOT NULL,
      network_label TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS soulbound_badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_id TEXT NOT NULL UNIQUE,
      holder_name TEXT NOT NULL,
      holder_email TEXT NOT NULL,
      wallet_address TEXT NOT NULL,
      badge_name TEXT NOT NULL,
      tier TEXT NOT NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      hours_verified INTEGER NOT NULL DEFAULT 4,
      issued_at TEXT NOT NULL,
      tx_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Minted'
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      category TEXT NOT NULL,
      region_tag TEXT NOT NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      tags_json TEXT NOT NULL DEFAULT '[]',
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      read_time_min INTEGER NOT NULL DEFAULT 5,
      excerpt TEXT NOT NULL,
      content_md TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Published',
      featured INTEGER NOT NULL DEFAULT 0,
      views INTEGER NOT NULL DEFAULT 0,
      claps INTEGER NOT NULL DEFAULT 0,
      proof_hash TEXT,
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blog_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      author_email TEXT,
      wallet_address TEXT,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Approved',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS before_after_slides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      location TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      before_image_url TEXT NOT NULL,
      after_image_url TEXT NOT NULL,
      before_label TEXT NOT NULL DEFAULT 'Before Restoration',
      after_label TEXT NOT NULL DEFAULT 'After Restoration',
      before_metric TEXT NOT NULL DEFAULT '',
      after_metric TEXT NOT NULL DEFAULT '',
      caption TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS youtube_stories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      youtube_url TEXT NOT NULL,
      youtube_id TEXT,
      state TEXT NOT NULL,
      district TEXT NOT NULL DEFAULT '',
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      category TEXT NOT NULL DEFAULT 'Lake Story',
      thumbnail_url TEXT NOT NULL DEFAULT '',
      duration_label TEXT NOT NULL DEFAULT 'Film',
      description TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL DEFAULT 'web',
      wallet_address TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      city TEXT,
      inquiry_type TEXT NOT NULL DEFAULT 'General',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS eco_pledges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      short_action TEXT NOT NULL,
      category TEXT NOT NULL,
      icon_emoji TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      commit_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS waterbody_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      waterbody_name TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      reporter_name TEXT NOT NULL,
      reporter_email TEXT NOT NULL,
      condition_notes TEXT NOT NULL,
      photo_url TEXT,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Safe migrations for pre-existing local databases
  ensureColumn('projects', 'district', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('blog_posts', 'project_id', 'INTEGER REFERENCES projects(id) ON DELETE SET NULL');
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 90);
}

export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m?.[1]) return m[1];
  }
  return null;
}
