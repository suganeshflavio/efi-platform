import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth, requireRole, type AuthRequest } from '../auth.js';
import { appendLedgerBlock, verifyLedgerIntegrity } from '../ledger.js';
import { seedDatabase } from '../seed.js';
import { extractYoutubeId, safeParseJson, slugify } from '../utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = process.env.VERCEL
  ? '/tmp/efi-uploads'
  : path.resolve(__dirname, '../../public/uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole(['SUPER_ADMIN', 'EDITOR', 'CHAPTER_LEAD']));

const wrap = (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };

// ---------------- ONE-CLICK SEED (SUPER ADMIN) ----------------

adminRouter.post('/seed', requireRole(['SUPER_ADMIN']), wrap(async (req, res) => {
  const result = await seedDatabase(Boolean(req.body?.force));
  res.json(result);
}));

// ---------------- ANALYTICS DASHBOARD ----------------

adminRouter.get('/analytics/dashboard', wrap(async (_req, res) => {
  const [geoAgg, statesCount, allProjects, allDistricts, allVols, allPosts, slidesCount, videosCount, openMessages, subscribers, ledgerIntegrity, recentLedger] = await Promise.all([
    prisma.districtStat.aggregate({
      _sum: { water_bodies_restored: true, urban_forests_created: true, ongoing_projects: true, trees_planted: true },
      _count: { _all: true },
    }),
    prisma.stateRegion.count({ where: { active: 1 } }),
    prisma.project.findMany(),
    prisma.districtStat.findMany(),
    prisma.volunteerRegistration.findMany(),
    prisma.blogPost.findMany(),
    prisma.beforeAfterSlide.count(),
    prisma.youtubeStory.count(),
    prisma.contactMessage.count({ where: { status: 'Open' } }),
    prisma.subscriber.count(),
    verifyLedgerIntegrity(),
    prisma.impactLedger.findMany({
      orderBy: { block_index: 'desc' },
      take: 8,
      select: { block_index: true, timestamp: true, event_type: true, title: true, hash: true },
    }),
  ]);

  const catMap = new Map<string, number>();
  for (const p of allProjects) catMap.set(p.category, (catMap.get(p.category) || 0) + 1);
  const byCategory = Array.from(catMap.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  const stMap = new Map<string, { water_bodies: number; urban_forests: number }>();
  for (const d of allDistricts) {
    const cur = stMap.get(d.state_name) || { water_bodies: 0, urban_forests: 0 };
    cur.water_bodies += d.water_bodies_restored;
    cur.urban_forests += d.urban_forests_created;
    stMap.set(d.state_name, cur);
  }
  const byState = Array.from(stMap.entries()).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.water_bodies - a.water_bodies).slice(0, 10);

  res.json({
    geo: {
      wb: geoAgg._sum.water_bodies_restored ?? 0,
      uf: geoAgg._sum.urban_forests_created ?? 0,
      ongoing: geoAgg._sum.ongoing_projects ?? 0,
      trees: geoAgg._sum.trees_planted ?? 0,
      districts: geoAgg._count._all,
      states: statesCount,
    },
    projects: {
      total: allProjects.length,
      completed: allProjects.filter((p) => p.status === 'Completed').length,
      ongoing: allProjects.filter((p) => p.status === 'Ongoing').length,
      planned: allProjects.filter((p) => p.status === 'Planned').length,
      total_acres: allProjects.reduce((a, p) => a + p.area_acres, 0),
      total_silt: allProjects.reduce((a, p) => a + p.silt_removed_tons, 0),
      total_trees: allProjects.reduce((a, p) => a + p.trees_planted, 0),
    },
    byCategory,
    byState,
    volunteers: {
      total: allVols.length,
      verified: allVols.filter((v) => v.status === 'Checked-In' || v.status === 'Completed').length,
    },
    blog: {
      total: allPosts.length,
      published: allPosts.filter((p) => p.status === 'Published').length,
      drafts: allPosts.filter((p) => p.status === 'Draft').length,
      total_views: allPosts.reduce((a, p) => a + p.views, 0),
    },
    slidesCount,
    videosCount,
    openMessages,
    subscribers,
    ledgerIntegrity,
    recentLedger,
  });
}));

// ---------------- IMAGE UPLOAD ----------------

adminRouter.post('/uploads', wrap(async (req, res) => {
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
}));

// ---------------- STATES & DISTRICTS CRUD ----------------

adminRouter.get('/states', wrap(async (_req, res) => {
  res.json(await prisma.stateRegion.findMany({ orderBy: { name: 'asc' } }));
}));

adminRouter.post('/states', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  const parsed = z.object({
    name: z.string().min(2).max(80), code: z.string().min(2).max(4),
    zone: z.enum(['North', 'South', 'East', 'West', 'Central', 'North-East']),
    lat: z.number(), lng: z.number(), chapter_tag: z.string().default(''), summary: z.string().default(''),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid state data' }); return; }
  const d = parsed.data;
  try {
    const created = await prisma.stateRegion.create({ data: { name: d.name.trim(), code: d.code.toUpperCase(), zone: d.zone, lat: d.lat, lng: d.lng, chapter_tag: d.chapter_tag, summary: d.summary, active: 1 } });
    res.status(201).json(created);
  } catch {
    res.status(409).json({ error: 'State already exists' });
  }
}));

adminRouter.get('/districts', wrap(async (_req, res) => {
  res.json(await prisma.districtStat.findMany({ orderBy: [{ state_name: 'asc' }, { district_name: 'asc' }] }));
}));

const districtSchema = z.object({
  state_name: z.string().min(2).max(80),
  district_name: z.string().min(2).max(100),
  water_bodies_restored: z.number().int().min(0),
  urban_forests_created: z.number().int().min(0),
  ongoing_projects: z.number().int().min(0).default(0),
  trees_planted: z.number().int().min(0).default(0),
  notes: z.string().max(400).default(''),
});

adminRouter.post('/districts', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  const parsed = districtSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid district metrics' }); return; }
  const d = parsed.data;
  const now = new Date().toISOString();
  const row = await prisma.districtStat.upsert({
    where: { state_name_district_name: { state_name: d.state_name, district_name: d.district_name } },
    create: { ...d, updated_at: now },
    update: { ...d, updated_at: now },
  });
  await appendLedgerBlock({
    eventType: 'TELEMETRY_AUDIT', entityRef: `DIST-${slugify(d.district_name).toUpperCase()}`,
    title: `District Updated: ${d.district_name}, ${d.state_name} (${d.water_bodies_restored} WB / ${d.urban_forests_created} UF)`,
    payload: d,
  });
  res.status(201).json(row);
}));

adminRouter.put('/districts/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const parsed = districtSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid district metrics' }); return; }
  const updated = await prisma.districtStat.update({ where: { id }, data: { ...parsed.data, updated_at: new Date().toISOString() } });
  res.json(updated);
}));

adminRouter.delete('/districts/:id', requireRole(['SUPER_ADMIN']), wrap(async (req, res) => {
  await prisma.districtStat.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
}));

// ---------------- BEFORE / AFTER SLIDES CRUD ----------------

adminRouter.get('/before-after', wrap(async (_req, res) => {
  const rows = await prisma.beforeAfterSlide.findMany({
    orderBy: [{ sort_order: 'asc' }, { id: 'desc' }],
    include: { project: { select: { title: true } } },
  });
  res.json(rows.map(({ project, ...r }) => ({ ...r, project_title: project?.title ?? null })));
}));

adminRouter.post('/before-after', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD', 'EDITOR']), wrap(async (req, res) => {
  const parsed = z.object({
    title: z.string().min(3).max(160), project_id: z.number().int().positive().nullable().optional(),
    location: z.string().min(2).max(120), state: z.string().min(2).max(80), district: z.string().min(2).max(80),
    before_image_url: z.string().min(1), after_image_url: z.string().min(1),
    before_label: z.string().default('Before Restoration'), after_label: z.string().default('After Restoration'),
    before_metric: z.string().default(''), after_metric: z.string().default(''),
    caption: z.string().default(''), sort_order: z.number().int().default(0), active: z.boolean().default(true),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid slide payload' }); return; }
  const d = parsed.data;
  const created = await prisma.beforeAfterSlide.create({
    data: { ...d, project_id: d.project_id ?? null, active: d.active ? 1 : 0, created_at: new Date().toISOString() },
  });
  res.status(201).json(created);
}));

adminRouter.put('/before-after/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD', 'EDITOR']), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const data = { ...req.body };
  if (typeof data.active === 'boolean') data.active = data.active ? 1 : 0;
  res.json(await prisma.beforeAfterSlide.update({ where: { id }, data }));
}));

adminRouter.delete('/before-after/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), wrap(async (req, res) => {
  await prisma.beforeAfterSlide.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
}));

// ---------------- YOUTUBE STORIES CRUD ----------------

adminRouter.get('/videos', wrap(async (_req, res) => {
  const rows = await prisma.youtubeStory.findMany({
    orderBy: [{ featured: 'desc' }, { sort_order: 'asc' }, { id: 'desc' }],
    include: { project: { select: { title: true } } },
  });
  res.json(rows.map(({ project, ...r }) => ({ ...r, project_title: project?.title ?? null })));
}));

adminRouter.post('/videos', requireRole(['SUPER_ADMIN', 'EDITOR', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  const parsed = z.object({
    title: z.string().min(3).max(160), youtube_url: z.string().url(), state: z.string().min(2).max(80),
    district: z.string().default(''), project_id: z.number().int().positive().nullable().optional(),
    category: z.string().default('Restoration Film'), thumbnail_url: z.string().default(''),
    duration_label: z.string().default('Film'), description: z.string().default(''),
    featured: z.boolean().default(false), sort_order: z.number().int().default(0),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid video data' }); return; }
  const d = parsed.data;
  const ytId = extractYoutubeId(d.youtube_url);
  const created = await prisma.youtubeStory.create({
    data: {
      title: d.title, youtube_url: d.youtube_url, youtube_id: ytId, state: d.state, district: d.district,
      project_id: d.project_id ?? null, category: d.category,
      thumbnail_url: d.thumbnail_url || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '/media/images/hero-lake.jpg'),
      duration_label: d.duration_label, description: d.description,
      featured: d.featured ? 1 : 0, sort_order: d.sort_order, created_at: new Date().toISOString(),
    },
  });
  res.status(201).json(created);
}));

adminRouter.delete('/videos/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), wrap(async (req, res) => {
  await prisma.youtubeStory.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
}));

// ---------------- PROJECTS CRUD ----------------

const projectSchema = z.object({
  title: z.string().min(3).max(140),
  category: z.enum(['Lake Restoration', 'Pond Revival', 'Samudra Coast', 'ForesTree', 'Urban Wetland']),
  state: z.string().min(2).max(80), district: z.string().min(2).max(80).default(''),
  city: z.string().min(2).max(80), chapter: z.string().min(2).max(80),
  status: z.enum(['Ongoing', 'Completed', 'Planned']).default('Ongoing'),
  partner: z.string().min(2).max(160), area_acres: z.number().min(0),
  silt_removed_tons: z.number().min(0), capacity_liters: z.number().min(0),
  trees_planted: z.number().int().min(0), biodiversity_index: z.number().min(0).max(10),
  latitude: z.number().default(13.08), longitude: z.number().default(80.27),
  year_started: z.number().int(), year_completed: z.number().int().nullable().optional(),
  image_url: z.string().min(1), summary: z.string().min(10).max(1000),
  scientific_method: z.string().min(10).max(3000), featured: z.boolean().optional(),
});

adminRouter.get('/projects', wrap(async (_req, res) => {
  res.json(await prisma.project.findMany({ orderBy: { id: 'desc' } }));
}));

adminRouter.post('/projects', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() }); return; }
  const d = parsed.data;
  const slug = `${slugify(d.title)}-${crypto.randomBytes(2).toString('hex')}`;
  const now = new Date().toISOString();
  const block = await appendLedgerBlock({
    eventType: 'PROJECT_MILESTONE', entityRef: `PRJ-${slug.toUpperCase()}`,
    title: `New Restoration: ${d.title} (${d.state})`,
    payload: { state: d.state, district: d.district, status: d.status },
  });
  const created = await prisma.project.create({
    data: { ...d, slug, district: d.district || d.city, year_completed: d.year_completed ?? null, ledger_hash: block.hash, featured: d.featured ? 1 : 0, created_at: now, updated_at: now },
  });
  res.status(201).json(created);
}));

adminRouter.put('/projects/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) { res.status(404).json({ error: 'Project not found' }); return; }
  const parsed = projectSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Validation failed' }); return; }
  const d = parsed.data;
  const block = await appendLedgerBlock({
    eventType: 'TELEMETRY_AUDIT', entityRef: `PRJ-${existing.slug.toUpperCase()}`,
    title: `Project Updated: ${d.title ?? existing.title}`, payload: { status: d.status ?? existing.status },
  });
  const updated = await prisma.project.update({
    where: { id },
    data: {
      ...d,
      featured: d.featured !== undefined ? (d.featured ? 1 : 0) : existing.featured,
      ledger_hash: block.hash,
      updated_at: new Date().toISOString(),
    },
  });
  res.json(updated);
}));

adminRouter.delete('/projects/:id', requireRole(['SUPER_ADMIN']), wrap(async (req, res) => {
  await prisma.project.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
}));

// ---------------- EVENTS ----------------

adminRouter.get('/events', wrap(async (_req, res) => {
  res.json(await prisma.event.findMany({ orderBy: [{ date_iso: 'desc' }, { id: 'desc' }] }));
}));

adminRouter.post('/events', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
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
  const created = await prisma.event.create({
    data: { ...d, slug: `${slugify(d.title)}-${crypto.randomBytes(2).toString('hex')}`, registered_count: 0, created_at: new Date().toISOString() },
  });
  res.status(201).json(created);
}));

adminRouter.delete('/events/:id', requireRole(['SUPER_ADMIN']), wrap(async (req, res) => {
  await prisma.event.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
}));

// ---------------- VOLUNTEERS ----------------

adminRouter.get('/volunteers', wrap(async (_req, res) => {
  const rows = await prisma.volunteerRegistration.findMany({ orderBy: { id: 'desc' }, include: { event: { select: { title: true } } } });
  res.json(rows.map(({ event, ...v }) => ({ ...v, event_title: event?.title ?? null })));
}));

adminRouter.patch('/volunteers/:id/status', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '');
  const existing = await prisma.volunteerRegistration.findUnique({ where: { id } });
  if (!existing) { res.status(404).json({ error: 'Not found' }); return; }
  let proof = existing.proof_hash;
  if ((status === 'Checked-In' || status === 'Completed') && !proof) {
    proof = (await appendLedgerBlock({ eventType: 'VOLUNTEER_PROOF', entityRef: `VOL-${id}`, title: `Verified RSVP Attendance: ${existing.full_name}`, payload: { city: existing.city, status } })).hash;
  }
  res.json(await prisma.volunteerRegistration.update({ where: { id }, data: { status, proof_hash: proof } }));
}));

// ---------------- DONATIONS ----------------

adminRouter.get('/donations', wrap(async (_req, res) => {
  const rows = await prisma.donation.findMany({ orderBy: { id: 'desc' }, include: { project: { select: { title: true } } } });
  res.json(rows.map(({ project, ...d }) => ({ ...d, project_title: project?.title ?? null })));
}));

adminRouter.patch('/donations/:id/verify', requireRole(['SUPER_ADMIN']), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const d = await prisma.donation.findUnique({ where: { id } });
  if (!d) { res.status(404).json({ error: 'Not found' }); return; }
  const taxRef = d.tax_80g_ref || `EFI-80G-2026-${2000 + id}`;
  const hash = d.ledger_hash || (await appendLedgerBlock({ eventType: 'DONATION_VERIFIED', entityRef: d.tx_ref, title: 'Donation Verified', payload: { amount_inr: d.amount_inr, tax_80g_ref: taxRef } })).hash;
  res.json(await prisma.donation.update({ where: { id }, data: { status: 'Verified', ledger_hash: hash, tax_80g_ref: taxRef } }));
}));

// ---------------- BLOG CMS ----------------

const blogSchema = z.object({
  title: z.string().min(4).max(180), subtitle: z.string().min(4).max(280),
  category: z.string().min(2).max(80), region_tag: z.string().min(2).max(60),
  project_id: z.number().int().positive().nullable().optional(),
  tags: z.array(z.string()).default([]), author_name: z.string().min(2).max(100),
  author_role: z.string().min(2).max(100), cover_image: z.string().min(1),
  read_time_min: z.number().int().min(1).max(60).default(5), excerpt: z.string().min(10).max(500),
  content_md: z.string().min(20), status: z.enum(['Published', 'Draft', 'Archived']).default('Draft'),
  featured: z.boolean().optional(),
});

adminRouter.get('/blog/posts', wrap(async (_req, res) => {
  const rows = await prisma.blogPost.findMany({ orderBy: { id: 'desc' }, include: { project: { select: { title: true } } } });
  res.json(rows.map(({ project, ...r }) => ({ ...r, project_title: project?.title ?? null, tags: safeParseJson(r.tags_json, []) })));
}));

adminRouter.post('/blog/posts', requireRole(['SUPER_ADMIN', 'EDITOR']), wrap(async (req, res) => {
  const parsed = blogSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid post data' }); return; }
  const d = parsed.data;
  const slug = `${slugify(d.title)}-${crypto.randomBytes(2).toString('hex')}`;
  const now = new Date().toISOString();
  const proofHash = d.status === 'Published'
    ? (await appendLedgerBlock({ eventType: 'BLOG_PUBLISHED', entityRef: `BLOG-${slug.toUpperCase()}`, title: `Story Published: ${d.title}`, payload: { slug, content_sha256: '0x' + crypto.createHash('sha256').update(d.content_md).digest('hex') } })).hash
    : null;
  const created = await prisma.blogPost.create({
    data: {
      slug, title: d.title, subtitle: d.subtitle, category: d.category, region_tag: d.region_tag,
      project_id: d.project_id ?? null, tags_json: JSON.stringify(d.tags),
      author_name: d.author_name, author_role: d.author_role, cover_image: d.cover_image,
      read_time_min: d.read_time_min, excerpt: d.excerpt, content_md: d.content_md,
      status: d.status, featured: d.featured ? 1 : 0, proof_hash: proofHash,
      published_at: d.status === 'Published' ? now : null, created_at: now, updated_at: now,
    },
  });
  res.status(201).json(created);
}));

adminRouter.put('/blog/posts/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) { res.status(404).json({ error: 'Not found' }); return; }
  const parsed = blogSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid update data' }); return; }
  const d = parsed.data;
  const nextStatus = d.status ?? existing.status;
  let proofHash = existing.proof_hash;
  if (nextStatus === 'Published' && !proofHash) {
    proofHash = (await appendLedgerBlock({ eventType: 'BLOG_PUBLISHED', entityRef: `BLOG-${existing.slug.toUpperCase()}`, title: `Story Published: ${d.title ?? existing.title}`, payload: { slug: existing.slug } })).hash;
  }
  const updated = await prisma.blogPost.update({
    where: { id },
    data: {
      title: d.title ?? existing.title, subtitle: d.subtitle ?? existing.subtitle,
      category: d.category ?? existing.category, region_tag: d.region_tag ?? existing.region_tag,
      project_id: d.project_id !== undefined ? d.project_id : existing.project_id,
      tags_json: d.tags ? JSON.stringify(d.tags) : existing.tags_json,
      author_name: d.author_name ?? existing.author_name, author_role: d.author_role ?? existing.author_role,
      cover_image: d.cover_image ?? existing.cover_image, read_time_min: d.read_time_min ?? existing.read_time_min,
      excerpt: d.excerpt ?? existing.excerpt, content_md: d.content_md ?? existing.content_md,
      status: nextStatus, featured: d.featured !== undefined ? (d.featured ? 1 : 0) : existing.featured,
      proof_hash: proofHash, updated_at: new Date().toISOString(),
    },
  });
  res.json(updated);
}));

adminRouter.delete('/blog/posts/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), wrap(async (req, res) => {
  await prisma.blogPost.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
}));

adminRouter.get('/blog/comments', wrap(async (_req, res) => {
  const rows = await prisma.blogComment.findMany({ orderBy: { id: 'desc' }, include: { post: { select: { title: true } } } });
  res.json(rows.map(({ post, ...c }) => ({ ...c, post_title: post?.title ?? null })));
}));

adminRouter.patch('/blog/comments/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), wrap(async (req, res) => {
  await prisma.blogComment.update({ where: { id: Number(req.params.id) }, data: { status: String(req.body?.status || 'Approved') } });
  res.json({ ok: true });
}));

adminRouter.delete('/blog/comments/:id', requireRole(['SUPER_ADMIN', 'EDITOR']), wrap(async (req, res) => {
  await prisma.blogComment.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
}));

// ---------------- BADGES / LEDGER / REPORTS / MESSAGES / SETTINGS ----------------

adminRouter.get('/badges', wrap(async (_req, res) => { res.json(await prisma.soulboundBadge.findMany({ orderBy: { id: 'desc' } })); }));
adminRouter.patch('/badges/:id/revoke', requireRole(['SUPER_ADMIN']), wrap(async (req, res) => {
  await prisma.soulboundBadge.update({ where: { id: Number(req.params.id) }, data: { status: 'Revoked' } });
  res.json({ ok: true });
}));

adminRouter.get('/ledger/audit', wrap(async (_req, res) => { res.json(await verifyLedgerIntegrity()); }));

adminRouter.get('/reports', wrap(async (_req, res) => { res.json(await prisma.waterbodyReport.findMany({ orderBy: { id: 'desc' } })); }));
adminRouter.patch('/reports/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  await prisma.waterbodyReport.update({ where: { id: Number(req.params.id) }, data: { status: String(req.body?.status || 'Reviewed') } });
  res.json({ ok: true });
}));

adminRouter.get('/messages', wrap(async (_req, res) => { res.json(await prisma.contactMessage.findMany({ orderBy: { id: 'desc' } })); }));
adminRouter.patch('/messages/:id', requireRole(['SUPER_ADMIN', 'CHAPTER_LEAD']), wrap(async (req, res) => {
  await prisma.contactMessage.update({ where: { id: Number(req.params.id) }, data: { status: String(req.body?.status || 'Open') } });
  res.json({ ok: true });
}));

adminRouter.get('/subscribers', wrap(async (_req, res) => { res.json(await prisma.subscriber.findMany({ orderBy: { id: 'desc' } })); }));

adminRouter.put('/settings', requireRole(['SUPER_ADMIN']), wrap(async (req, res) => {
  const now = new Date().toISOString();
  for (const [key, value] of Object.entries(req.body as Record<string, string>)) {
    if (typeof value === 'string') {
      await prisma.siteSetting.upsert({
        where: { key },
        create: { key, value, updated_at: now },
        update: { value, updated_at: now },
      });
    }
  }
  res.json({ ok: true });
}));

adminRouter.get('/users', requireRole(['SUPER_ADMIN']), wrap(async (_req: AuthRequest, res) => {
  res.json(await prisma.user.findMany({
    orderBy: { id: 'asc' },
    select: { id: true, name: true, email: true, role: true, chapter: true, wallet_address: true, bio: true, created_at: true },
  }));
}));
