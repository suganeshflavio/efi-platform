import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma, hasDatabaseUrl } from '../prisma.js';
import { appendLedgerBlock, verifyLedgerIntegrity } from '../ledger.js';
import { ensurePledgesSeeded } from '../seed.js';
import { safeParseJson } from '../utils.js';

export const publicRouter = Router();

const wrap = (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };

publicRouter.get('/health', wrap(async (_req, res) => {
  if (!hasDatabaseUrl) {
    res.status(503).json({
      status: 'db_not_configured',
      service: 'efi-bluegreen-backend',
      message: 'Set DATABASE_URL (Prisma Postgres) in Vercel Environment Variables and run prisma db push.',
      timestamp: new Date().toISOString(),
    });
    return;
  }
  try {
    const integrity = await verifyLedgerIntegrity();
    res.json({
      status: 'ok',
      service: 'efi-bluegreen-backend',
      database: 'prisma-postgresql',
      timestamp: new Date().toISOString(),
      ledger: {
        valid: integrity.valid,
        totalBlocks: integrity.totalBlocks,
        networkLabel: integrity.networkLabel,
      },
    });
  } catch (err) {
    res.status(503).json({
      status: 'db_schema_missing_or_unreachable',
      service: 'efi-bluegreen-backend',
      database: 'prisma-postgresql',
      error: err instanceof Error ? err.message : 'Database query failed',
      fix: 'Run `npx prisma db push` using your Vercel DATABASE_URL, then redeploy or call POST /api/admin/seed.',
    });
  }
}));

publicRouter.get('/settings', wrap(async (_req, res) => {
  const rows = await prisma.siteSetting.findMany();
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  res.json(map);
}));

// ---------------- NATIONAL → STATE → DISTRICT ROLLUP ----------------

publicRouter.get('/geo/summary', wrap(async (_req, res) => {
  const [states, districts, projects] = await Promise.all([
    prisma.stateRegion.findMany({ where: { active: 1 }, orderBy: { name: 'asc' } }),
    prisma.districtStat.findMany({ orderBy: [{ state_name: 'asc' }, { water_bodies_restored: 'desc' }] }),
    prisma.project.findMany({
      orderBy: [{ featured: 'desc' }, { id: 'desc' }],
      select: {
        id: true, slug: true, title: true, category: true, state: true, district: true, city: true,
        chapter: true, status: true, area_acres: true, trees_planted: true, capacity_liters: true, image_url: true,
      },
    }),
  ]);

  const stateTotals = states.map((st) => {
    const sDistricts = districts.filter((d) => d.state_name === st.name);
    const sProjects = projects.filter((p) => p.state === st.name);
    return {
      ...st,
      water_bodies_restored: sDistricts.reduce((a, d) => a + d.water_bodies_restored, 0),
      urban_forests_created: sDistricts.reduce((a, d) => a + d.urban_forests_created, 0),
      ongoing_projects: sDistricts.reduce((a, d) => a + d.ongoing_projects, 0),
      trees_planted: sDistricts.reduce((a, d) => a + d.trees_planted, 0),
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
}));

publicRouter.get('/stats/overview', wrap(async (_req, res) => {
  const [agg, statesCount, allProjects, blogCount, videoCount, eventCount, slideCount, ledger] = await Promise.all([
    prisma.districtStat.aggregate({
      _sum: { water_bodies_restored: true, urban_forests_created: true, ongoing_projects: true, trees_planted: true },
      _count: { _all: true },
    }),
    prisma.stateRegion.count({ where: { active: 1 } }),
    prisma.project.findMany(),
    prisma.blogPost.count({ where: { status: 'Published' } }),
    prisma.youtubeStory.count(),
    prisma.event.count({ where: { status: 'Upcoming' } }),
    prisma.beforeAfterSlide.count({ where: { active: 1 } }),
    verifyLedgerIntegrity(),
  ]);

  const projectTotals = {
    active_records: allProjects.length,
    completed_projects: allProjects.filter((p) => p.status === 'Completed').length,
    ongoing_projects: allProjects.filter((p) => p.status === 'Ongoing').length,
    total_area_acres: allProjects.reduce((a, p) => a + p.area_acres, 0),
    total_silt_tons: allProjects.reduce((a, p) => a + p.silt_removed_tons, 0),
    total_capacity_liters: allProjects.reduce((a, p) => a + p.capacity_liters, 0),
    total_trees_planted: allProjects.reduce((a, p) => a + p.trees_planted, 0),
  };

  res.json({
    waterBodiesRestored: agg._sum.water_bodies_restored ?? 0,
    urbanForestsCreated: agg._sum.urban_forests_created ?? 0,
    ongoingProjectsTotal: agg._sum.ongoing_projects ?? 0,
    treesPlantedNational: agg._sum.trees_planted ?? 0,
    statesCovered: statesCount,
    districtsCovered: agg._count._all,
    projects: projectTotals,
    publishedStories: blogCount,
    youtubeStories: videoCount,
    upcomingEvents: eventCount,
    beforeAfterSlides: slideCount,
    ledger,
  });
}));

// ---------------- RECENT PROJECTS WITH MULTIPLE LINKED BLOGS ----------------

publicRouter.get('/projects/recent-with-blogs', wrap(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 12);
  const projects = await prisma.project.findMany({
    orderBy: [{ featured: 'desc' }, { year_started: 'desc' }, { id: 'desc' }],
    take: limit,
    include: {
      blogPosts: {
        where: { status: 'Published' },
        orderBy: { published_at: 'desc' },
        select: {
          id: true, slug: true, title: true, category: true, region_tag: true,
          cover_image: true, read_time_min: true, published_at: true, excerpt: true,
        },
      },
    },
  });

  res.json(projects.map(({ blogPosts, ...p }) => ({ ...p, stories: blogPosts })));
}));

// ---------------- BEFORE / AFTER SLIDES ----------------

publicRouter.get('/before-after', wrap(async (_req, res) => {
  const rows = await prisma.beforeAfterSlide.findMany({
    where: { active: 1 },
    orderBy: [{ sort_order: 'asc' }, { id: 'desc' }],
    include: { project: { select: { title: true, slug: true } } },
  });
  res.json(rows.map(({ project, ...r }) => ({ ...r, project_title: project?.title ?? null, project_slug: project?.slug ?? null })));
}));

// ---------------- YOUTUBE RESTORATION STORIES ----------------

publicRouter.get('/videos', wrap(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 50);
  const rows = await prisma.youtubeStory.findMany({
    orderBy: [{ featured: 'desc' }, { sort_order: 'asc' }, { id: 'desc' }],
    take: limit,
    include: { project: { select: { title: true, slug: true } } },
  });
  res.json(rows.map(({ project, ...r }) => ({ ...r, project_title: project?.title ?? null, project_slug: project?.slug ?? null })));
}));

// ---------------- PROJECTS ----------------

publicRouter.get('/impact/map', wrap(async (_req, res) => {
  res.json(await prisma.project.findMany({ orderBy: [{ featured: 'desc' }, { area_acres: 'desc' }] }));
}));

publicRouter.get('/projects', wrap(async (req, res) => {
  const { category, status, state, district, search, featured } = req.query as Record<string, string | undefined>;
  const where: Record<string, unknown> = {};
  if (category && category !== 'All') where.category = category;
  if (status && status !== 'All') where.status = status;
  if (state && state !== 'All') where.state = state;
  if (district && district !== 'All') where.district = district;
  if (featured === 'true' || featured === '1') where.featured = 1;
  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { city: { contains: q, mode: 'insensitive' } },
      { district: { contains: q, mode: 'insensitive' } },
      { state: { contains: q, mode: 'insensitive' } },
      { chapter: { contains: q, mode: 'insensitive' } },
      { partner: { contains: q, mode: 'insensitive' } },
    ];
  }
  res.json(await prisma.project.findMany({ where, orderBy: [{ featured: 'desc' }, { year_started: 'desc' }, { id: 'desc' }] }));
}));

publicRouter.get('/projects/:slug', wrap(async (req, res) => {
  const project = await prisma.project.findUnique({ where: { slug: req.params.slug } });
  if (!project) { res.status(404).json({ error: 'Project not found' }); return; }

  const [ledgerProof, relatedEvents, relatedStories, relatedVideos, slides] = await Promise.all([
    project.ledger_hash ? prisma.impactLedger.findFirst({ where: { hash: project.ledger_hash } }) : null,
    prisma.event.findMany({ where: { project_id: project.id }, orderBy: { date_iso: 'asc' } }),
    prisma.blogPost.findMany({
      where: { status: 'Published', OR: [{ project_id: project.id }, { region_tag: project.chapter }] },
      orderBy: { published_at: 'desc' },
      select: { id: true, slug: true, title: true, category: true, region_tag: true, cover_image: true, read_time_min: true, published_at: true, excerpt: true },
    }),
    prisma.youtubeStory.findMany({ where: { project_id: project.id } }),
    prisma.beforeAfterSlide.findMany({ where: { project_id: project.id, active: 1 } }),
  ]);

  res.json({ ...project, ledgerProof, relatedEvents, relatedStories, relatedVideos, slides });
}));

publicRouter.get('/programs', wrap(async (_req, res) => {
  res.json(await prisma.program.findMany({ where: { active: 1 }, orderBy: { id: 'asc' } }));
}));

// ---------------- EVENTS / RSVP ----------------

publicRouter.get('/events', wrap(async (req, res) => {
  const { city, state, status } = req.query as Record<string, string | undefined>;
  const where: Record<string, unknown> = {};
  if (city && city !== 'All') where.city = city;
  if (state && state !== 'All') where.state = state;
  if (status && status !== 'All') where.status = status;

  const rows = await prisma.event.findMany({
    where,
    orderBy: { date_iso: 'asc' },
    include: { program: { select: { name: true } }, project: { select: { title: true, slug: true } } },
  });
  res.json(rows.map(({ program, project, ...e }) => ({
    ...e,
    program_name: program?.name ?? null,
    project_title: project?.title ?? null,
    project_slug: project?.slug ?? null,
  })));
}));

const volunteerSchema = z.object({
  full_name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(30).optional().nullable(),
  city: z.string().min(2).max(80),
  role_type: z.enum(['Student', 'Citizen', 'Corporate', 'Senior Citizen', 'Intern']).default('Citizen'),
  wallet_address: z.string().max(80).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

publicRouter.post('/events/:id/register', wrap(async (req, res) => {
  const eventId = Number(req.params.id);
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) { res.status(404).json({ error: 'Event not found' }); return; }
  if (event.status !== 'Upcoming' && event.status !== 'Live') { res.status(400).json({ error: 'RSVP is closed for this drive' }); return; }
  if (event.registered_count >= event.capacity) { res.status(400).json({ error: 'Drive is at full capacity' }); return; }

  const parsed = volunteerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid RSVP details', details: parsed.error.flatten() }); return; }
  const d = parsed.data;

  const reg = await prisma.volunteerRegistration.create({
    data: {
      event_id: eventId, full_name: d.full_name, email: d.email, phone: d.phone ?? null,
      city: d.city, role_type: d.role_type, wallet_address: d.wallet_address ?? null,
      notes: d.notes ?? null, status: 'Confirmed', created_at: new Date().toISOString(),
    },
  });
  await prisma.event.update({ where: { id: eventId }, data: { registered_count: { increment: 1 } } });

  res.status(201).json({
    id: reg.id,
    receipt: 'EFI-RSVP-' + String(reg.id).padStart(5, '0'),
    eventTitle: event.title,
    status: 'Confirmed',
    message: 'Your RSVP is confirmed! We look forward to seeing you on site.',
  });
}));

// ---------------- BLOG PUBLIC ----------------

publicRouter.get('/blog/categories', wrap(async (_req, res) => {
  const [catGroups, regGroups] = await Promise.all([
    prisma.blogPost.groupBy({ by: ['category'], where: { status: 'Published' }, _count: { _all: true }, orderBy: { _count: { category: 'desc' } } }),
    prisma.blogPost.groupBy({ by: ['region_tag'], where: { status: 'Published' }, _count: { _all: true }, orderBy: { _count: { region_tag: 'desc' } } }),
  ]);
  res.json({
    categories: catGroups.map((g) => ({ category: g.category, count: g._count._all })),
    regions: regGroups.map((g) => ({ region_tag: g.region_tag, count: g._count._all })),
  });
}));

publicRouter.get('/blog/posts', wrap(async (req, res) => {
  const { category, region, project_id, search, featured, limit } = req.query as Record<string, string | undefined>;
  const where: Record<string, unknown> = { status: 'Published' };
  if (category && category !== 'All') where.category = category;
  if (region && region !== 'All') where.region_tag = region;
  if (project_id) where.project_id = Number(project_id);
  if (featured === 'true' || featured === '1') where.featured = 1;
  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { subtitle: { contains: q, mode: 'insensitive' } },
      { excerpt: { contains: q, mode: 'insensitive' } },
      { region_tag: { contains: q, mode: 'insensitive' } },
      { author_name: { contains: q, mode: 'insensitive' } },
      { tags_json: { contains: q, mode: 'insensitive' } },
    ];
  }
  const maxLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const rows = await prisma.blogPost.findMany({
    where,
    take: maxLimit,
    orderBy: [{ featured: 'desc' }, { published_at: 'desc' }, { id: 'desc' }],
    include: { project: { select: { title: true, slug: true } } },
  });
  res.json(rows.map(({ project, ...r }) => ({
    ...r,
    project_title: project?.title ?? null,
    project_slug: project?.slug ?? null,
    tags: safeParseJson(r.tags_json, []),
  })));
}));

publicRouter.get('/blog/posts/:slug', wrap(async (req, res) => {
  const post = await prisma.blogPost.findFirst({
    where: { slug: req.params.slug, status: 'Published' },
    include: { project: { select: { title: true, slug: true } } },
  });
  if (!post) { res.status(404).json({ error: 'Story not found' }); return; }

  await prisma.blogPost.update({ where: { id: post.id }, data: { views: { increment: 1 } } });

  const [comments, ledgerProof, related] = await Promise.all([
    prisma.blogComment.findMany({
      where: { post_id: post.id, status: 'Approved' },
      orderBy: { created_at: 'desc' },
      select: { id: true, author_name: true, wallet_address: true, body: true, created_at: true },
    }),
    post.proof_hash ? prisma.impactLedger.findFirst({
      where: { hash: post.proof_hash },
      select: { block_index: true, timestamp: true, hash: true, prev_hash: true, network_label: true },
    }) : null,
    prisma.blogPost.findMany({
      where: { status: 'Published', id: { not: post.id } },
      orderBy: { published_at: 'desc' },
      take: 3,
      select: { id: true, slug: true, title: true, category: true, region_tag: true, cover_image: true, read_time_min: true, published_at: true, excerpt: true },
    }),
  ]);

  const { project, ...rest } = post;
  res.json({
    ...rest,
    project_title: project?.title ?? null,
    project_slug: project?.slug ?? null,
    views: post.views + 1,
    tags: safeParseJson(post.tags_json, []),
    comments,
    ledgerProof,
    related,
  });
}));

publicRouter.post('/blog/posts/:slug/clap', wrap(async (req, res) => {
  const post = await prisma.blogPost.findFirst({ where: { slug: req.params.slug, status: 'Published' }, select: { id: true, claps: true } });
  if (!post) { res.status(404).json({ error: 'Story not found' }); return; }
  const inc = Math.min(Math.max(Number(req.body?.count) || 1, 1), 10);
  const updated = await prisma.blogPost.update({ where: { id: post.id }, data: { claps: { increment: inc } } });
  res.json({ claps: updated.claps });
}));

publicRouter.post('/blog/posts/:slug/comments', wrap(async (req, res) => {
  const post = await prisma.blogPost.findFirst({ where: { slug: req.params.slug, status: 'Published' }, select: { id: true } });
  if (!post) { res.status(404).json({ error: 'Story not found' }); return; }
  const parsed = z.object({
    author_name: z.string().min(2).max(80),
    author_email: z.string().email().optional().or(z.literal('')),
    wallet_address: z.string().max(80).optional().nullable(),
    body: z.string().min(4).max(1200),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please provide your name and a valid comment.' }); return; }

  const created = await prisma.blogComment.create({
    data: {
      post_id: post.id,
      author_name: parsed.data.author_name.trim(),
      author_email: parsed.data.author_email || null,
      wallet_address: parsed.data.wallet_address || null,
      body: parsed.data.body.trim(),
      status: 'Approved',
      created_at: new Date().toISOString(),
    },
  });
  res.status(201).json({ id: created.id, author_name: created.author_name, body: created.body, created_at: created.created_at });
}));

// ---------------- DONATIONS ----------------

publicRouter.get('/donations/recent', wrap(async (_req, res) => {
  const rows = await prisma.donation.findMany({
    where: { status: 'Verified' },
    orderBy: { id: 'desc' },
    take: 12,
    include: { project: { select: { title: true } } },
  });
  res.json(rows.map(({ project, ...d }) => ({ ...d, project_title: project?.title ?? null })));
}));

publicRouter.post('/donations', wrap(async (req, res) => {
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
  const block = await appendLedgerBlock({
    eventType: 'DONATION_VERIFIED', entityRef: txRef,
    title: `Support Recorded: ₹${d.amount_inr.toLocaleString('en-IN')}`,
    payload: { donor_name: d.donor_name, amount_inr: d.amount_inr, method: d.payment_method, tax_80g_ref: tax80g },
  });
  const created = await prisma.donation.create({
    data: {
      donor_name: d.donor_name, email: d.email, amount_inr: d.amount_inr, payment_method: d.payment_method,
      project_id: d.project_id ?? null, wallet_address: d.wallet_address ?? null, tx_ref: txRef,
      status: 'Verified', ledger_hash: block.hash, tax_80g_ref: tax80g, message: d.message ?? null,
      created_at: new Date().toISOString(),
    },
  });
  res.status(201).json({
    id: created.id, tx_ref: txRef, tax_80g_ref: tax80g, ledger_hash: block.hash, block_index: block.block_index, status: 'Verified',
    demoNotice: 'Recorded in the EFI Demo Sandbox ledger. No real payment was charged.',
  });
}));

// ---------------- LEDGER & BADGES ----------------

publicRouter.get('/ledger', wrap(async (req, res) => {
  const { event_type, limit } = req.query as Record<string, string | undefined>;
  const maxLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const rows = await prisma.impactLedger.findMany({
    where: event_type && event_type !== 'All' ? { event_type } : undefined,
    orderBy: { block_index: 'desc' },
    take: maxLimit,
  });
  res.json(rows.map((r) => ({ ...r, payload: safeParseJson(r.payload_json, {}) })));
}));

publicRouter.get('/ledger/verify', wrap(async (_req, res) => { res.json(await verifyLedgerIntegrity()); }));

publicRouter.get('/badges', wrap(async (_req, res) => {
  const rows = await prisma.soulboundBadge.findMany({
    where: { status: 'Minted' },
    orderBy: { id: 'desc' },
    take: 30,
    include: { project: { select: { title: true } } },
  });
  res.json(rows.map(({ project, ...b }) => ({ ...b, project_title: project?.title ?? null })));
}));

publicRouter.post('/badges/mint', wrap(async (req, res) => {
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
  const count = await prisma.soulboundBadge.count();
  const tokenId = `EFI-SBT-${String(count + 1).padStart(4, '0')}`;
  const block = await appendLedgerBlock({
    eventType: 'BADGE_MINTED', entityRef: tokenId, title: `Eco-Badge Minted: ${d.holder_name}`, payload: { tier: d.tier, wallet: d.wallet_address },
  });
  const now = new Date().toISOString();
  await prisma.soulboundBadge.create({
    data: {
      token_id: tokenId, holder_name: d.holder_name, holder_email: d.holder_email, wallet_address: d.wallet_address,
      badge_name: `${d.tier} Credential`, tier: d.tier, project_id: d.project_id ?? null,
      hours_verified: d.hours_verified, issued_at: now, tx_hash: block.hash, status: 'Minted',
    },
  });
  res.status(201).json({
    token_id: tokenId, badge_name: `${d.tier} Credential`, tier: d.tier, holder_name: d.holder_name,
    wallet_address: d.wallet_address, tx_hash: block.hash, block_index: block.block_index, issued_at: now, status: 'Minted',
  });
}));

// ---------------- ECO-PLEDGES & #TURNTHETIDE REPORTS ----------------

publicRouter.get('/pledges', wrap(async (_req, res) => {
  await ensurePledgesSeeded();
  const rows = await prisma.ecoPledge.findMany({ orderBy: { id: 'asc' } });
  res.json({ total: rows.reduce((a, r) => a + r.commit_count, 0), pledges: rows });
}));

publicRouter.post('/pledges/:slug/commit', wrap(async (req, res) => {
  await ensurePledgesSeeded();
  const row = await prisma.ecoPledge.findUnique({ where: { slug: req.params.slug } });
  if (!row) { res.status(404).json({ error: 'Pledge not found' }); return; }
  const updated = await prisma.ecoPledge.update({ where: { id: row.id }, data: { commit_count: { increment: 1 } } });
  const agg = await prisma.ecoPledge.aggregate({ _sum: { commit_count: true } });
  res.json({ pledge: updated, total: agg._sum.commit_count ?? 0 });
}));

publicRouter.post('/reports', wrap(async (req, res) => {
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
  const created = await prisma.waterbodyReport.create({
    data: {
      waterbody_name: d.waterbody_name, state: d.state, district: d.district,
      reporter_name: d.reporter_name, reporter_email: d.reporter_email,
      condition_notes: d.condition_notes, photo_url: d.photo_url ?? null,
      status: 'New', created_at: new Date().toISOString(),
    },
  });
  res.status(201).json({ id: created.id, message: 'Thank you for sharing! Our #TurnTheTide team has logged this water body for review.' });
}));

// ---------------- NEWSLETTER & CONTACT ----------------

publicRouter.post('/subscribe', wrap(async (req, res) => {
  const parsed = z.object({ email: z.string().email(), source: z.enum(['web', 'blog']).default('web'), wallet_address: z.string().max(80).optional().nullable() }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please enter a valid email address.' }); return; }
  const email = parsed.data.email.toLowerCase();
  await prisma.subscriber.upsert({
    where: { email },
    create: { email, source: parsed.data.source, wallet_address: parsed.data.wallet_address ?? null, created_at: new Date().toISOString() },
    update: parsed.data.wallet_address ? { wallet_address: parsed.data.wallet_address } : {},
  });
  res.status(201).json({ ok: true, message: 'Subscribed to EFI field dispatches.' });
}));

publicRouter.post('/contact', wrap(async (req, res) => {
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
  const created = await prisma.contactMessage.create({
    data: { name: d.name, email: d.email, subject: d.subject, city: d.city ?? null, inquiry_type: d.inquiry_type, message: d.message, status: 'Open', created_at: new Date().toISOString() },
  });
  res.status(201).json({ id: created.id, message: 'Thank you! Our pan-India coordination desk will reach out shortly.' });
}));
