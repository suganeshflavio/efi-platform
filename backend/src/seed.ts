import 'dotenv/config';
import crypto from 'node:crypto';
import { prisma } from './prisma.js';
import { hashPassword } from './auth.js';
import { appendLedgerBlock } from './ledger.js';

export const defaultPledges = [
  { slug: 'steel-bottle', title: 'Carry My Own Bottle', short_action: 'Say goodbye to disposable plastic water bottles everywhere I go.', category: 'Waste', icon_emoji: '🧴', color_hex: '#0170b9', commit_count: 1842 },
  { slug: 'no-plastic-bags', title: 'Zero Single-Use Plastic', short_action: 'Bring a cloth bag for groceries, veggies, and everyday errands.', category: 'Waste', icon_emoji: '🛍️', color_hex: '#e09f1f', commit_count: 1529 },
  { slug: 'save-every-drop', title: 'Turn Off Running Taps', short_action: 'Close taps while brushing, wash fruits in a bowl & report leaks.', category: 'Water', icon_emoji: '💧', color_hex: '#0d4c6e', commit_count: 2104 },
  { slug: 'segregate-waste', title: 'Segregate Wet & Dry Waste', short_action: 'Sort kitchen compost from recyclables right inside my home.', category: 'Waste', icon_emoji: '♻️', color_hex: '#5d9c04', commit_count: 1287 },
  { slug: 'weekend-lake-drive', title: 'Join 1 Cleanup Drive', short_action: 'Give one Saturday morning to a lake, pond, or beach near me.', category: 'Water', icon_emoji: '🥾', color_hex: '#643a15', commit_count: 964 },
  { slug: 'care-one-sapling', title: 'Plant & Care for 1 Tree', short_action: 'Don’t just plant a sapling — water and protect it for a full year.', category: 'Wildlife', icon_emoji: '🌱', color_hex: '#3a7839', commit_count: 1418 },
];

export async function ensurePledgesSeeded(): Promise<void> {
  const count = await prisma.ecoPledge.count();
  if (count === 0) {
    await prisma.ecoPledge.createMany({ data: defaultPledges, skipDuplicates: true });
  }
}

export async function seedDatabase(force = false): Promise<{ seeded: boolean; message: string }> {
  const existingStates = await prisma.stateRegion.count();
  if (existingStates > 0 && !force) {
    await ensurePledgesSeeded();
    return { seeded: false, message: 'PostgreSQL database already populated; skipping seed.' };
  }

  if (force) {
    await prisma.beforeAfterSlide.deleteMany();
    await prisma.youtubeStory.deleteMany();
    await prisma.blogComment.deleteMany();
    await prisma.blogPost.deleteMany();
    await prisma.soulboundBadge.deleteMany();
    await prisma.impactLedger.deleteMany();
    await prisma.donation.deleteMany();
    await prisma.volunteerRegistration.deleteMany();
    await prisma.event.deleteMany();
    await prisma.program.deleteMany();
    await prisma.project.deleteMany();
    await prisma.districtStat.deleteMany();
    await prisma.stateRegion.deleteMany();
    await prisma.ecoPledge.deleteMany();
    await prisma.waterbodyReport.deleteMany();
    await prisma.subscriber.deleteMany();
    await prisma.contactMessage.deleteMany();
    await prisma.siteSetting.deleteMany();
    await prisma.user.deleteMany();
  }

  const now = new Date().toISOString();

  // 1. Staff Users
  await prisma.user.createMany({
    data: [
      {
        name: 'Arun Krishnamurthy',
        email: 'admin@indiaenvironment.org',
        password_hash: hashPassword('EfiAdmin@2026'),
        role: 'SUPER_ADMIN',
        chapter: 'Pan-India HQ (Chennai)',
        wallet_address: '0x71C9F4B8A2E610539D84C7A2F55128E09B4A11D2',
        bio: 'Founder, Environmentalist Foundation of India. Leading scientific conservation of Water, Waste & Wildlife across India since 2007.',
        created_at: '2025-01-10T06:00:00.000Z',
      },
      {
        name: 'Meera Sundaram',
        email: 'editor@efiblog.org',
        password_hash: hashPassword('EfiEditor@2026'),
        role: 'EDITOR',
        chapter: 'Editorial Desk (efiblog.org)',
        wallet_address: '0x3E21B7C49D12A88F01924C75EA310B42D88A77C9',
        bio: 'Managing Editor at Search for Water! (efiblog.org).',
        created_at: '2025-01-15T06:00:00.000Z',
      },
      {
        name: 'Karthik Raghavan',
        email: 'karthik@indiaenvironment.org',
        password_hash: hashPassword('EfiLead@2026'),
        role: 'CHAPTER_LEAD',
        chapter: 'South & West Chapters',
        wallet_address: '0x9A8F12D54E70C3B19823A4F5D6617B820C93E41F',
        bio: 'Hydrology engineer coordinating pan-India state & district water body metrics.',
        created_at: '2025-02-01T06:00:00.000Z',
      },
    ],
    skipDuplicates: true,
  });

  // 2. Genesis Ledger Block
  await appendLedgerBlock({
    eventType: 'GENESIS',
    entityRef: 'EFI-2007-PAN-INDIA',
    title: 'Environmentalist Foundation of India — Water, Waste & Wildlife Ledger',
    timestamp: '2025-01-01T00:00:00.000Z',
    payload: {
      organization: 'Environmentalist Foundation of India (E.F.I)',
      founded: 2007,
      pillars: ['Water', 'Waste', 'Wildlife'],
      footprint: 'Pan-India (16+ States & UTs)',
      database: 'Prisma PostgreSQL (Vercel)',
    },
  });

  // 3. States (All Zones)
  const states = [
    { name: 'Tamil Nadu', code: 'TN', zone: 'South', lat: 11.1271, lng: 78.6569, chapter_tag: '#BlueGreenTamilNadu', summary: 'Deep statewide network spanning lakes, village kulams, coastal Samudra belts, and urban Miyawaki forests.' },
    { name: 'Karnataka', code: 'KA', zone: 'South', lat: 15.3173, lng: 75.7139, chapter_tag: '#BlueGreenKarnataka', summary: 'Reviving historic Kere tanks and creating native Vana groves across Tumakuru, Bengaluru, and Mysuru.' },
    { name: 'Telangana', code: 'TG', zone: 'South', lat: 17.8495, lng: 79.1152, chapter_tag: '#BlueGreenTelangana', summary: 'Urban wetland recovery and stormwater percolation pond revivals across Hyderabad and Rangareddy.' },
    { name: 'Andhra Pradesh', code: 'AP', zone: 'South', lat: 15.9129, lng: 79.74, chapter_tag: '#BlueGreenAP', summary: 'Freshwater tank desilting and coastal dune care across Visakhapatnam and Vijayawada.' },
    { name: 'Kerala', code: 'KL', zone: 'South', lat: 10.8505, lng: 76.2711, chapter_tag: '#BlueGreenKerala', summary: 'Backwater, shoreline Samudra sweeps, and sacred grove conservation in Thiruvananthapuram and Kochi.' },
    { name: 'Maharashtra', code: 'MH', zone: 'West', lat: 19.7515, lng: 75.7139, chapter_tag: '#BlueGreenMaharashtra', summary: 'From #BlueGreenSolapur lake revivals to NagVan riverbank urban forests in Nagpur and coastal cleanups in Mumbai.' },
    { name: 'Gujarat', code: 'GJ', zone: 'West', lat: 22.2587, lng: 71.1924, chapter_tag: '#BlueGreenGujarat', summary: 'Semi-arid monsoon storage lakes and community ponds across Gandhinagar, Ahmedabad, and Mehsana.' },
    { name: 'Rajasthan', code: 'RJ', zone: 'West', lat: 26.9124, lng: 75.7873, chapter_tag: '#BlueGreenRajasthan', summary: 'Traditional stepwell, bawri, and seasonal catchment restoration in Jaipur and Udaipur.' },
    { name: 'Madhya Pradesh', code: 'MP', zone: 'Central', lat: 22.9734, lng: 78.6569, chapter_tag: '#BlueGreenMP', summary: 'Urban water-tank revivals and eco-park micro-forests in Indore and Bhopal.' },
    { name: 'Chhattisgarh', code: 'CG', zone: 'Central', lat: 21.2787, lng: 81.8661, chapter_tag: '#BlueGreenChhattisgarh', summary: 'Community pond revivals and rural watershed security across Ambikapur and Raipur.' },
    { name: 'Uttar Pradesh', code: 'UP', zone: 'North', lat: 26.8467, lng: 80.9462, chapter_tag: '#BlueGreenUttarPradesh', summary: 'Restoring heritage ponds in Gorakhpur, Agra, Varanasi, and NCR corridors.' },
    { name: 'Delhi NCR', code: 'DL', zone: 'North', lat: 28.7041, lng: 77.1025, chapter_tag: '#BlueGreenDelhi', summary: 'Urban marshland cleanups, youth Science Badge labs, and native green pockets across NCR.' },
    { name: 'Punjab', code: 'PB', zone: 'North', lat: 31.1471, lng: 75.3412, chapter_tag: '#BlueGreenPunjab', summary: 'Hyacinth clearing and village pond restoration across Mohali, Chandigarh fringes, and Amritsar.' },
    { name: 'West Bengal', code: 'WB', zone: 'East', lat: 22.9868, lng: 87.855, chapter_tag: '#BlueGreenBengal', summary: 'East wetland protection, pond de-weeding, and community awareness murals in Kolkata and Howrah.' },
    { name: 'Odisha', code: 'OD', zone: 'East', lat: 20.9517, lng: 85.0985, chapter_tag: '#BlueGreenOdisha', summary: 'Temple tank rejuvenation and coastal waste audits across Bhubaneswar and Puri.' },
    { name: 'Jammu & Kashmir', code: 'JK', zone: 'North', lat: 33.7782, lng: 76.5762, chapter_tag: '#BlueGreenKashmir', summary: 'High-altitude wetland awareness and shoreline plastic mitigation initiatives.' },
  ];
  await prisma.stateRegion.createMany({ data: states.map((s) => ({ ...s, active: 1 })), skipDuplicates: true });

  // 4. Districts
  const districts = [
    { state_name: 'Tamil Nadu', district_name: 'Chennai', water_bodies_restored: 46, urban_forests_created: 12, ongoing_projects: 4, trees_planted: 28500, notes: 'Madambakkam, Keezhkattalai, Vandalur, Samudra coastal belt' },
    { state_name: 'Tamil Nadu', district_name: 'Kanchipuram', water_bodies_restored: 34, urban_forests_created: 6, ongoing_projects: 3, trees_planted: 18400, notes: 'Sirukalathur Lake, Karasangal North Lake, Kunnam ForesTree' },
    { state_name: 'Tamil Nadu', district_name: 'Chengalpattu', water_bodies_restored: 31, urban_forests_created: 5, ongoing_projects: 2, trees_planted: 15200, notes: 'Pozhichalur North Pond & cascading peri-urban tanks' },
    { state_name: 'Tamil Nadu', district_name: 'Tiruvallur', water_bodies_restored: 28, urban_forests_created: 4, ongoing_projects: 2, trees_planted: 11800, notes: 'Pandeswaram Ponds Cluster & Kilnallathur Lake' },
    { state_name: 'Tamil Nadu', district_name: 'Coimbatore', water_bodies_restored: 22, urban_forests_created: 7, ongoing_projects: 2, trees_planted: 16400, notes: 'Selvachintamani Kulam & urban micro-forests' },
    { state_name: 'Tamil Nadu', district_name: 'Tirunelveli', water_bodies_restored: 19, urban_forests_created: 3, ongoing_projects: 2, trees_planted: 8900, notes: 'Moorthi Nainar Kulam & rural irrigation tanks' },
    { state_name: 'Tamil Nadu', district_name: 'Krishnagiri', water_bodies_restored: 14, urban_forests_created: 3, ongoing_projects: 1, trees_planted: 7200, notes: 'Datha & Basthi Lakes around Hosur' },
    { state_name: 'Karnataka', district_name: 'Tumakuru', water_bodies_restored: 18, urban_forests_created: 5, ongoing_projects: 2, trees_planted: 14600, notes: 'Hulikunte Kere, Hulikunte Vana & Hethanahalli Kere' },
    { state_name: 'Karnataka', district_name: 'Bengaluru Urban', water_bodies_restored: 15, urban_forests_created: 4, ongoing_projects: 2, trees_planted: 12300, notes: 'Agara Cyclakes trails & South Bengaluru Kere drives' },
    { state_name: 'Karnataka', district_name: 'Mysuru', water_bodies_restored: 8, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 5400, notes: 'Urban lake cleanups & student Science Badge cohorts' },
    { state_name: 'Telangana', district_name: 'Hyderabad', water_bodies_restored: 21, urban_forests_created: 4, ongoing_projects: 2, trees_planted: 11200, notes: 'Gachibowli Pond & urban wetland restorations' },
    { state_name: 'Telangana', district_name: 'Rangareddy', water_bodies_restored: 12, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 6100, notes: 'Peri-urban groundwater recharge ponds' },
    { state_name: 'Andhra Pradesh', district_name: 'Visakhapatnam', water_bodies_restored: 11, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 5800, notes: 'Coastal waste sweeps & freshwater tanks' },
    { state_name: 'Andhra Pradesh', district_name: 'NTR (Vijayawada)', water_bodies_restored: 9, urban_forests_created: 1, ongoing_projects: 1, trees_planted: 4200, notes: 'Feeder canal & pond restoration drives' },
    { state_name: 'Kerala', district_name: 'Thiruvananthapuram', water_bodies_restored: 10, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 5100, notes: 'Samudra shoreline care & temple ponds' },
    { state_name: 'Kerala', district_name: 'Ernakulam', water_bodies_restored: 8, urban_forests_created: 1, ongoing_projects: 1, trees_planted: 4300, notes: 'Kochi coastal habitat protection' },
    { state_name: 'Maharashtra', district_name: 'Solapur', water_bodies_restored: 16, urban_forests_created: 3, ongoing_projects: 2, trees_planted: 9800, notes: 'Dhongargaon Lake (#BlueGreenSolapur)' },
    { state_name: 'Maharashtra', district_name: 'Nagpur', water_bodies_restored: 9, urban_forests_created: 5, ongoing_projects: 2, trees_planted: 16500, notes: 'NagVan riverbank urban forest & pond clusters' },
    { state_name: 'Maharashtra', district_name: 'Pune', water_bodies_restored: 12, urban_forests_created: 3, ongoing_projects: 1, trees_planted: 8400, notes: 'Community cleanups & native hillock plantations' },
    { state_name: 'Maharashtra', district_name: 'Mumbai Suburban', water_bodies_restored: 6, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 4900, notes: 'Samudra beach & mangrove litter audits' },
    { state_name: 'Gujarat', district_name: 'Gandhinagar', water_bodies_restored: 14, urban_forests_created: 3, ongoing_projects: 1, trees_planted: 9600, notes: 'Zundal Mansarovar Lake (#BlueGreenGandhinagar)' },
    { state_name: 'Gujarat', district_name: 'Mehsana', water_bodies_restored: 11, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 7200, notes: 'Panchot Pond (#BlueGreenMahesana)' },
    { state_name: 'Gujarat', district_name: 'Ahmedabad', water_bodies_restored: 10, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 6500, notes: 'Makarba Lake & urban catchment tanks' },
    { state_name: 'Rajasthan', district_name: 'Udaipur', water_bodies_restored: 7, urban_forests_created: 1, ongoing_projects: 1, trees_planted: 3600, notes: 'Lake inlet clearing & youth ecology walks' },
    { state_name: 'Rajasthan', district_name: 'Jaipur', water_bodies_restored: 6, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 4800, notes: 'Heritage pond recharge & arid-zone planting' },
    { state_name: 'Madhya Pradesh', district_name: 'Indore', water_bodies_restored: 13, urban_forests_created: 4, ongoing_projects: 2, trees_planted: 11400, notes: 'Twin urban tanks & Miyawaki pockets' },
    { state_name: 'Madhya Pradesh', district_name: 'Bhopal', water_bodies_restored: 8, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 5900, notes: 'Wetland citizen surveys & weed clearing' },
    { state_name: 'Chhattisgarh', district_name: 'Surguja (Ambikapur)', water_bodies_restored: 12, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 6400, notes: 'Ambikapur cluster of revived civic water bodies' },
    { state_name: 'Uttar Pradesh', district_name: 'Gorakhpur', water_bodies_restored: 8, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 5200, notes: 'Chakia Pond (#BlueGreenUttarPradesh)' },
    { state_name: 'Uttar Pradesh', district_name: 'Agra', water_bodies_restored: 9, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 5800, notes: 'Artauni Pond & Yamuna catchment awareness' },
    { state_name: 'Uttar Pradesh', district_name: 'Varanasi', water_bodies_restored: 5, urban_forests_created: 1, ongoing_projects: 1, trees_planted: 3100, notes: 'Community pond desilting surveys' },
    { state_name: 'Delhi NCR', district_name: 'South Delhi', water_bodies_restored: 11, urban_forests_created: 3, ongoing_projects: 1, trees_planted: 8700, notes: 'Urban wetland recovery & Science Badge drives' },
    { state_name: 'Delhi NCR', district_name: 'Gurugram', water_bodies_restored: 7, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 5400, notes: 'Aravalli fringe pond & native planting' },
    { state_name: 'Punjab', district_name: 'SAS Nagar (Mohali)', water_bodies_restored: 10, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 6100, notes: 'Chunni Kalan Sagar & Chandigarh fringe lakes' },
    { state_name: 'Punjab', district_name: 'Amritsar', water_bodies_restored: 6, urban_forests_created: 1, ongoing_projects: 1, trees_planted: 3400, notes: 'Village pond hyacinth removal drives' },
    { state_name: 'West Bengal', district_name: 'Kolkata', water_bodies_restored: 9, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 4900, notes: 'Urban marsh conservation & mural campaigns' },
    { state_name: 'West Bengal', district_name: 'Howrah', water_bodies_restored: 5, urban_forests_created: 1, ongoing_projects: 1, trees_planted: 2800, notes: 'Neighborhood pond volunteer sweeps' },
    { state_name: 'Odisha', district_name: 'Khordha (Bhubaneswar)', water_bodies_restored: 7, urban_forests_created: 2, ongoing_projects: 1, trees_planted: 4100, notes: 'Heritage tank care & school rainwater labs' },
    { state_name: 'Jammu & Kashmir', district_name: 'Srinagar', water_bodies_restored: 4, urban_forests_created: 1, ongoing_projects: 1, trees_planted: 2200, notes: 'High-altitude wetland awareness & waste audits' },
  ];
  await prisma.districtStat.createMany({ data: districts.map((d) => ({ ...d, updated_at: now })), skipDuplicates: true });

  // 5. Programs
  const programs = [
    { slug: 'lake-restoration', name: 'Lake & Pond Restoration', tagline: 'Scientific de-silting, bund sculpting & native wetland islands.', category: 'Water', description: 'EFI restores urban and rural lakes, ponds, kulams, and kere tanks using contour mapping, inlet/outlet unclogging, silt-traps, and wildlife nesting islands.', schedule: 'Year-round restoration & weekend care', impact_metric: '400+ water bodies scientifically revived across India', icon: 'Waves', image_url: '/media/images/lake-restoration.jpg', active: 1 },
    { slug: 'forestree', name: 'ForesTree Urban Forests', tagline: 'Dense native micro-forests built and monitored past sapling survival.', category: 'Wildlife', description: 'Beyond tree planting, ForesTree creates Miyawaki-inspired and native block-plantation groves along lake bunds, riverbanks, and urban parks.', schedule: 'Monsoon planting & year-round mulching', impact_metric: '95+ urban & riparian micro-forests created', icon: 'Trees', image_url: '/media/images/volunteers-action.jpg', active: 1 },
    { slug: 'samudra', name: 'Samudra Coastal Care', tagline: 'Tackling shoreline waste & marine debris across coastal cities.', category: 'Waste', description: 'Weekend sunrise coastal cleanups, ghost-net recovery, resin-level plastic audits, and sand-dune habitat protection across India’s east and west coasts.', schedule: 'Every Saturday 06:00 AM across coastal chapters', impact_metric: '142+ tonnes of coastal waste responsibly diverted', icon: 'Compass', image_url: '/media/images/lake-restoration.jpg', active: 1 },
    { slug: 'science-badge', name: 'Science Badge Program', tagline: 'Youth citizen-science fellowship for schools & universities.', category: 'Wildlife', description: 'Students conduct dissolved-oxygen testing, bird counts, invasive weed mapping, and conservation documentation alongside field engineers.', schedule: 'Quarterly student cohorts nationwide', impact_metric: '120+ participating campuses across India', icon: 'Award', image_url: '/media/images/volunteers-action.jpg', active: 1 },
    { slug: 'cyclakes', name: 'Cyclakes & Lake Safari', tagline: 'Pedal-powered urban hydrology trails mapping forgotten lakes.', category: 'Water', description: 'Guided cycling loops and morning walks connecting citizens to neighborhood water heritage, stormwater drains, and wintering migratory birds.', schedule: '2nd & 4th Sundays at dawn', impact_metric: '360+ urban ecology trails completed', icon: 'Bike', image_url: '/media/images/hero-lake.jpg', active: 1 },
    { slug: 'schoolwaale', name: 'Schoolwaale', tagline: 'Rainwater harvesting, herbal gardens & zero-waste labs on campuses.', category: 'Waste', description: 'Transforming educational institutions into self-sustaining green campuses with percolation pits, composting bays, and student eco-councils.', schedule: 'Academic calendar implementations', impact_metric: '94+ partner schools empowered', icon: 'GraduationCap', image_url: '/media/images/volunteers-action.jpg', active: 1 },
    { slug: 'hydrostan-efa', name: 'Hydrostan & E.F.A Films', tagline: 'Open-access water documentaries & wildlife storytelling.', category: 'Water', description: 'Partnering with the Environmental Film Association (E.F.A) to document before-and-after restorations, oral water histories, and short films on YouTube.', schedule: 'Weekly releases on @EFI YouTube', impact_metric: '210+ restoration films & documentaries archived', icon: 'Film', image_url: '/media/images/hero-lake.jpg', active: 1 },
    { slug: 'biodiversity-wall-art', name: 'Biodiversity Wall Art', tagline: 'Vivid civic murals turning concrete walls into native field guides.', category: 'Wildlife', description: 'Volunteer artists paint local wetland birds, frogs, turtles, and keystone trees on municipal walls to spark everyday environmental stewardship.', schedule: 'Monthly chapter mural weekends', impact_metric: '1.4M+ sq. ft. of public biodiversity canvas', icon: 'Palette', image_url: '/media/images/volunteers-action.jpg', active: 1 },
  ];
  await prisma.program.createMany({ data: programs, skipDuplicates: true });
  const programRows = await prisma.program.findMany();
  const programId = (slug: string) => programRows.find((p) => p.slug === slug)?.id ?? null;

  // 6. Projects
  const projectData = [
    { slug: 'sirukalathur-lake', title: 'Sirukalathur Lake', category: 'Lake Restoration', state: 'Tamil Nadu', district: 'Kanchipuram', city: 'Kanchipuram', chapter: '#BlueGreenKanchipuram', status: 'Completed', partner: 'Royal Enfield & Kanchipuram District Admin', area_acres: 62.5, silt_removed_tons: 48200, capacity_liters: 420000000, trees_planted: 6400, biodiversity_index: 9.1, latitude: 12.9685, longitude: 80.0721, year_started: 2024, year_completed: 2025, image_url: '/media/images/hero-lake.jpg', summary: 'Scientific de-silting, invasive Prosopis clearing, dual nesting islands, and native riparian bund planting revived a vital 62-acre reservoir.', scientific_method: '1. Bathymetric contour mapping & trash barrier installation.\n2. Mechanical de-silting of 48,200 tonnes to double storage depth.\n3. Vegetated bund sculpting with native palmyra, pongamia & vetiver.\n4. Dual isolated bird-nesting islands for migratory waterfowl.', featured: 1 },
    { slug: 'hulikunte-kere-vana', title: 'Hulikunte Kere & Vana', category: 'Urban Wetland', state: 'Karnataka', district: 'Tumakuru', city: 'Tumakuru', chapter: '#CareForKere', status: 'Completed', partner: 'Tumakuru District Admin & Citizen Volunteers', area_acres: 38.0, silt_removed_tons: 29600, capacity_liters: 265000000, trees_planted: 8500, biodiversity_index: 9.0, latitude: 13.3379, longitude: 77.1173, year_started: 2024, year_completed: 2025, image_url: '/media/images/lake-restoration.jpg', summary: 'Combined freshwater Kere revival paired with Hulikunte Vana—a dense native urban micro-forest strengthening Tumakuru’s groundwater table.', scientific_method: '1. Bund reinforcement & invasive weed removal.\n2. Inlet channel unclogging & stone pitching.\n3. Dense native tree grove plantation (Hulikunte Vana) along buffer fringes.', featured: 1 },
    { slug: 'dhongargaon-lake-solapur', title: 'Dhongargaon Lake', category: 'Lake Restoration', state: 'Maharashtra', district: 'Solapur', city: 'Solapur', chapter: '#BlueGreenSolapur', status: 'Completed', partner: 'Solapur Administration & Community Volunteers', area_acres: 41.2, silt_removed_tons: 33400, capacity_liters: 290000000, trees_planted: 4100, biodiversity_index: 8.6, latitude: 17.6599, longitude: 75.9064, year_started: 2024, year_completed: 2025, image_url: '/media/images/hero-lake.jpg', summary: 'Deepened a shallow drought-prone lakebed in Maharashtra, reviving local agriculture recharge wells and aquatic bird habitats.', scientific_method: '1. De-weeding invasive aquatic overgrowth.\n2. Radial basin deepening & earthen bund sculpting.\n3. Native dryland afforestation belt on outer slopes.', featured: 1 },
    { slug: 'zundal-mansarovar-lake', title: 'Zundal Mansarovar Lake', category: 'Lake Restoration', state: 'Gujarat', district: 'Gandhinagar', city: 'Gandhinagar', chapter: '#BlueGreenGandhinagar', status: 'Completed', partner: 'Nexus Malls & Gandhinagar Municipal Corp.', area_acres: 24.0, silt_removed_tons: 31500, capacity_liters: 215000000, trees_planted: 3800, biodiversity_index: 8.7, latitude: 23.1404, longitude: 72.5797, year_started: 2024, year_completed: 2025, image_url: '/media/images/lake-restoration.jpg', summary: 'Turned an abandoned excavation pit into a structured urban waterfront with reed-bed bio-filters and native shade groves in Gujarat.', scientific_method: '1. Slope stabilization & stepped rainwater catchment trenches.\n2. Reed-bed bio-filters at stormwater entry points.\n3. Native arid-zone tree plantation around outer embankments.', featured: 1 },
    { slug: 'nagvan-urban-forest', title: 'NagVan Riverbank Urban Forest', category: 'ForesTree', state: 'Maharashtra', district: 'Nagpur', city: 'Nagpur', chapter: '#BlueGreenNagpur', status: 'Ongoing', partner: 'Nagpur Municipal Corp. & Corporate Partners', area_acres: 19.5, silt_removed_tons: 0, capacity_liters: 24000000, trees_planted: 14500, biodiversity_index: 8.8, latitude: 21.1458, longitude: 79.0882, year_started: 2024, year_completed: null, image_url: '/media/images/volunteers-action.jpg', summary: 'Native riverbank afforestation initiative preventing soil erosion, deterring sand mining, and building an urban wildlife corridor in Nagpur.', scientific_method: '1. Soil enrichment & natural leaf-mulch beds.\n2. Multi-layer native tree canopy & pollinator shrubs.\n3. Drip watering & quarterly survival tracking.', featured: 1 },
    { slug: 'chakia-pond', title: 'Chakia Pond', category: 'Pond Revival', state: 'Uttar Pradesh', district: 'Gorakhpur', city: 'Gorakhpur', chapter: '#BlueGreenUttarPradesh', status: 'Ongoing', partner: 'Kotak Mahindra Bank & GIDA', area_acres: 11.2, silt_removed_tons: 14800, capacity_liters: 92000000, trees_planted: 1920, biodiversity_index: 7.9, latitude: 26.7606, longitude: 83.3732, year_started: 2025, year_completed: null, image_url: '/media/images/lake-restoration.jpg', summary: 'Countering highway runoff and heavy siltation in eastern UP through sediment traps, vegetated buffers, and revitalized pond ecology.', scientific_method: '1. Interceptor drains with gravel-sand filtration.\n2. Radial de-silting & embankment compaction.\n3. Community murals & school stewardship drives.', featured: 1 },
    { slug: 'gachibowli-pond-hyderabad', title: 'Gachibowli Pond', category: 'Pond Revival', state: 'Telangana', district: 'Hyderabad', city: 'Hyderabad', chapter: '#BlueGreenTelangana', status: 'Completed', partner: 'GHMC & Hyderabad Volunteers', area_acres: 9.8, silt_removed_tons: 12400, capacity_liters: 74000000, trees_planted: 2100, biodiversity_index: 8.3, latitude: 17.4401, longitude: 78.3489, year_started: 2023, year_completed: 2024, image_url: '/media/images/hero-lake.jpg', summary: 'Urban IT-corridor pond cleared of legacy garbage and regulated inflows, restoring aquatic habitat right inside west Hyderabad.', scientific_method: '1. Solid waste extraction & floating barrier installation.\n2. Inflow diversion & deep silt dredging.\n3. Native shoreline grass & shade tree planting.', featured: 0 },
    { slug: 'chunni-kalan-sagar-punjab', title: 'Chunni Kalan Sagar', category: 'Lake Restoration', state: 'Punjab', district: 'SAS Nagar (Mohali)', city: 'Mohali', chapter: '#BlueGreenPunjab', status: 'Ongoing', partner: 'Punjab Panchayat & Youth Volunteers', area_acres: 15.6, silt_removed_tons: 16200, capacity_liters: 118000000, trees_planted: 2800, biodiversity_index: 8.1, latitude: 30.659, longitude: 76.5782, year_started: 2024, year_completed: null, image_url: '/media/images/lake-restoration.jpg', summary: 'Tackling choking water hyacinth and rural waste dumping to restore a traditional village water system in Punjab.', scientific_method: '1. Phased biological hyacinth extraction.\n2. Bund strengthening & protective perimeter fencing.\n3. Native tree belt plantation.', featured: 0 },
    { slug: 'pozhichalur-north-pond', title: 'Pozhichalur North Pond', category: 'Pond Revival', state: 'Tamil Nadu', district: 'Chengalpattu', city: 'Chengalpattu', chapter: '#BlueGreenChengalpattu', status: 'Completed', partner: 'CAMS & Chengalpattu District Admin', area_acres: 8.4, silt_removed_tons: 11200, capacity_liters: 68000000, trees_planted: 1450, biodiversity_index: 8.4, latitude: 12.9873, longitude: 80.1456, year_started: 2024, year_completed: 2025, image_url: '/media/images/lake-restoration.jpg', summary: 'Reclaimed from solid-waste dumping into a clean neighborhood groundwater recharge oasis with stepped stone access.', scientific_method: '1. Legacy waste extraction.\n2. Prosopis removal & silt profiling.\n3. Fencing, silt-traps & lotus pockets.', featured: 0 },
    { slug: 'artauni-pond-agra', title: 'Artauni Pond', category: 'Pond Revival', state: 'Uttar Pradesh', district: 'Agra', city: 'Agra', chapter: '#BlueGreenAgra', status: 'Completed', partner: 'Local Administration & Community Partners', area_acres: 10.5, silt_removed_tons: 13800, capacity_liters: 84000000, trees_planted: 1750, biodiversity_index: 8.0, latitude: 27.2046, longitude: 77.9479, year_started: 2023, year_completed: 2024, image_url: '/media/images/volunteers-action.jpg', summary: 'Restored semi-urban pond cleared of Prosopis overgrowth and solid waste to boost local recharge in Agra district.', scientific_method: '1. Garbage & weed extraction.\n2. Basin deepening & embankment leveling.\n3. Community awareness & native saplings.', featured: 0 },
    { slug: 'ambikapur-water-bodies', title: 'Ambikapur Water Bodies Cluster', category: 'Urban Wetland', state: 'Chhattisgarh', district: 'Surguja (Ambikapur)', city: 'Ambikapur', chapter: '#BlueGreenChhattisgarh', status: 'Completed', partner: 'Ambikapur Municipal Corporation', area_acres: 27.5, silt_removed_tons: 24500, capacity_liters: 198000000, trees_planted: 3900, biodiversity_index: 8.5, latitude: 23.1189, longitude: 83.195, year_started: 2022, year_completed: 2024, image_url: '/media/images/hero-lake.jpg', summary: 'Multi-pond rejuvenation model connecting civic solid-waste governance with freshwater conservation in Chhattisgarh.', scientific_method: '1. Waste interception & segregated processing.\n2. Connected inlet drain clearing.\n3. Bund stabilization & green promenades.', featured: 0 },
    { slug: 'indore-bluegreen-ponds', title: 'Indore Twin Urban Tanks', category: 'Pond Revival', state: 'Madhya Pradesh', district: 'Indore', city: 'Indore', chapter: '#BlueGreenIndore', status: 'Ongoing', partner: 'Indore Smart City & Local Eco-Clubs', area_acres: 16.0, silt_removed_tons: 9500, capacity_liters: 145000000, trees_planted: 3200, biodiversity_index: 7.8, latitude: 22.7196, longitude: 75.8577, year_started: 2025, year_completed: null, image_url: '/media/images/volunteers-action.jpg', summary: 'Restoring percolation tanks and pairing them with dense Miyawaki urban micro-forests across Indore.', scientific_method: '1. Drone contour survey & baseline testing.\n2. Pre-monsoon de-silting.\n3. Native urban forest belt planting.', featured: 0 },
    { slug: 'panchot-pond', title: 'Panchot Pond', category: 'Pond Revival', state: 'Gujarat', district: 'Mehsana', city: 'Mehsana', chapter: '#BlueGreenMahesana', status: 'Ongoing', partner: 'DXC Technology & Mehsana Municipal Corp.', area_acres: 14.6, silt_removed_tons: 19400, capacity_liters: 128000000, trees_planted: 2150, biodiversity_index: 8.2, latitude: 23.6061, longitude: 72.3712, year_started: 2025, year_completed: null, image_url: '/media/images/lake-restoration.jpg', summary: 'Expanded semi-arid community tank doubling rainwater retention for nearby farms and borewells.', scientific_method: '1. Hydro-geological percolation excavation.\n2. Sediment extraction exposing recharge beds.\n3. Acacia & Neem windbreak belt.', featured: 0 },
    { slug: 'madambakkam-lake-sanctuary', title: 'Madambakkam Lake', category: 'Lake Restoration', state: 'Tamil Nadu', district: 'Chennai', city: 'Chennai', chapter: '#BlueGreenChennai', status: 'Completed', partner: 'EFI Citizens & State Water Resources Dept.', area_acres: 78.0, silt_removed_tons: 64500, capacity_liters: 540000000, trees_planted: 5200, biodiversity_index: 9.3, latitude: 12.9056, longitude: 80.1592, year_started: 2021, year_completed: 2023, image_url: '/media/images/hero-lake.jpg', summary: 'Iconic community-led restoration supporting 95+ bird species and buffering monsoon flood peaks in South Chennai.', scientific_method: '1. Bund reinforcement & sculpted bird islets.\n2. Flood-surplus channel clearing.\n3. Citizen monitoring & quarterly cleanups.', featured: 0 },
  ];

  const projectIdBySlug = new Map<string, number>();
  for (const p of projectData) {
    const block = await appendLedgerBlock({
      eventType: 'PROJECT_MILESTONE',
      entityRef: `PRJ-${p.slug.toUpperCase()}`,
      title: `Restoration Verified: ${p.title} (${p.state})`,
      timestamp: `${p.year_started}-06-15T09:00:00.000Z`,
      payload: { slug: p.slug, state: p.state, district: p.district, status: p.status, area_acres: p.area_acres },
    });
    const created = await prisma.project.create({
      data: { ...p, ledger_hash: block.hash, created_at: now, updated_at: now },
    });
    projectIdBySlug.set(p.slug, created.id);
  }

  // 7. Before/After Slides
  await prisma.beforeAfterSlide.createMany({
    data: [
      { title: 'Sirukalathur Lake — Bund & Basin Revival', project_id: projectIdBySlug.get('sirukalathur-lake') ?? null, location: 'Kanchipuram, Tamil Nadu', state: 'Tamil Nadu', district: 'Kanchipuram', before_image_url: '/media/images/lake-restoration.jpg', after_image_url: '/media/images/lake-restoration.jpg', before_label: 'Before (Choked Silt Baseline)', after_label: 'After (BlueGreen Revived)', before_metric: 'Depth: 0.8m · Heavy Prosopis', after_metric: 'Depth: 3.6m · 420M L Storage', caption: 'Upload your own same-angle Before & After images anytime from Admin Portal → Before & After Slides.', sort_order: 1, active: 1, created_at: now },
      { title: 'Hulikunte Kere & Vana — Habitat Transformation', project_id: projectIdBySlug.get('hulikunte-kere-vana') ?? null, location: 'Tumakuru, Karnataka', state: 'Karnataka', district: 'Tumakuru', before_image_url: '/media/images/hero-lake.jpg', after_image_url: '/media/images/hero-lake.jpg', before_label: 'Before Restoration', after_label: 'After Restoration', before_metric: 'Shallow Basin · Zero Canopy', after_metric: '8,500 Native Trees · Active Wildlife', caption: 'Paired waterbody desilting and native Vana afforestation along Tumakuru’s catchment ridge.', sort_order: 2, active: 1, created_at: now },
      { title: 'Zundal Mansarovar — Urban Waterfront', project_id: projectIdBySlug.get('zundal-mansarovar-lake') ?? null, location: 'Gandhinagar, Gujarat', state: 'Gujarat', district: 'Gandhinagar', before_image_url: '/media/images/volunteers-action.jpg', after_image_url: '/media/images/lake-restoration.jpg', before_label: 'Active Restoration Work', after_label: 'Revived Waterfront', before_metric: 'Excavation Pit & Silt', after_metric: '215M L Storage · Reed Bio-Filters', caption: 'Transformed with citizen stewardship, inlet bio-filters, and native shade trees.', sort_order: 3, active: 1, created_at: now },
    ],
  });

  // 8. YouTube Stories
  const seedVideos = [
    { title: 'The Ariyalur Lake Story — Scientific Revival in Action', youtube_url: 'https://www.youtube.com/@EFI/search?query=Ariyalur%20Lake%20Story', state: 'Tamil Nadu', district: 'Chennai', project_id: projectIdBySlug.get('madambakkam-lake-sanctuary') ?? null, category: 'Lake Night Show', thumbnail_url: '/media/images/hero-lake.jpg', duration_label: '06:40', description: 'Follow how EFI cleared dense invasive weeds and silt to bring Ariyalur Lake back to life.', featured: 1, sort_order: 1 },
    { title: 'Hulikunte Kere & Vana — #CareForKere Karnataka', youtube_url: 'https://www.youtube.com/@EFI/search?query=Hulikunte%20Kere', state: 'Karnataka', district: 'Tumakuru', project_id: projectIdBySlug.get('hulikunte-kere-vana') ?? null, category: 'Water & Forest', thumbnail_url: '/media/images/lake-restoration.jpg', duration_label: '05:15', description: 'Water body restoration and a native Vana forest in Tumakuru.', featured: 1, sort_order: 2 },
    { title: 'Artauni Pond Revival — Agra, Uttar Pradesh', youtube_url: 'https://www.youtube.com/@EFI/search?query=Artauni%20Pond%20Agra', state: 'Uttar Pradesh', district: 'Agra', project_id: projectIdBySlug.get('artauni-pond-agra') ?? null, category: 'Lake In A Minute', thumbnail_url: '/media/images/volunteers-action.jpg', duration_label: '03:20', description: 'From thorny overgrowth and waste dumping to a functioning rainwater basin.', featured: 1, sort_order: 3 },
    { title: 'Dhongargaon Lake — #BlueGreenSolapur Maharashtra', youtube_url: 'https://www.youtube.com/@EFI/search?query=Dhongargaon%20Lake', state: 'Maharashtra', district: 'Solapur', project_id: projectIdBySlug.get('dhongargaon-lake-solapur') ?? null, category: 'Restoration Film', thumbnail_url: '/media/images/hero-lake.jpg', duration_label: '04:50', description: 'Rural community engagement powering agricultural recharge in Solapur.', featured: 0, sort_order: 4 },
    { title: 'Basthi & Datha Lakes — Hosur #BlueGreenKrishnagiri', youtube_url: 'https://www.youtube.com/@EFI/search?query=Basthi%20Datha%20Lakes', state: 'Tamil Nadu', district: 'Krishnagiri', project_id: projectIdBySlug.get('sirukalathur-lake') ?? null, category: 'Hydrostan', thumbnail_url: '/media/images/lake-restoration.jpg', duration_label: '05:45', description: 'Twin urban lake cleanups showcasing Water, Waste & Wildlife stewardship.', featured: 0, sort_order: 5 },
    { title: 'Chunni Kalan Sagar — Wetland Conservation in Punjab', youtube_url: 'https://www.youtube.com/@EFI/search?query=Chunni%20Kalan%20Sagar', state: 'Punjab', district: 'SAS Nagar (Mohali)', project_id: projectIdBySlug.get('chunni-kalan-sagar-punjab') ?? null, category: 'Pan-India Dispatch', thumbnail_url: '/media/images/volunteers-action.jpg', duration_label: '04:10', description: 'Tackling choking water hyacinth across northern India.', featured: 0, sort_order: 6 },
  ];
  await prisma.youtubeStory.createMany({ data: seedVideos.map((v) => ({ ...v, youtube_id: null, created_at: now })) });

  // 9. Events
  const eventsData = [
    { slug: 'sirukalathur-bund-plantation', title: 'Sirukalathur Native Bund Care & Sapling Drive', program_id: programId('forestree'), project_id: projectIdBySlug.get('sirukalathur-lake') ?? null, city: 'Kanchipuram', state: 'Tamil Nadu', venue: 'Sirukalathur Lake North Bund Gate', date_iso: '2026-12-27', start_time: '06:30', end_time: '09:30', capacity: 120, registered_count: 84, badge_tier: 'Hydro Guardian', status: 'Upcoming', description: 'Mulching, native vetiver reinforcement, and post-monsoon bird count along the restored northern bund.', image_url: '/media/images/volunteers-action.jpg', lead_name: 'Praveen Kumar', created_at: now },
    { slug: 'hulikunte-vana-weekend', title: 'Hulikunte Vana Sapling Care & Kere Walk', program_id: programId('forestree'), project_id: projectIdBySlug.get('hulikunte-kere-vana') ?? null, city: 'Tumakuru', state: 'Karnataka', venue: 'Hulikunte Kere West Bund', date_iso: '2027-01-03', start_time: '06:30', end_time: '09:30', capacity: 90, registered_count: 52, badge_tier: 'Riparian Scout', status: 'Upcoming', description: 'Check urban forest growth, remove invasive weeds, and document visiting waterfowl.', image_url: '/media/images/lake-restoration.jpg', lead_name: 'Rohan Kulkarni', created_at: now },
    { slug: 'nagvan-nagpur-plantation', title: 'NagVan Riverbank Urban Forest Sprint', program_id: programId('forestree'), project_id: projectIdBySlug.get('nagvan-urban-forest') ?? null, city: 'Nagpur', state: 'Maharashtra', venue: 'NagVan Riverbank Sector 2', date_iso: '2027-01-10', start_time: '07:00', end_time: '10:00', capacity: 100, registered_count: 61, badge_tier: 'Wetland Architect', status: 'Upcoming', description: 'Help nurture native riparian saplings protecting Nagpur’s riverbank.', image_url: '/media/images/volunteers-action.jpg', lead_name: 'Sneha Joshi', created_at: now },
    { slug: 'gandhinagar-science-badge-camp', title: 'Science Badge Water Lab — Zundal Mansarovar', program_id: programId('science-badge'), project_id: projectIdBySlug.get('zundal-mansarovar-lake') ?? null, city: 'Gandhinagar', state: 'Gujarat', venue: 'Zundal Mansarovar Pavilion', date_iso: '2027-01-17', start_time: '07:00', end_time: '10:30', capacity: 80, registered_count: 49, badge_tier: 'Riparian Scout', status: 'Upcoming', description: 'Hands-on water turbidity, pH, and reed-bed filtration workshop.', image_url: '/media/images/lake-restoration.jpg', lead_name: 'Neha Patel', created_at: now },
    { slug: 'chakia-pond-gorakhpur-rsvp', title: 'Chakia Pond Waste Audit & Wall Art Morning', program_id: programId('biodiversity-wall-art'), project_id: projectIdBySlug.get('chakia-pond') ?? null, city: 'Gorakhpur', state: 'Uttar Pradesh', venue: 'Chakia Pond Civic Boundary Wall', date_iso: '2027-01-24', start_time: '07:30', end_time: '11:00', capacity: 90, registered_count: 43, badge_tier: 'Riparian Scout', status: 'Upcoming', description: 'Community clean-up and native wetland species wall painting.', image_url: '/media/images/hero-lake.jpg', lead_name: 'Ankit Verma', created_at: now },
  ];
  await prisma.event.createMany({ data: eventsData, skipDuplicates: true });
  const eventRows = await prisma.event.findMany({ orderBy: { id: 'asc' } });

  // 10. Volunteers
  const proof1 = (await appendLedgerBlock({ eventType: 'VOLUNTEER_PROOF', entityRef: 'VOL-AARAV', title: 'Verified RSVP Attendance: Aarav Subramanian (Chennai)', payload: { role: 'Student' } })).hash;
  const proof2 = (await appendLedgerBlock({ eventType: 'VOLUNTEER_PROOF', entityRef: 'VOL-HARSHA', title: 'Verified RSVP Attendance: Harsha Gowda (Tumakuru)', payload: { role: 'Citizen' } })).hash;
  await prisma.volunteerRegistration.createMany({
    data: [
      { event_id: eventRows[0]?.id ?? null, full_name: 'Aarav Subramanian', email: 'aarav.s@example.org', city: 'Chennai', role_type: 'Student', status: 'Checked-In', proof_hash: proof1, created_at: now },
      { event_id: eventRows[1]?.id ?? null, full_name: 'Harsha Gowda', email: 'harsha.g@example.org', city: 'Tumakuru', role_type: 'Citizen', status: 'Completed', proof_hash: proof2, created_at: now },
      { event_id: eventRows[2]?.id ?? null, full_name: 'Aditi Kulkarni', email: 'aditi.k@example.org', city: 'Nagpur', role_type: 'Corporate', status: 'Confirmed', created_at: now },
      { event_id: eventRows[3]?.id ?? null, full_name: 'Kavya Deshmukh', email: 'kavya.d@example.org', city: 'Gandhinagar', role_type: 'Intern', status: 'Confirmed', created_at: now },
    ],
  });

  // 11. Donations & Badges
  const d1 = await appendLedgerBlock({ eventType: 'DONATION_VERIFIED', entityRef: 'CSR-FY26-01', title: 'Support Verified: Sirukalathur Lake', payload: { method: 'CSR Grant' } });
  await prisma.donation.createMany({
    data: [
      { donor_name: 'Apex Precision CSR', email: 'csr@example.org', amount_inr: 500000, payment_method: 'CSR Grant', project_id: projectIdBySlug.get('sirukalathur-lake') ?? null, tx_ref: 'CSR-FY26-01', status: 'Verified', ledger_hash: d1.hash, tax_80g_ref: 'EFI-80G-2026-1001', message: 'Water & Wildlife stewardship', created_at: now },
      { donor_name: 'Rhea Kapoor', email: 'rhea@example.org', amount_inr: 5000, payment_method: 'UPI', project_id: projectIdBySlug.get('chakia-pond') ?? null, tx_ref: 'UPI-EFI-2091', status: 'Pending', message: 'For eastern UP pond revival', created_at: now },
    ],
  });
  const b1 = await appendLedgerBlock({ eventType: 'BADGE_MINTED', entityRef: 'EFI-SBT-0001', title: 'Eco-Badge Issued: Harsha Gowda', payload: { tier: 'Hydro Guardian' } });
  await prisma.soulboundBadge.create({
    data: { token_id: 'EFI-SBT-0001', holder_name: 'Harsha Gowda', holder_email: 'harsha.g@example.org', wallet_address: '0x91C8D3E4F20A11876542B09C7D654E21A34F88B2', badge_name: 'CareForKere Guardian', tier: 'Hydro Guardian', project_id: projectIdBySlug.get('hulikunte-kere-vana') ?? null, hours_verified: 24, issued_at: now, tx_hash: b1.hash, status: 'Minted' },
  });

  // 12. Blog Posts (multiple linked per project)
  const blogPosts = [
    { slug: 'sirukalathur-lake-revival-kanchipuram', project: 'sirukalathur-lake', title: 'How Sirukalathur Lake Learned to Hold the Monsoon Again', subtitle: 'Six months of de-silting and bund sculpting revived 62 acres in Kanchipuram.', category: 'Lake Restoration', region_tag: '#BlueGreenKanchipuram', tags: ['Water', 'Wildlife', 'Tamil Nadu'], author_name: 'Meera Sundaram', author_role: 'Managing Editor, Search for Water!', cover_image: '/media/images/hero-lake.jpg', read_time_min: 6, featured: 1, views: 4280, claps: 312, published_at: '2026-12-10T07:00:00.000Z', excerpt: 'Before restoration, Sirukalathur looked like a thorny corridor. Today its dual nesting islands mirror dawn skies.', content_md: '## Reviving a 62-Acre Recharge Basin\n\nThrough **#BlueGreenKanchipuram**, legacy waste removal, contour de-silting of 48,200 tonnes, and 6,400 native saplings turned Sirukalathur Lake back into a thriving freshwater sanctuary.\n\n> "Every lake we revive protects cities from floods and feeds groundwater through summer."' },
    { slug: 'sirukalathur-bird-census-return', project: 'sirukalathur-lake', title: 'Spot-Billed Ducks & Herons: First Bird Count at Sirukalathur', subtitle: 'Tracking how dual nesting islands boosted birdlife within one monsoon.', category: 'Wildlife', region_tag: '#BlueGreenKanchipuram', tags: ['Wildlife', 'Science', 'Birds'], author_name: 'Dr. Kavitha Balan', author_role: 'Aquatic Ecology Advisor', cover_image: '/media/images/lake-restoration.jpg', read_time_min: 4, featured: 0, views: 2140, claps: 178, published_at: '2026-12-16T06:30:00.000Z', excerpt: 'Isolated earthen islands protect breeding waterfowl from disturbance.', content_md: '## Habitat Islands Matter\n\nOver 40 bird species were documented roosting along Sirukalathur’s newly sculpted earthen islands.' },
    { slug: 'hulikunte-kere-tumakuru-revival', project: 'hulikunte-kere-vana', title: 'Hulikunte Kere: Restoring Karnataka’s Traditional Water Architecture', subtitle: 'Inside #CareForKere Tumakuru where desilting restored a vital tank.', category: 'Lake Restoration', region_tag: '#BlueGreenKarnataka', tags: ['Karnataka', 'Water', 'CareForKere'], author_name: 'Rohan Kulkarni', author_role: 'Karnataka Chapter Lead', cover_image: '/media/images/lake-restoration.jpg', read_time_min: 5, featured: 0, views: 2950, claps: 214, published_at: '2026-12-04T07:00:00.000Z', excerpt: 'Hulikunte shows how science brings historic village Kere networks roaring back.', content_md: '## Reclaiming Tumakuru’s Kere\n\nWorking with district officials and local citizens, **#CareForKere** deepened Hulikunte Kere and reinforced its bunds.' },
    { slug: 'hulikunte-vana-urban-forest', project: 'hulikunte-kere-vana', title: 'Hulikunte Vana: Planting a Native Forest Beside the Kere', subtitle: 'Why pairing every restored water body with a native tree belt doubles resilience.', category: 'Urban Forests', region_tag: '#BlueGreenKarnataka', tags: ['Wildlife', 'ForesTree', 'Karnataka'], author_name: 'Rohan Kulkarni', author_role: 'Karnataka Chapter Lead', cover_image: '/media/images/volunteers-action.jpg', read_time_min: 4, featured: 0, views: 1890, claps: 152, published_at: '2026-12-12T07:00:00.000Z', excerpt: '8,500 native saplings rooted beside Hulikunte Kere anchor soil and welcome pollinators.', content_md: '## Water + Forest Together\n\n**Hulikunte Vana** brings dense native species along the lake buffer.' },
    { slug: 'dhongargaon-lake-solapur-maharashtra', project: 'dhongargaon-lake-solapur', title: 'Dhongargaon Lake: Groundwater Hope in Solapur', subtitle: 'How radial deepening helped #BlueGreenSolapur capture every drop.', category: 'Lake Restoration', region_tag: '#BlueGreenMaharashtra', tags: ['Maharashtra', 'Solapur', 'Water'], author_name: 'Sneha Joshi', author_role: 'West India Correspondent', cover_image: '/media/images/hero-lake.jpg', read_time_min: 5, featured: 0, views: 2340, claps: 196, published_at: '2026-11-26T08:00:00.000Z', excerpt: 'Dhongargaon Lake now holds 290 million litres of monsoon rainwater.', content_md: '## Every Drop Counts in Solapur\n\nCompacted silt extraction across 41 acres gave Solapur vital monsoon storage.' },
    { slug: 'nagvan-riverbank-afforestation-nagpur', project: 'nagvan-urban-forest', title: 'NagVan: Growing a Living Riverbank Shield in Nagpur', subtitle: 'Protecting Maharashtra’s river edges with native afforestation.', category: 'Urban Forests', region_tag: '#BlueGreenMaharashtra', tags: ['Maharashtra', 'ForesTree', 'Wildlife'], author_name: 'Sneha Joshi', author_role: 'West India Correspondent', cover_image: '/media/images/volunteers-action.jpg', read_time_min: 5, featured: 0, views: 1960, claps: 164, published_at: '2026-11-18T08:00:00.000Z', excerpt: '14,500 native saplings anchor Nagpur’s riverbank.', content_md: '## A Green Wall Along the River\n\n**NagVan** protects soil, prevents erosion, and welcomes pollinators.' },
    { slug: 'zundal-mansarovar-gandhinagar', project: 'zundal-mansarovar-lake', title: 'Zundal Mansarovar: Sculpting Water Architecture in Gandhinagar', subtitle: 'Turning an abandoned urban pit into a living blue-green lung in Gujarat.', category: 'Wetland Conservation', region_tag: '#BlueGreenGujarat', tags: ['Gujarat', 'Water', 'Waste'], author_name: 'Neha Patel', author_role: 'Gujarat Chapter Lead', cover_image: '/media/images/lake-restoration.jpg', read_time_min: 5, featured: 0, views: 2410, claps: 189, published_at: '2026-11-10T08:00:00.000Z', excerpt: 'Reed-bed bio-filters purify stormwater before it touches the lake basin.', content_md: '## Semi-Arid Innovation\n\n215 million litres of structured storage now anchor Gandhinagar’s monsoon resilience.' },
    { slug: 'zundal-reed-bed-science-note', project: 'zundal-mansarovar-lake', title: 'Inside the Reed-Bed Bio-Filters Protecting Zundal Lake', subtitle: 'Nature-based filtration removes turbidity without chemicals.', category: 'Science', region_tag: '#BlueGreenGujarat', tags: ['Science', 'Gujarat', 'Water'], author_name: 'Neha Patel', author_role: 'Gujarat Chapter Lead', cover_image: '/media/images/hero-lake.jpg', read_time_min: 4, featured: 0, views: 1580, claps: 121, published_at: '2026-11-20T07:00:00.000Z', excerpt: 'Clean lakes begin at the stormwater inlet.', content_md: '## Letting Plants Filter the City\n\nConstructed wetland pockets trap coarse waste and absorb excess nutrients.' },
    { slug: 'chakia-pond-gorakhpur-field-note', project: 'chakia-pond', title: 'Chakia Pond: Bringing BlueGreen Restoration to Eastern UP', subtitle: 'Highway runoff traps and radial de-silting in Gorakhpur.', category: 'Pond Restoration', region_tag: '#BlueGreenUttarPradesh', tags: ['Uttar Pradesh', 'Waste', 'Water'], author_name: 'Ankit Verma', author_role: 'North Chapter Coordinator', cover_image: '/media/images/volunteers-action.jpg', read_time_min: 4, featured: 0, views: 1620, claps: 138, published_at: '2026-10-22T09:00:00.000Z', excerpt: 'Interceptor gravel drains protect Chakia Pond’s 92M litre basin.', content_md: '## Where Highways Meet Water\n\nChakia Pond proves industrial corridors can nurture thriving wetlands.' },
    { slug: 'chakia-pond-community-murals', project: 'chakia-pond', title: 'Painting Gorakhpur’s Birds & Frogs Along Chakia Pond', subtitle: 'Student volunteers turn perimeter concrete into biodiversity art.', category: 'Volunteer', region_tag: '#BlueGreenUttarPradesh', tags: ['Volunteer', 'Wildlife', 'UP'], author_name: 'Ankit Verma', author_role: 'North Chapter Coordinator', cover_image: '/media/images/lake-restoration.jpg', read_time_min: 3, featured: 0, views: 1210, claps: 109, published_at: '2026-12-01T07:00:00.000Z', excerpt: 'Art builds civic memory and stops dumping.', content_md: '## Art Meets Conservation\n\nLocal students painted herons, lotuses, and turtles beside their neighborhood pond.' },
  ];

  const createdPostIds: number[] = [];
  for (const post of blogPosts) {
    const b = await appendLedgerBlock({
      eventType: 'BLOG_PUBLISHED',
      entityRef: `BLOG-${post.slug.toUpperCase()}`,
      title: `Field Story Published: ${post.title}`,
      timestamp: post.published_at,
      payload: { slug: post.slug, region_tag: post.region_tag, content_sha256: '0x' + crypto.createHash('sha256').update(post.content_md).digest('hex') },
    });
    const created = await prisma.blogPost.create({
      data: {
        slug: post.slug, title: post.title, subtitle: post.subtitle, category: post.category,
        region_tag: post.region_tag, project_id: projectIdBySlug.get(post.project) ?? null,
        tags_json: JSON.stringify(post.tags), author_name: post.author_name, author_role: post.author_role,
        cover_image: post.cover_image, read_time_min: post.read_time_min, excerpt: post.excerpt,
        content_md: post.content_md, status: 'Published', featured: post.featured,
        views: post.views, claps: post.claps, proof_hash: b.hash, published_at: post.published_at,
        created_at: now, updated_at: now,
      },
    });
    createdPostIds.push(created.id);
  }

  // 13. Comments, Pledges, Subscribers, Messages & Settings
  await prisma.blogComment.createMany({
    data: [
      { post_id: createdPostIds[0], author_name: 'Suresh Venkatesh', author_email: 'suresh@example.org', body: 'Visited Sirukalathur last Sunday — incredible bird activity around the nesting islands!', status: 'Approved', created_at: now },
      { post_id: createdPostIds[2], author_name: 'Naveen Rao', author_email: 'naveen@example.org', body: 'Hulikunte Kere & Vana is a blueprint every district in Karnataka should adopt.', status: 'Approved', created_at: now },
    ],
  });

  await ensurePledgesSeeded();
  await prisma.subscriber.createMany({
    data: [
      { email: 'volunteer@example.org', source: 'web', created_at: now },
      { email: 'reader@efiblog.org', source: 'blog', created_at: now },
    ],
    skipDuplicates: true,
  });
  await prisma.contactMessage.create({
    data: { name: 'Nikhil Bansal', email: 'nikhil@example.org', subject: 'Pan-India Lake Restoration Partnership', city: 'Bengaluru', inquiry_type: 'CSR Partnership', message: 'Looking to collaborate across Karnataka, Maharashtra, and Tamil Nadu in FY27.', status: 'Open', created_at: now },
  });

  const settingsEntries: Array<[string, string]> = [
    ['hero_headline', 'India’s Water, Waste & Wildlife — Restored Together.'],
    ['hero_subheadline', 'A pan-India volunteer-driven movement reviving freshwater lakes, creating native urban forests, and protecting biodiversity across 16+ states & 39+ districts.'],
    ['announcement_banner', 'Pan-India Weekend RSVP Drives Open — Chennai · Tumakuru · Nagpur · Gandhinagar · Gorakhpur'],
    ['chain_network_label', 'EFI BlueGreen Transparency Ledger (Prisma PostgreSQL)'],
    ['contact_email', 'admin@indiaenvironment.org'],
    ['founder_email', 'arun@indiaenvironment.org'],
    ['contact_phone', '+91 99402 03871 / +91 73580 61118'],
    ['hq_address', '21/11, Arundale Beach Road, Valmiki Nagar, Kalakshetra Colony, Besant Nagar, Chennai – 600090'],
    ['youtube_channel_url', 'https://www.youtube.com/@EFI'],
    ['web_url', 'https://efi-web.vercel.app'],
    ['blog_url', 'https://efi-blog.vercel.app'],
    ['admin_url', 'https://efi-admin.vercel.app'],
  ];
  await prisma.siteSetting.createMany({
    data: settingsEntries.map(([key, value]) => ({ key, value, updated_at: now })),
    skipDuplicates: true,
  });

  return { seeded: true, message: 'EFI Pan-India PostgreSQL database seeded via Prisma!' };
}

const isMain = /seed\.(ts|js)$/.test(process.argv[1]?.replace(/\\/g, '/') || '');
if (isMain) {
  const force = process.argv.includes('--force');
  seedDatabase(force)
    .then((res) => {
      console.log(res.message);
      return prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
