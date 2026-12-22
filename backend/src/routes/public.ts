import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db.js';
import { appendLedgerBlock, verifyLedgerIntegrity } from '../ledger.js';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => {
  const integrity = verifyLedgerIntegrity();
  res.json({
    status: 'ok',
    service: 'efi-bluegreen-backend',
    timestamp: new Date().toISOString(),
    ledger: {
      valid: integrity.valid,
      totalBlocks: integrity.totalBlocks,
      networkLabel: integrity.networkLabel,
    },
  });
});

publicRouter.get('/settings', (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  res.json(map);
});

// ---------------- NATIONAL → STATE → DISTRICT ROLLUP ----------------

publicRouter.get('/geo/summary', (_req, res) => {
  const states = db.prepare('SELECT * FROM state_regions WHERE active = 1 ORDER BY name ASC').all() as Array<Record<string, unknown>>;
  const districts = db.prepare('SELECT * FROM district_stats ORDER BY state_name ASC, water_bodies_restored DESC').all() as Array<Record<string, unknown>>;
  const projects = db.prepare(
    'SELECT id, slug, title, category, state, district, city, chapter, status, area_acres, trees_planted, capacity_liters, image_url FROM projects ORDER BY featured DESC, id DESC'
  ).all() as Array<Record<string, unknown>>;

  const stateTotals = states.map((st) => {
    const sName = String(st.name);
    const sDistricts = districts.filter((d) => d.state_name === sName);
    const sProjects = projects.filter((p) => p.state === sName);
    return {
      ...st,
      water_bodies_restored: sDistricts.reduce((a, d) => a + Number(d.water_bodies_restored || 0), 0),
      urban_forests_created: sDistricts.reduce((a, d) => a + Number(d.urban_forests_created || 0), 0),
      ongoing_projects: sDistricts.reduce((a, d) => a + Number(d.ongoing_projects || 0), 0),
      trees_planted: sDistricts.reduce((a, d) => a + Number(d.trees_planted || 0), 0),
      district_count: sDistricts.length,
      districts: sDistricts,
      projects: sProjects,
    };
  });

  const nation = {
    water_bodies_restored: stateTotals.reduce((a, s) => a + s.water_bodies_restored, 0),
    urban_forests_created: stateTotals.reduce((a, s) => a + s.urban_forests_created, 0),
    ongoing_projects: stateTotals.reduce((a, s) => a + s.ongoing_projects, 0),
    trees_planted: stateTotals.reduce((a, s) => a + s.trees_planted, 0),
    states_covered: stateTotals.length,
    districts_covered: districts.length,
  };

  res.json({ nation, states: stateTotals, districts });
});

publicRouter.get('/stats/overview', (_req, res) => {
  const agg = db.prepare(
    `SELECT
      COALESCE(SUM(water_bodies_restored), 0) as water_bodies,
      COALESCE(SUM(urban_forests_created), 0) as urban_forests,
      COALESCE(SUM(ongoing_projects), 0) as ongoing_count,
      COALESCE(SUM(trees_planted), 0) as trees_planted,
      COUNT(*) as districts_count
     FROM district_stats`
  ).get() as Record<string, number>;

  const statesCount = (db.prepare('SELECT COUNT(*) as c FROM state_regions WHERE active = 1').get() as { c: number }).c;
  const projectTotals = db.prepare(
    `SELECT
      COUNT(*) as active_records,
      SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_projects,
      SUM(CASE WHEN status = 'Ongoing' THEN 1 ELSE 0 END) as ongoing_projects,
      COALESCE(SUM(area_acres), 0) as total_area_acres,
      COALESCE(SUM(silt_removed_tons), 0) as total_silt_tons,
      COALESCE(SUM(capacity_liters), 0) as total_capacity_liters,
      COALESCE(SUM(trees_planted), 0) as total_trees_planted
     FROM projects`
  ).get() as Record<string, number>;

  const blogCount = (db.prepare("SELECT COUNT(*) as c FROM blog_posts WHERE status = 'Published'").get() as { c: number }).c;
  const videoCount = (db.prepare('SELECT COUNT(*) as c FROM youtube_stories').get() as { c: number }).c;
  const eventCount = (db.prepare("SELECT COUNT(*) as c FROM events WHERE status = 'Upcoming'").get() as { c: number }).c;
  const slideCount = (db.prepare('SELECT COUNT(*) as c FROM before_after_slides WHERE active = 1').get() as { c: number }).c;

  res.json({
    waterBodiesRestored: agg.water_bodies || 0,
    urbanForestsCreated: agg.urban_forests || 0,
    ongoingProjectsTotal: agg.ongoing_count || 0,
    treesPlantedNational: agg.trees_planted || 0,
    statesCovered: statesCount,
    districtsCovered: agg.districts_count || 0,
    projects: projectTotals,
    publishedStories: blogCount,
    youtubeStories: videoCount,
    upcomingEvents: eventCount,
    beforeAfterSlides: slideCount,
    ledger: verifyLedgerIntegrity(),
  });
});

// ---------------- RECENT PROJECTS WITH MULTIPLE LINKED BLOGS ----------------

publicRouter.get('/projects/recent-with-blogs', (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 12);
  const projects = db.prepare(
    'SELECT * FROM projects ORDER BY featured DESC, year_started DESC, id DESC LIMIT ?'
  ).all(limit) as Array<Record<string, unknown>>;

  const postsStmt = db.prepare(
    `SELECT id, slug, title, category, region_tag, cover_image, read_time_min, published_at, excerpt
     FROM blog_posts
     WHERE status = 'Published' AND project_id = ?
     ORDER BY published_at DESC`
  );

  const enriched = projects.map((p) => {
    const stories = postsStmt.all(Number(p.id));
    return { ...p, stories };
  });

  res.json(enriched);
});

// ---------------- BEFORE / AFTER SLIDES ----------------

publicRouter.get('/before-after', (_req, res) => {
  const rows = db.prepare(
    `SELECT s.*, p.title as project_title, p.slug as project_slug
     FROM before_after_slides s
     LEFT JOIN projects p ON s.project_id = p.id
     WHERE s.active = 1
     ORDER BY s.sort_order ASC, s.id DESC`
  ).all();
  res.json(rows);
});

// ---------------- YOUTUBE RESTORATION STORIES ----------------

publicRouter.get('/videos', (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 50);
  const rows = db.prepare(
    `SELECT y.*, p.title as project_title, p.slug as project_slug
     FROM youtube_stories y
     LEFT JOIN projects p ON y.project_id = p.id
     ORDER BY y.featured DESC, y.sort_order ASC, y.id DESC
     LIMIT ?`
  ).all(limit);
  res.json(rows);
});

// ---------------- PROJECTS ----------------

publicRouter.get('/impact/map', (_req, res) => {
  res.json(db.prepare('SELECT * FROM projects ORDER BY featured DESC, area_acres DESC').all());
});

publicRouter.get('/projects', (req, res) => {
  const { category, status, state, district, search, featured } = req.query as Record<string, string | undefined>;
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (category && category !== 'All') { clauses.push('category = ?'); params.push(category); }
  if (status && status !== 'All') { clauses.push('status = ?'); params.push(status); }
  if (state && state !== 'All') { clauses.push('state = ?'); params.push(state); }
  if (district && district !== 'All') { clauses.push('district = ?'); params.push(district); }
  if (featured === 'true' || featured === '1') { clauses.push('featured = 1'); }
  if (search && search.trim()) {
    clauses.push('(title LIKE ? OR city LIKE ? OR district LIKE ? OR state LIKE ? OR chapter LIKE ? OR partner LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q, q, q, q);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  res.json(db.prepare(`SELECT * FROM projects ${where} ORDER BY featured DESC, year_started DESC, id DESC`).all(...params));
});

publicRouter.get('/projects/:slug', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE slug = ?').get(req.params.slug) as Record<string, unknown> | undefined;
  if (!project) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  const ledgerProof = project.ledger_hash
    ? db.prepare('SELECT * FROM impact_ledger WHERE hash = ?').get(String(project.ledger_hash))
    : null;
  const relatedEvents = db.prepare('SELECT * FROM events WHERE project_id = ? ORDER BY date_iso ASC').all(Number(project.id));
  const relatedStories = db.prepare(
    `SELECT id, slug, title, category, region_tag, cover_image, read_time_min, published_at, excerpt
     FROM blog_posts WHERE status = 'Published' AND (project_id = ? OR region_tag = ?)
     ORDER BY published_at DESC`
  ).all(Number(project.id), String(project.chapter));
  const relatedVideos = db.prepare('SELECT * FROM youtube_stories WHERE project_id = ?').all(Number(project.id));
  const slides = db.prepare('SELECT * FROM before_after_slides WHERE project_id = ? AND active = 1').all(Number(project.id));

  res.json({ ...project, ledgerProof, relatedEvents, relatedStories, relatedVideos, slides });
});

publicRouter.get('/programs', (_req, res) => {
  res.json(db.prepare('SELECT * FROM programs WHERE active = 1 ORDER BY id ASC').all());
});

// ---------------- EVENTS / RSVP ----------------

publicRouter.get('/events', (req, res) => {
  const { city, state, status } = req.query as Record<string, string | undefined>;
  const clauses: string[] = [];
  const params: string[] = [];
  if (city && city !== 'All') { clauses.push('e.city = ?'); params.push(city); }
  if (state && state !== 'All') { clauses.push('e.state = ?'); params.push(state); }
  if (status && status !== 'All') { clauses.push('e.status = ?'); params.push(status); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  res.json(
    db.prepare(
      `SELECT e.*, p.name as program_name, pr.title as project_title, pr.slug as project_slug
       FROM events e
       LEFT JOIN programs p ON e.program_id = p.id
       LEFT JOIN projects pr ON e.project_id = pr.id
       ${where} ORDER BY e.date_iso ASC`
    ).all(...params)
  );
});

const volunteerSchema = z.object({
  full_name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(30).optional().nullable(),
  city: z.string().min(2).max(80),
  role_type: z.enum(['Student', 'Citizen', 'Corporate', 'Senior Citizen', 'Intern']).default('Citizen'),
  wallet_address: z.string().max(80).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

publicRouter.post('/events/:id/register', (req, res) => {
  const eventId = Number(req.params.id);
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as
    | { id: number; title: string; capacity: number; registered_count: number; status: string }
    | undefined;
  if (!event) { res.status(404).json({ error: 'Event not found' }); return; }
  if (event.status !== 'Upcoming' && event.status !== 'Live') { res.status(400).json({ error: 'RSVP is closed for this drive' }); return; }
  if (event.registered_count >= event.capacity) { res.status(400).json({ error: 'Drive is at full capacity' }); return; }

  const parsed = volunteerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid RSVP details', details: parsed.error.flatten() }); return; }
  const d = parsed.data;
  const info = db.prepare(
    `INSERT INTO volunteer_registrations (event_id, full_name, email, phone, city, role_type, wallet_address, notes, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)`
  ).run(eventId, d.full_name, d.email, d.phone ?? null, d.city, d.role_type, d.wallet_address ?? null, d.notes ?? null, new Date().toISOString());

  db.prepare('UPDATE events SET registered_count = registered_count + 1 WHERE id = ?').run(eventId);
  res.status(201).json({
    id: Number(info.lastInsertRowid),
    receipt: 'EFI-RSVP-' + String(info.lastInsertRowid).padStart(5, '0'),
    eventTitle: event.title,
    status: 'Confirmed',
    message: 'Your RSVP is confirmed! We look forward to seeing you on site.',
  });
});

// ---------------- BLOG PUBLIC ----------------

publicRouter.get('/blog/categories', (_req, res) => {
  const categories = db.prepare("SELECT category, COUNT(*) as count FROM blog_posts WHERE status='Published' GROUP BY category ORDER BY count DESC").all();
  const regions = db.prepare("SELECT region_tag, COUNT(*) as count FROM blog_posts WHERE status='Published' GROUP BY region_tag ORDER BY count DESC").all();
  res.json({ categories, regions });
});

publicRouter.get('/blog/posts', (req, res) => {
  const { category, region, project_id, search, featured, limit } = req.query as Record<string, string | undefined>;
  const clauses: string[] = ["b.status = 'Published'"];
  const params: Array<string | number> = [];

  if (category && category !== 'All') { clauses.push('b.category = ?'); params.push(category); }
  if (region && region !== 'All') { clauses.push('b.region_tag = ?'); params.push(region); }
  if (project_id) { clauses.push('b.project_id = ?'); params.push(Number(project_id)); }
  if (featured === 'true' || featured === '1') { clauses.push('b.featured = 1'); }
  if (search && search.trim()) {
    clauses.push('(b.title LIKE ? OR b.subtitle LIKE ? OR b.excerpt LIKE ? OR b.region_tag LIKE ? OR b.author_name LIKE ? OR b.tags_json LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q, q, q, q);
  }

  const maxLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const rows = db.prepare(
    `SELECT b.id, b.slug, b.title, b.subtitle, b.category, b.region_tag, b.project_id, b.tags_json,
            b.author_name, b.author_role, b.cover_image, b.read_time_min, b.excerpt, b.status,
            b.featured, b.views, b.claps, b.proof_hash, b.published_at,
            p.title as project_title, p.slug as project_slug
     FROM blog_posts b
     LEFT JOIN projects p ON b.project_id = p.id
     WHERE ${clauses.join(' AND ')}
     ORDER BY b.featured DESC, b.published_at DESC, b.id DESC LIMIT ?`
  ).all(...params, maxLimit) as Array<Record<string, unknown>>;

  res.json(rows.map((r) => ({ ...r, tags: safeParseJson(String(r.tags_json || '[]'), []) })));
});

publicRouter.get('/blog/posts/:slug', (req, res) => {
  const post = db.prepare(
    `SELECT b.*, p.title as project_title, p.slug as project_slug
     FROM blog_posts b LEFT JOIN projects p ON b.project_id = p.id
     WHERE b.slug = ? AND b.status = 'Published'`
  ).get(req.params.slug) as Record<string, unknown> | undefined;
  if (!post) { res.status(404).json({ error: 'Story not found' }); return; }

  db.prepare('UPDATE blog_posts SET views = views + 1 WHERE id = ?').run(Number(post.id));
  const comments = db.prepare("SELECT id, author_name, wallet_address, body, created_at FROM blog_comments WHERE post_id = ? AND status = 'Approved' ORDER BY created_at DESC").all(Number(post.id));
  const ledgerProof = post.proof_hash
    ? db.prepare('SELECT block_index, timestamp, hash, prev_hash, network_label FROM impact_ledger WHERE hash = ?').get(String(post.proof_hash))
    : null;
  const related = db.prepare(
    `SELECT id, slug, title, category, region_tag, cover_image, read_time_min, published_at, excerpt
     FROM blog_posts WHERE status = 'Published' AND id != ?
     ORDER BY CASE WHEN project_id IS NOT NULL AND project_id = ? THEN 0 WHEN category = ? THEN 1 ELSE 2 END, published_at DESC LIMIT 3`
  ).all(Number(post.id), Number(post.project_id || -1), String(post.category));

  res.json({
    ...post,
    views: Number(post.views) + 1,
    tags: safeParseJson(String(post.tags_json || '[]'), []),
    comments,
    ledgerProof,
    related,
  });
});

publicRouter.post('/blog/posts/:slug/clap', (req, res) => {
  const post = db.prepare("SELECT id, claps FROM blog_posts WHERE slug = ? AND status = 'Published'").get(req.params.slug) as { id: number; claps: number } | undefined;
  if (!post) { res.status(404).json({ error: 'Story not found' }); return; }
  const inc = Math.min(Math.max(Number(req.body?.count) || 1, 1), 10);
  db.prepare('UPDATE blog_posts SET claps = claps + ? WHERE id = ?').run(inc, post.id);
  res.json({ claps: post.claps + inc });
});

publicRouter.post('/blog/posts/:slug/comments', (req, res) => {
  const post = db.prepare("SELECT id FROM blog_posts WHERE slug = ? AND status = 'Published'").get(req.params.slug) as { id: number } | undefined;
  if (!post) { res.status(404).json({ error: 'Story not found' }); return; }
  const parsed = z.object({
    author_name: z.string().min(2).max(80),
    author_email: z.string().email().optional().or(z.literal('')),
    wallet_address: z.string().max(80).optional().nullable(),
    body: z.string().min(4).max(1200),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please provide your name and a valid comment.' }); return; }
  const now = new Date().toISOString();
  const info = db.prepare(
    `INSERT INTO blog_comments (post_id, author_name, author_email, wallet_address, body, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'Approved', ?)`
  ).run(post.id, parsed.data.author_name.trim(), parsed.data.author_email || null, parsed.data.wallet_address || null, parsed.data.body.trim(), now);
  res.status(201).json({ id: Number(info.lastInsertRowid), author_name: parsed.data.author_name.trim(), body: parsed.data.body.trim(), created_at: now });
});

// ---------------- DONATIONS ----------------

publicRouter.get('/donations/recent', (_req, res) => {
  res.json(db.prepare(
    `SELECT d.id, d.donor_name, d.amount_inr, d.payment_method, d.status, d.ledger_hash, d.tax_80g_ref, d.message, d.created_at, p.title as project_title
     FROM donations d LEFT JOIN projects p ON d.project_id = p.id
     WHERE d.status = 'Verified' ORDER BY d.id DESC LIMIT 12`
  ).all());
});

publicRouter.post('/donations', (req, res) => {
  const parsed = z.object({
    donor_name: z.string().min(2).max(120),
    email: z.string().email(),
    amount_inr: z.number().min(100).max(50000000),
    payment_method: z.enum(['UPI', 'Card', 'Crypto (USDC)', 'CSR Grant']),
    project_id: z.number().int().positive().optional().nullable(),
    wallet_address: z.string().max(80).optional().nullable(),
    message: z.string().max(400).optional().nullable(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid donation payload' }); return; }
  const d = parsed.data;
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const txRef = `${d.payment_method.split(' ')[0].toUpperCase()}-EFI-${suffix}`;
  const tax80g = `EFI-80G-2026-${suffix}`;
  const block = appendLedgerBlock({
    eventType: 'DONATION_VERIFIED',
    entityRef: txRef,
    title: `Support Recorded: ₹${d.amount_inr.toLocaleString('en-IN')}`,
    payload: { donor_name: d.donor_name, amount_inr: d.amount_inr, method: d.payment_method, tax_80g_ref: tax80g },
  });
  const info = db.prepare(
    `INSERT INTO donations (donor_name, email, amount_inr, payment_method, project_id, wallet_address, tx_ref, status, ledger_hash, tax_80g_ref, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Verified', ?, ?, ?, ?)`
  ).run(d.donor_name, d.email, d.amount_inr, d.payment_method, d.project_id ?? null, d.wallet_address ?? null, txRef, block.hash, tax80g, d.message ?? null, new Date().toISOString());
  res.status(201).json({
    id: Number(info.lastInsertRowid), tx_ref: txRef, tax_80g_ref: tax80g, ledger_hash: block.hash, block_index: block.block_index, status: 'Verified',
    demoNotice: 'Recorded in the EFI Demo Sandbox ledger. No real payment was charged.',
  });
});

// ---------------- LEDGER & BADGES ----------------

publicRouter.get('/ledger', (req, res) => {
  const { event_type, limit } = req.query as Record<string, string | undefined>;
  const maxLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const rows = event_type && event_type !== 'All'
    ? db.prepare('SELECT * FROM impact_ledger WHERE event_type = ? ORDER BY block_index DESC LIMIT ?').all(event_type, maxLimit)
    : db.prepare('SELECT * FROM impact_ledger ORDER BY block_index DESC LIMIT ?').all(maxLimit);
  res.json((rows as Array<Record<string, unknown>>).map((r) => ({ ...r, payload: safeParseJson(String(r.payload_json || '{}'), {}) })));
});

publicRouter.get('/ledger/verify', (_req, res) => { res.json(verifyLedgerIntegrity()); });

publicRouter.get('/badges', (_req, res) => {
  res.json(db.prepare("SELECT b.*, p.title as project_title FROM soulbound_badges b LEFT JOIN projects p ON b.project_id = p.id WHERE b.status = 'Minted' ORDER BY b.id DESC LIMIT 30").all());
});

publicRouter.post('/badges/mint', (req, res) => {
  const parsed = z.object({
    holder_name: z.string().min(2).max(100),
    holder_email: z.string().email(),
    wallet_address: z.string().min(6).max(80),
    tier: z.enum(['Riparian Scout', 'Hydro Guardian', 'Wetland Architect', 'BlueGreen Patron']).default('Riparian Scout'),
    project_id: z.number().int().positive().optional().nullable(),
    hours_verified: z.number().int().min(2).max(500).default(4),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid badge request' }); return; }
  const d = parsed.data;
  const count = (db.prepare('SELECT COUNT(*) as c FROM soulbound_badges').get() as { c: number }).c;
  const tokenId = `EFI-SBT-${String(count + 1).padStart(4, '0')}`;
  const block = appendLedgerBlock({
    eventType: 'BADGE_MINTED', entityRef: tokenId, title: `Eco-Badge Minted: ${d.holder_name}`, payload: { tier: d.tier, wallet: d.wallet_address },
  });
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO soulbound_badges (token_id, holder_name, holder_email, wallet_address, badge_name, tier, project_id, hours_verified, issued_at, tx_hash, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Minted')`
  ).run(tokenId, d.holder_name, d.holder_email, d.wallet_address, `${d.tier} Credential`, d.tier, d.project_id ?? null, d.hours_verified, now, block.hash);
  res.status(201).json({ token_id: tokenId, badge_name: `${d.tier} Credential`, tier: d.tier, holder_name: d.holder_name, wallet_address: d.wallet_address, tx_hash: block.hash, block_index: block.block_index, issued_at: now, status: 'Minted' });
});

// ---------------- ECO-PLEDGES (MINDSET SHIFT WALL) & #TURNTHETIDE REPORTS ----------------

const defaultPledges = [
  { slug: 'steel-bottle', title: 'Carry My Own Bottle', short_action: 'Say goodbye to disposable plastic water bottles everywhere I go.', category: 'Waste', icon_emoji: '🧴', color_hex: '#0170b9', commit_count: 1842 },
  { slug: 'no-plastic-bags', title: 'Zero Single-Use Plastic', short_action: 'Bring a cloth bag for groceries, veggies, and everyday errands.', category: 'Waste', icon_emoji: '🛍️', color_hex: '#e09f1f', commit_count: 1529 },
  { slug: 'save-every-drop', title: 'Turn Off Running Taps', short_action: 'Close taps while brushing, wash fruits in a bowl & report leaks.', category: 'Water', icon_emoji: '💧', color_hex: '#0d4c6e', commit_count: 2104 },
  { slug: 'segregate-waste', title: 'Segregate Wet & Dry Waste', short_action: 'Sort kitchen compost from recyclables right inside my home.', category: 'Waste', icon_emoji: '♻️', color_hex: '#5d9c04', commit_count: 1287 },
  { slug: 'weekend-lake-drive', title: 'Join 1 Cleanup Drive', short_action: 'Give one Saturday morning to a lake, pond, or beach near me.', category: 'Water', icon_emoji: '🥾', color_hex: '#643a15', commit_count: 964 },
  { slug: 'care-one-sapling', title: 'Plant & Care for 1 Tree', short_action: 'Don’t just plant a sapling — water and protect it for a full year.', category: 'Wildlife', icon_emoji: '🌱', color_hex: '#3a7839', commit_count: 1418 },
];

function ensurePledgesSeeded(): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM eco_pledges').get() as { c: number }).c;
  if (count === 0) {
    const stmt = db.prepare('INSERT OR IGNORE INTO eco_pledges (slug, title, short_action, category, icon_emoji, color_hex, commit_count) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const p of defaultPledges) stmt.run(p.slug, p.title, p.short_action, p.category, p.icon_emoji, p.color_hex, p.commit_count);
  }
}

publicRouter.get('/pledges', (_req, res) => {
  ensurePledgesSeeded();
  const rows = db.prepare('SELECT * FROM eco_pledges ORDER BY id ASC').all() as Array<{ commit_count: number }>;
  const total = rows.reduce((a, r) => a + r.commit_count, 0);
  res.json({ total, pledges: rows });
});

publicRouter.post('/pledges/:slug/commit', (req, res) => {
  ensurePledgesSeeded();
  const row = db.prepare('SELECT * FROM eco_pledges WHERE slug = ?').get(req.params.slug) as { id: number; commit_count: number } | undefined;
  if (!row) { res.status(404).json({ error: 'Pledge not found' }); return; }
  db.prepare('UPDATE eco_pledges SET commit_count = commit_count + 1 WHERE id = ?').run(row.id);
  const updated = db.prepare('SELECT * FROM eco_pledges WHERE id = ?').get(row.id);
  const total = (db.prepare('SELECT SUM(commit_count) as t FROM eco_pledges').get() as { t: number }).t;
  res.json({ pledge: updated, total });
});

publicRouter.post('/reports', (req, res) => {
  const parsed = z.object({
    waterbody_name: z.string().min(2).max(160),
    state: z.string().min(2).max(80),
    district: z.string().min(2).max(80),
    reporter_name: z.string().min(2).max(120),
    reporter_email: z.string().email(),
    condition_notes: z.string().min(8).max(1500),
    photo_url: z.string().max(400).optional().nullable(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please complete all fields about the water body.' }); return; }
  const d = parsed.data;
  const info = db.prepare(
    `INSERT INTO waterbody_reports (waterbody_name, state, district, reporter_name, reporter_email, condition_notes, photo_url, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'New', ?)`
  ).run(d.waterbody_name, d.state, d.district, d.reporter_name, d.reporter_email, d.condition_notes, d.photo_url ?? null, new Date().toISOString());
  res.status(201).json({ id: Number(info.lastInsertRowid), message: 'Thank you for sharing! Our #TurnTheTide team has logged this water body for review.' });
});

// ---------------- NEWSLETTER & CONTACT ----------------

publicRouter.post('/subscribe', (req, res) => {
  const parsed = z.object({ email: z.string().email(), source: z.enum(['web', 'blog']).default('web'), wallet_address: z.string().max(80).optional().nullable() }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please enter a valid email address.' }); return; }
  db.prepare(
    `INSERT INTO subscribers (email, source, wallet_address, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET wallet_address = COALESCE(excluded.wallet_address, wallet_address)`
  ).run(parsed.data.email.toLowerCase(), parsed.data.source, parsed.data.wallet_address ?? null, new Date().toISOString());
  res.status(201).json({ ok: true, message: 'Subscribed to EFI field dispatches.' });
});

publicRouter.post('/contact', (req, res) => {
  const parsed = z.object({
    name: z.string().min(2).max(120),
    email: z.string().email(),
    subject: z.string().min(3).max(160),
    city: z.string().max(80).optional().nullable(),
    inquiry_type: z.enum(['Volunteer', 'CSR Partnership', 'Internship', 'Media / EFA', 'General']).default('General'),
    message: z.string().min(10).max(2000),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please complete all required fields.' }); return; }
  const d = parsed.data;
  const info = db.prepare(
    `INSERT INTO contact_messages (name, email, subject, city, inquiry_type, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'Open', ?)`
  ).run(d.name, d.email, d.subject, d.city ?? null, d.inquiry_type, d.message, new Date().toISOString());
  res.status(201).json({ id: Number(info.lastInsertRowid), message: 'Thank you! Our pan-India coordination desk will reach out shortly.' });
});

function safeParseJson<T>(raw: string, fallback: T): T {
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}
