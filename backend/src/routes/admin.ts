import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { db, extractYoutubeId, slugify } from '../db.js';
import { requireAuth, requireRole, type AuthRequest } from '../auth.js';
import { appendLedgerBlock, verifyLedgerIntegrity } from '../ledger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = process.env.VERCEL
  ? '/tmp/efi-uploads'
  : path.resolve(__dirname, '../../public/uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole(['SUPER_ADMIN', 'EDITOR', 'CHAPTER_LEAD']));

// ---------------- ANALYTICS DASHBOARD ----------------

adminRouter.get('/analytics/dashboard', (_req, res) => {
  const geoAgg = db.prepare(
    `SELECT COALESCE(SUM(water_bodies_restored), 0) as wb, COALESCE(SUM(urban_forests_created), 0) as uf,
            COALESCE(SUM(ongoing_projects), 0) as ongoing, COALESCE(SUM(trees_planted), 0) as trees, COUNT(*) as districts
     FROM district_stats`
  ).get() as Record<string, number>;
  const statesCount = (db.prepare('SELECT COUNT(*) as c FROM state_regions WHERE active=1').get() as { c: number }).c;

  const projects = db.prepare(
    `SELECT COUNT(*) as total, SUM(CASE WHEN status='Completed' THEN 1 ELSE 0 END) as completed,
            SUM(CASE WHEN status='Ongoing' THEN 1 ELSE 0 END) as ongoing,
            SUM(CASE WHEN status='Planned' THEN 1 ELSE 0 END) as planned,
            COALESCE(SUM(area_acres), 0) as total_acres, COALESCE(SUM(silt_removed_tons), 0) as total_silt,
            COALESCE(SUM(trees_planted), 0) as total_trees
     FROM projects`
  ).get() as Record<string, number>;

  const byCategory = db.prepare('SELECT category as name, COUNT(*) as value FROM projects GROUP BY category ORDER BY value DESC').all();
  const byState = db.prepare(
    `SELECT state_name as name, SUM(water_bodies_restored) as water_bodies, SUM(urban_forests_created) as urban_forests
     FROM district_stats GROUP BY state_name ORDER BY water_bodies DESC LIMIT 10`
  ).all();

  const volunteers = db.prepare(
    `SELECT COUNT(*) as total, SUM(CASE WHEN status='Checked-In' OR status='Completed' THEN 1 ELSE 0 END) as verified
     FROM volunteer_registrations`
  ).get() as Record<string, number>;

  const blog = db.prepare(
    `SELECT COUNT(*) as total, SUM(CASE WHEN status='Published' THEN 1 ELSE 0 END) as published,
            SUM(CASE WHEN status='Draft' THEN 1 ELSE 0 END) as drafts, COALESCE(SUM(views), 0) as total_views
     FROM blog_posts`
  ).get() as Record<string, number>;

  const slidesCount = (db.prepare('SELECT COUNT(*) as c FROM before_after_slides').get() as { c: number }).c;
  const videosCount = (db.prepare('SELECT COUNT(*) as c FROM youtube_stories').get() as { c: number }).c;
  const openMessages = (db.prepare("SELECT COUNT(*) as c FROM contact_messages WHERE status='Open'").get() as { c: number }).c;
  const subscribers = (db.prepare('SELECT COUNT(*) as c FROM subscribers').get() as { c: number }).c;
  const recentLedger = db.prepare('SELECT block_index, timestamp, event_type, title, hash FROM impact_ledger ORDER BY block_index DESC LIMIT 8').all();

  res.json({
    geo: { ...geoAgg, states: statesCount },
    projects,
    byCategory,
    byState,
    volunteers,
    blog,
    slidesCount,
    videosCount,
    openMessages,
    subscribers,
    ledgerIntegrity: verifyLedgerIntegrity(),
    recentLedger,
  });
});

// ---------------- IMAGE UPLOAD ----------------

adminRouter.post('/uploads', (req, res) => {
  const parsed = z.object({ filename: z.string().min(1).max(160), dataUrl: z.string().min(20) }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid upload payload' }); return; }
  const match = parsed.data.dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/);
  if (!match) { res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' }); return; }
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length > 8 * 1024 * 1024) { res.status(400).json({ error: 'Image must be 8 MB or smaller.' }); return; }
  const outName = `${slugify(path.parse(parsed.data.filename).name) || 'efi-asset'}-${Date.now()}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, outName), buffer);
  res.status(201).json({ url: `/media/uploads/${outName}`, size: buffer.length });
});

// ---------------- STATES & DISTRICTS CRUD ----------------

adminRouter.get('/states', (_req, res) => {
  res.json(db.prepare('SELECT * FROM state_regions ORDER BY name ASC').all());
});

adminRouter.post('/states', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  const parsed = z.object({
    name: z.string().min(2).max(80),
    code: z.string().min(2).max(4),
    zone: z.enum(['North', 'South', 'East', 'West', 'Central', 'North-East']),
    lat: z.number(),
    lng: z.number(),
    chapter_tag: z.string().default(''),
    summary: z.string().default(''),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid state data' }); return; }
  const d = parsed.data;
  try {
    const info = db.prepare(
      `INSERT INTO state_regions (name, code, zone, lat, lng, chapter_tag, summary, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(d.name.trim(), d.code.toUpperCase(), d.zone, d.lat, d.lng, d.chapter_tag, d.summary);
    res.status(201).json(db.prepare('SELECT * FROM state_regions WHERE id = ?').get(Number(info.lastInsertRowid)));
  } catch {
    res.status(409).json({ error: 'State already exists' });
  }
});

adminRouter.get('/districts', (_req, res) => {
  res.json(db.prepare('SELECT * FROM district_stats ORDER BY state_name ASC, district_name ASC').all());
});

const districtSchema = z.object({
  state_name: z.string().min(2).max(80),
  district_name: z.string().min(2).max(100),
  water_bodies_restored: z.number().int().min(0),
  urban_forests_created: z.number().int().min(0),
  ongoing_projects: z.number().int().min(0).default(0),
  trees_planted: z.number().int().min(0).default(0),
  notes: z.string().max(400).default(''),
});

adminRouter.post('/districts', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  const parsed = districtSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid district metrics' }); return; }
  const d = parsed.data;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO district_stats (state_name, district_name, water_bodies_restored, urban_forests_created, ongoing_projects, trees_planted, notes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(state_name, district_name) DO UPDATE SET
       water_bodies_restored=excluded.water_bodies_restored,
       urban_forests_created=excluded.urban_forests_created,
       ongoing_projects=excluded.ongoing_projects,
       trees_planted=excluded.trees_planted,
       notes=excluded.notes,
       updated_at=excluded.updated_at`
  ).run(d.state_name, d.district_name, d.water_bodies_restored, d.urban_forests_created, d.ongoing_projects, d.trees_planted, d.notes, now);
  appendLedgerBlock({
    eventType: 'TELEMETRY_AUDIT',
    entityRef: `DIST-${slugify(d.district_name).toUpperCase()}`,
    title: `District Updated: ${d.district_name}, ${d.state_name} (${d.water_bodies_restored} WB / ${d.urban_forests_created} UF)`,
    payload: d,
  });
  res.status(201).json(db.prepare('SELECT * FROM district_stats WHERE state_name=? AND district_name=?').get(d.state_name, d.district_name));
});

adminRouter.put('/districts/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  const id = Number(req.params.id);
  const parsed = districtSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid district metrics' }); return; }
  const existing = db.prepare('SELECT * FROM district_stats WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!existing) { res.status(404).json({ error: 'District not found' }); return; }
  const m = { ...existing, ...parsed.data };
  db.prepare(
    `UPDATE district_stats SET state_name=?, district_name=?, water_bodies_restored=?, urban_forests_created=?, ongoing_projects=?, trees_planted=?, notes=?, updated_at=? WHERE id=?`
  ).run(String(m.state_name), String(m.district_name), Number(m.water_bodies_restored), Number(m.urban_forests_created), Number(m.ongoing_projects), Number(m.trees_planted), String(m.notes || ''), new Date().toISOString(), id);
  res.json(db.prepare('SELECT * FROM district_stats WHERE id=?').get(id));
});

adminRouter.delete('/districts/:id', requireRole(['SUPER_ADMIN']), (req, res) => {
  db.prepare('DELETE FROM district_stats WHERE id=?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// ---------------- BEFORE / AFTER SLIDES CRUD ----------------

adminRouter.get('/before-after', (_req, res) => {
  res.json(db.prepare('SELECT s.*, p.title as project_title FROM before_after_slides s LEFT JOIN projects p ON s.project_id=p.id ORDER BY s.sort_order ASC, s.id DESC').all());
});

const slideSchema = z.object({
  title: z.string().min(3).max(160),
  project_id: z.number().int().positive().nullable().optional(),
  location: z.string().min(2).max(120),
  state: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  before_image_url: z.string().min(1),
  after_image_url: z.string().min(1),
  before_label: z.string().default('Before Restoration'),
  after_label: z.string().default('After Restoration'),
  before_metric: z.string().default(''),
  after_metric: z.string().default(''),
  caption: z.string().default(''),
  sort_order: z.number().int().default(0),
  active: z.boolean().default(true),
});

adminRouter.post('/before-after', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD', 'EDITOR']), (req, res) => {
  const parsed = slideSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid slide payload', details: parsed.error.flatten() }); return; }
  const d = parsed.data;
  const info = db.prepare(
    `INSERT INTO before_after_slides
      (title, project_id, location, state, district, before_image_url, after_image_url, before_label, after_label, before_metric, after_metric, caption, sort_order, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(d.title, d.project_id ?? null, d.location, d.state, d.district, d.before_image_url, d.after_image_url, d.before_label, d.after_label, d.before_metric, d.after_metric, d.caption, d.sort_order, d.active ? 1 : 0, new Date().toISOString());
  res.status(201).json(db.prepare('SELECT * FROM before_after_slides WHERE id=?').get(Number(info.lastInsertRowid)));
});

adminRouter.put('/before-after/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD', 'EDITOR']), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM before_after_slides WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!existing) { res.status(404).json({ error: 'Slide not found' }); return; }
  const m = { ...existing, ...req.body };
  db.prepare(
    `UPDATE before_after_slides SET title=?, project_id=?, location=?, state=?, district=?, before_image_url=?, after_image_url=?, before_label=?, after_label=?, before_metric=?, after_metric=?, caption=?, sort_order=?, active=? WHERE id=?`
  ).run(String(m.title), m.project_id ? Number(m.project_id) : null, String(m.location), String(m.state), String(m.district), String(m.before_image_url), String(m.after_image_url), String(m.before_label), String(m.after_label), String(m.before_metric || ''), String(m.after_metric || ''), String(m.caption || ''), Number(m.sort_order || 0), m.active ? 1 : 0, id);
  res.json(db.prepare('SELECT * FROM before_after_slides WHERE id=?').get(id));
});

adminRouter.delete('/before-after/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), (req, res) => {
  db.prepare('DELETE FROM before_after_slides WHERE id=?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// ---------------- YOUTUBE STORIES CRUD ----------------

adminRouter.get('/videos', (_req, res) => {
  res.json(db.prepare('SELECT y.*, p.title as project_title FROM youtube_stories y LEFT JOIN projects p ON y.project_id=p.id ORDER BY y.featured DESC, y.sort_order ASC, y.id DESC').all());
});

const videoSchema = z.object({
  title: z.string().min(3).max(160),
  youtube_url: z.string().url(),
  state: z.string().min(2).max(80),
  district: z.string().default(''),
  project_id: z.number().int().positive().nullable().optional(),
  category: z.string().default('Restoration Film'),
  thumbnail_url: z.string().default(''),
  duration_label: z.string().default('Film'),
  description: z.string().default(''),
  featured: z.boolean().default(false),
  sort_order: z.number().int().default(0),
});

adminRouter.post('/videos', requireRole(['SUPER_ADMIN', 'EDITOR', 'CHAPTER_LEAD']), (req, res) => {
  const parsed = videoSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid video data', details: parsed.error.flatten() }); return; }
  const d = parsed.data;
  const ytId = extractYoutubeId(d.youtube_url);
  const thumb = d.thumbnail_url || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '/media/images/hero-lake.jpg');
  const info = db.prepare(
    `INSERT INTO youtube_stories (title, youtube_url, youtube_id, state, district, project_id, category, thumbnail_url, duration_label, description, featured, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(d.title, d.youtube_url, ytId, d.state, d.district, d.project_id ?? null, d.category, thumb, d.duration_label, d.description, d.featured ? 1 : 0, d.sort_order, new Date().toISOString());
  res.status(201).json(db.prepare('SELECT * FROM youtube_stories WHERE id=?').get(Number(info.lastInsertRowid)));
});

adminRouter.delete('/videos/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), (req, res) => {
  db.prepare('DELETE FROM youtube_stories WHERE id=?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// ---------------- PROJECTS CRUD ----------------

const projectSchema = z.object({
  title: z.string().min(3).max(140),
  category: z.enum(['Lake Restoration', 'Pond Revival', 'Samudra Coast', 'ForesTree', 'Urban Wetland']),
  state: z.string().min(2).max(80),
  district: z.string().min(2).max(80).default(''),
  city: z.string().min(2).max(80),
  chapter: z.string().min(2).max(80),
  status: z.enum(['Ongoing', 'Completed', 'Planned']).default('Ongoing'),
  partner: z.string().min(2).max(160),
  area_acres: z.number().min(0),
  silt_removed_tons: z.number().min(0),
  capacity_liters: z.number().min(0),
  trees_planted: z.number().int().min(0),
  biodiversity_index: z.number().min(0).max(10),
  latitude: z.number().default(13.08),
  longitude: z.number().default(80.27),
  year_started: z.number().int(),
  year_completed: z.number().int().nullable().optional(),
  image_url: z.string().min(1),
  summary: z.string().min(10).max(1000),
  scientific_method: z.string().min(10).max(3000),
  featured: z.boolean().optional(),
});

adminRouter.get('/projects', (_req, res) => {
  res.json(db.prepare('SELECT * FROM projects ORDER BY id DESC').all());
});

adminRouter.post('/projects', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() }); return; }
  const d = parsed.data;
  const slug = `${slugify(d.title)}-${crypto.randomBytes(2).toString('hex')}`;
  const now = new Date().toISOString();
  const block = appendLedgerBlock({
    eventType: 'PROJECT_MILESTONE',
    entityRef: `PRJ-${slug.toUpperCase()}`,
    title: `New Restoration: ${d.title} (${d.state})`,
    payload: { state: d.state, district: d.district, status: d.status },
  });
  const info = db.prepare(
    `INSERT INTO projects (slug, title, category, state, district, city, chapter, status, partner, area_acres, silt_removed_tons, capacity_liters, trees_planted, biodiversity_index, latitude, longitude, year_started, year_completed, image_url, summary, scientific_method, ledger_hash, featured, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(slug, d.title, d.category, d.state, d.district || d.city, d.city, d.chapter, d.status, d.partner, d.area_acres, d.silt_removed_tons, d.capacity_liters, d.trees_planted, d.biodiversity_index, d.latitude, d.longitude, d.year_started, d.year_completed ?? null, d.image_url, d.summary, d.scientific_method, block.hash, d.featured ? 1 : 0, now, now);
  res.status(201).json(db.prepare('SELECT * FROM projects WHERE id=?').get(Number(info.lastInsertRowid)));
});

adminRouter.put('/projects/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!existing) { res.status(404).json({ error: 'Project not found' }); return; }
  const m = { ...existing, ...req.body };
  const block = appendLedgerBlock({ eventType: 'TELEMETRY_AUDIT', entityRef: `PRJ-${String(existing.slug).toUpperCase()}`, title: `Project Updated: ${String(m.title)}`, payload: { status: m.status, state: m.state } });
  db.prepare(
    `UPDATE projects SET title=?, category=?, state=?, district=?, city=?, chapter=?, status=?, partner=?, area_acres=?, silt_removed_tons=?, capacity_liters=?, trees_planted=?, biodiversity_index=?, latitude=?, longitude=?, year_started=?, year_completed=?, image_url=?, summary=?, scientific_method=?, featured=?, ledger_hash=?, updated_at=? WHERE id=?`
  ).run(String(m.title), String(m.category), String(m.state), String(m.district || m.city), String(m.city), String(m.chapter), String(m.status), String(m.partner), Number(m.area_acres), Number(m.silt_removed_tons), Number(m.capacity_liters), Number(m.trees_planted), Number(m.biodiversity_index), Number(m.latitude), Number(m.longitude), Number(m.year_started), m.year_completed ? Number(m.year_completed) : null, String(m.image_url), String(m.summary), String(m.scientific_method), m.featured ? 1 : 0, block.hash, new Date().toISOString(), id);
  res.json(db.prepare('SELECT * FROM projects WHERE id=?').get(id));
});

adminRouter.delete('/projects/:id', requireRole(['SUPER_ADMIN']), (req, res) => {
  db.prepare('DELETE FROM projects WHERE id=?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// ---------------- EVENTS ----------------

adminRouter.get('/events', (_req, res) => { res.json(db.prepare('SELECT * FROM events ORDER BY date_iso DESC, id DESC').all()); });
adminRouter.post('/events', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  const parsed = z.object({
    title: z.string().min(3), city: z.string().min(2), state: z.string().min(2), venue: z.string().min(3),
    date_iso: z.string().min(8), start_time: z.string().min(4), end_time: z.string().min(4),
    capacity: z.number().int().min(10).default(100), badge_tier: z.string().default('Riparian Scout'),
    status: z.enum(['Upcoming', 'Live', 'Completed', 'Cancelled']).default('Upcoming'),
    description: z.string().min(5), image_url: z.string().default('/media/images/volunteers-action.jpg'),
    lead_name: z.string().min(2),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid event payload' }); return; }
  const d = parsed.data;
  const info = db.prepare(
    `INSERT INTO events (slug, title, city, state, venue, date_iso, start_time, end_time, capacity, registered_count, badge_tier, status, description, image_url, lead_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`
  ).run(`${slugify(d.title)}-${crypto.randomBytes(2).toString('hex')}`, d.title, d.city, d.state, d.venue, d.date_iso, d.start_time, d.end_time, d.capacity, d.badge_tier, d.status, d.description, d.image_url, d.lead_name, new Date().toISOString());
  res.status(201).json(db.prepare('SELECT * FROM events WHERE id=?').get(Number(info.lastInsertRowid)));
});
adminRouter.delete('/events/:id', requireRole(['SUPER_ADMIN']), (req, res) => { db.prepare('DELETE FROM events WHERE id=?').run(Number(req.params.id)); res.json({ deleted: true }); });

// ---------------- VOLUNTEERS ----------------

adminRouter.get('/volunteers', (_req, res) => {
  res.json(db.prepare('SELECT v.*, e.title as event_title FROM volunteer_registrations v LEFT JOIN events e ON v.event_id=e.id ORDER BY v.id DESC').all());
});
adminRouter.patch('/volunteers/:id/status', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '');
  const existing = db.prepare('SELECT * FROM volunteer_registrations WHERE id=?').get(id) as { full_name: string; city: string; proof_hash: string | null } | undefined;
  if (!existing) { res.status(404).json({ error: 'Not found' }); return; }
  let proof = existing.proof_hash;
  if ((status === 'Checked-In' || status === 'Completed') && !proof) {
    proof = appendLedgerBlock({ eventType: 'VOLUNTEER_PROOF', entityRef: `VOL-${id}`, title: `Verified RSVP Attendance: ${existing.full_name}`, payload: { city: existing.city, status } }).hash;
  }
  db.prepare('UPDATE volunteer_registrations SET status=?, proof_hash=? WHERE id=?').run(status, proof, id);
  res.json(db.prepare('SELECT * FROM volunteer_registrations WHERE id=?').get(id));
});

// ---------------- DONATIONS ----------------

adminRouter.get('/donations', (_req, res) => {
  res.json(db.prepare('SELECT d.*, p.title as project_title FROM donations d LEFT JOIN projects p ON d.project_id=p.id ORDER BY d.id DESC').all());
});
adminRouter.patch('/donations/:id/verify', requireRole(['SUPER_ADMIN']), (req, res) => {
  const id = Number(req.params.id);
  const d = db.prepare('SELECT * FROM donations WHERE id=?').get(id) as { amount_inr: number; tx_ref: string; ledger_hash: string | null; tax_80g_ref: string | null } | undefined;
  if (!d) { res.status(404).json({ error: 'Not found' }); return; }
  const taxRef = d.tax_80g_ref || `EFI-80G-2026-${2000 + id}`;
  const hash = d.ledger_hash || appendLedgerBlock({ eventType: 'DONATION_VERIFIED', entityRef: d.tx_ref, title: `Donation Verified`, payload: { amount_inr: d.amount_inr, tax_80g_ref: taxRef } }).hash;
  db.prepare("UPDATE donations SET status='Verified', ledger_hash=?, tax_80g_ref=? WHERE id=?").run(hash, taxRef, id);
  res.json(db.prepare('SELECT * FROM donations WHERE id=?').get(id));
});

// ---------------- BLOG CMS (WITH PROJECT LINKING) ----------------

const blogSchema = z.object({
  title: z.string().min(4).max(180),
  subtitle: z.string().min(4).max(280),
  category: z.string().min(2).max(80),
  region_tag: z.string().min(2).max(60),
  project_id: z.number().int().positive().nullable().optional(),
  tags: z.array(z.string()).default([]),
  author_name: z.string().min(2).max(100),
  author_role: z.string().min(2).max(100),
  cover_image: z.string().min(1),
  read_time_min: z.number().int().min(1).max(60).default(5),
  excerpt: z.string().min(10).max(500),
  content_md: z.string().min(20),
  status: z.enum(['Published', 'Draft', 'Archived']).default('Draft'),
  featured: z.boolean().optional(),
});

adminRouter.get('/blog/posts', (_req, res) => {
  const rows = db.prepare('SELECT b.*, p.title as project_title FROM blog_posts b LEFT JOIN projects p ON b.project_id=p.id ORDER BY b.id DESC').all() as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({ ...r, tags: JSON.parse(String(r.tags_json || '[]')) })));
});

adminRouter.post('/blog/posts', requireRole(['SUPER_ADMIN', 'EDITOR']), (req, res) => {
  const parsed = blogSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid post data' }); return; }
  const d = parsed.data;
  const slug = `${slugify(d.title)}-${crypto.randomBytes(2).toString('hex')}`;
  const now = new Date().toISOString();
  const proofHash = d.status === 'Published'
    ? appendLedgerBlock({ eventType: 'BLOG_PUBLISHED', entityRef: `BLOG-${slug.toUpperCase()}`, title: `Story Published: ${d.title}`, payload: { slug, content_sha256: '0x' + crypto.createHash('sha256').update(d.content_md).digest('hex') } }).hash
    : null;
  const info = db.prepare(
    `INSERT INTO blog_posts (slug, title, subtitle, category, region_tag, project_id, tags_json, author_name, author_role, cover_image, read_time_min, excerpt, content_md, status, featured, views, claps, proof_hash, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`
  ).run(slug, d.title, d.subtitle, d.category, d.region_tag, d.project_id ?? null, JSON.stringify(d.tags), d.author_name, d.author_role, d.cover_image, d.read_time_min, d.excerpt, d.content_md, d.status, d.featured ? 1 : 0, proofHash, d.status === 'Published' ? now : null, now, now);
  res.status(201).json(db.prepare('SELECT * FROM blog_posts WHERE id=?').get(Number(info.lastInsertRowid)));
});

adminRouter.put('/blog/posts/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM blog_posts WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!existing) { res.status(404).json({ error: 'Not found' }); return; }
  const parsed = blogSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid update data' }); return; }
  const d = parsed.data;
  const nextStatus = d.status ?? String(existing.status);
  let proofHash = existing.proof_hash ? String(existing.proof_hash) : null;
  if (nextStatus === 'Published' && !proofHash) {
    proofHash = appendLedgerBlock({ eventType: 'BLOG_PUBLISHED', entityRef: `BLOG-${String(existing.slug).toUpperCase()}`, title: `Story Published: ${d.title ?? existing.title}`, payload: { slug: existing.slug } }).hash;
  }
  db.prepare(
    `UPDATE blog_posts SET title=?, subtitle=?, category=?, region_tag=?, project_id=?, tags_json=?, author_name=?, author_role=?, cover_image=?, read_time_min=?, excerpt=?, content_md=?, status=?, featured=?, proof_hash=?, updated_at=? WHERE id=?`
  ).run(
    d.title ?? String(existing.title), d.subtitle ?? String(existing.subtitle), d.category ?? String(existing.category),
    d.region_tag ?? String(existing.region_tag), d.project_id !== undefined ? d.project_id : (existing.project_id ? Number(existing.project_id) : null),
    d.tags ? JSON.stringify(d.tags) : String(existing.tags_json), d.author_name ?? String(existing.author_name),
    d.author_role ?? String(existing.author_role), d.cover_image ?? String(existing.cover_image),
    d.read_time_min ?? Number(existing.read_time_min), d.excerpt ?? String(existing.excerpt),
    d.content_md ?? String(existing.content_md), nextStatus, d.featured !== undefined ? (d.featured ? 1 : 0) : Number(existing.featured),
    proofHash, new Date().toISOString(), id
  );
  res.json(db.prepare('SELECT * FROM blog_posts WHERE id=?').get(id));
});

adminRouter.delete('/blog/posts/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), (req, res) => { db.prepare('DELETE FROM blog_posts WHERE id=?').run(Number(req.params.id)); res.json({ deleted: true }); });

adminRouter.get('/blog/comments', (_req, res) => {
  res.json(db.prepare('SELECT c.*, p.title as post_title FROM blog_comments c LEFT JOIN blog_posts p ON c.post_id=p.id ORDER BY c.id DESC').all());
});
adminRouter.patch('/blog/comments/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), (req, res) => {
  db.prepare('UPDATE blog_comments SET status=? WHERE id=?').run(String(req.body?.status || 'Approved'), Number(req.params.id));
  res.json({ ok: true });
});
adminRouter.delete('/blog/comments/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), (req, res) => {
  db.prepare('DELETE FROM blog_comments WHERE id=?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// ---------------- BADGES / LEDGER / MESSAGES / SETTINGS ----------------

adminRouter.get('/badges', (_req, res) => { res.json(db.prepare('SELECT * FROM soulbound_badges ORDER BY id DESC').all()); });
adminRouter.patch('/badges/:id/revoke', requireRole(['SUPER_ADMIN']), (req, res) => { db.prepare("UPDATE soulbound_badges SET status='Revoked' WHERE id=?").run(Number(req.params.id)); res.json({ ok: true }); });
adminRouter.get('/ledger/audit', (_req, res) => { res.json(verifyLedgerIntegrity()); });
adminRouter.get('/reports', (_req, res) => {
  res.json(db.prepare('SELECT * FROM waterbody_reports ORDER BY id DESC').all());
});
adminRouter.patch('/reports/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => {
  db.prepare('UPDATE waterbody_reports SET status=? WHERE id=?').run(String(req.body?.status || 'Reviewed'), Number(req.params.id));
  res.json({ ok: true });
});

adminRouter.get('/messages', (_req, res) => { res.json(db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all()); });
adminRouter.patch('/messages/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), (req, res) => { db.prepare('UPDATE contact_messages SET status=? WHERE id=?').run(String(req.body?.status || 'Open'), Number(req.params.id)); res.json({ ok: true }); });
adminRouter.get('/subscribers', (_req, res) => { res.json(db.prepare('SELECT * FROM subscribers ORDER BY id DESC').all()); });
adminRouter.put('/settings', requireRole(['SUPER_ADMIN']), (req, res) => {
  const now = new Date().toISOString();
  const stmt = db.prepare(`INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`);
  for (const [k, v] of Object.entries(req.body as Record<string, string>)) {
    if (typeof v === 'string') stmt.run(k, v, now);
  }
  res.json({ ok: true });
});
adminRouter.get('/users', requireRole(['SUPER_ADMIN']), (_req: AuthRequest, res) => {
  res.json(db.prepare('SELECT id, name, email, role, chapter, wallet_address, bio, created_at FROM users ORDER BY id ASC').all());
});
