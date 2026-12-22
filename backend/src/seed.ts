import 'dotenv/config';
import { db, initSchema } from './db.js';
import { hashPassword } from './auth.js';
import { appendLedgerBlock } from './ledger.js';
import crypto from 'node:crypto';

export function seedDatabase(force = false): { seeded: boolean; message: string } {
  initSchema();

  const existingProjects = (
    db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }
  ).c;
  const existingStates = (
    db.prepare('SELECT COUNT(*) as c FROM state_regions').get() as { c: number }
  ).c;

  if (existingProjects > 0 && existingStates > 0 && !force) {
    return { seeded: false, message: 'Database already populated; skipping seed.' };
  }

  if (force || existingStates === 0) {
    const tables = [
      'before_after_slides',
      'youtube_stories',
      'blog_comments',
      'blog_posts',
      'soulbound_badges',
      'impact_ledger',
      'donations',
      'volunteer_registrations',
      'events',
      'programs',
      'projects',
      'district_stats',
      'state_regions',
      'subscribers',
      'contact_messages',
      'site_settings',
      'users',
    ];
    for (const t of tables) {
      db.exec(`DELETE FROM ${t};`);
    }
    try {
      db.exec(`DELETE FROM sqlite_sequence;`);
    } catch {
      // ignore if sequence table not created yet
    }
  }

  const now = new Date().toISOString();

  // 1. Seed Staff Users
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, chapter, wallet_address, bio, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertUser.run(
    'Arun Krishnamurthy',
    'admin@indiaenvironment.org',
    hashPassword('EfiAdmin@2026'),
    'SUPER_ADMIN',
    'Pan-India HQ (Chennai)',
    '0x71C9F4B8A2E610539D84C7A2F55128E09B4A11D2',
    'Founder, Environmentalist Foundation of India. Leading scientific conservation of Water, Waste & Wildlife across India since 2007.',
    '2025-01-10T06:00:00.000Z'
  );
  insertUser.run(
    'Meera Sundaram',
    'editor@efiblog.org',
    hashPassword('EfiEditor@2026'),
    'EDITOR',
    'Editorial Desk (efiblog.org)',
    '0x3E21B7C49D12A88F01924C75EA310B42D88A77C9',
    'Managing Editor at Search for Water! (efiblog.org). Documenting nationwide lake revivals, urban forests, and citizen ecology.',
    '2025-01-15T06:00:00.000Z'
  );
  insertUser.run(
    'Karthik Raghavan',
    'karthik@indiaenvironment.org',
    hashPassword('EfiLead@2026'),
    'CHAPTER_LEAD',
    'South & West Chapters',
    '0x9A8F12D54E70C3B19823A4F5D6617B820C93E41F',
    'Hydrology engineer coordinating pan-India state & district water body metrics.',
    '2025-02-01T06:00:00.000Z'
  );

  // 2. Genesis Ledger Block
  appendLedgerBlock({
    eventType: 'GENESIS',
    entityRef: 'EFI-2007-PAN-INDIA',
    title: 'Environmentalist Foundation of India — Water, Waste & Wildlife Ledger',
    timestamp: '2025-01-01T00:00:00.000Z',
    payload: {
      organization: 'Environmentalist Foundation of India (E.F.I)',
      founded: 2007,
      pillars: ['Water', 'Waste', 'Wildlife'],
      footprint: 'Pan-India (16+ States & UTs)',
      compliance: ['12A', '80G', 'Public Charitable Trust'],
    },
  });

  // 3. Pan-India States (All Zones)
  const states = [
    { name: 'Tamil Nadu', code: 'TN', zone: 'South', lat: 11.1271, lng: 78.6569, chapter_tag: '#BlueGreenTamilNadu', summary: 'Deep statewide network spanning lakes, village kulams, coastal Samudra belts, and urban Miyawaki forests.' },
    { name: 'Karnataka', code: 'KA', zone: 'South', lat: 15.3173, lng: 75.7139, chapter_tag: '#BlueGreenKarnataka', summary: 'Reviving historic Kere tanks and creating native Vana groves across Tumakuru, Bengaluru, and Mysuru.' },
    { name: 'Telangana', code: 'TG', zone: 'South', lat: 17.8495, lng: 79.1152, chapter_tag: '#BlueGreenTelangana', summary: 'Urban wetland recovery and stormwater percolation pond revivals across Hyderabad and Rangareddy.' },
    { name: 'Andhra Pradesh', code: 'AP', zone: 'South', lat: 15.9129, lng: 79.7400, chapter_tag: '#BlueGreenAP', summary: 'Freshwater tank desilting and coastal dune care across Visakhapatnam and Vijayawada.' },
    { name: 'Kerala', code: 'KL', zone: 'South', lat: 10.8505, lng: 76.2711, chapter_tag: '#BlueGreenKerala', summary: 'Backwater, shoreline Samudra sweeps, and sacred grove conservation in Thiruvananthapuram and Kochi.' },
    { name: 'Maharashtra', code: 'MH', zone: 'West', lat: 19.7515, lng: 75.7139, chapter_tag: '#BlueGreenMaharashtra', summary: 'From #BlueGreenSolapur lake revivals to NagVan riverbank urban forests in Nagpur and coastal cleanups in Mumbai.' },
    { name: 'Gujarat', code: 'GJ', zone: 'West', lat: 22.2587, lng: 71.1924, chapter_tag: '#BlueGreenGujarat', summary: 'Semi-arid monsoon storage lakes and community ponds across Gandhinagar, Ahmedabad, and Mehsana.' },
    { name: 'Rajasthan', code: 'RJ', zone: 'West', lat: 26.9124, lng: 75.7873, chapter_tag: '#BlueGreenRajasthan', summary: 'Traditional stepwell, bawri, and seasonal catchment restoration in Jaipur and Udaipur.' },
    { name: 'Madhya Pradesh', code: 'MP', zone: 'Central', lat: 22.9734, lng: 78.6569, chapter_tag: '#BlueGreenMP', summary: 'Urban water-tank revivals and eco-park micro-forests in Indore and Bhopal.' },
    { name: 'Chhattisgarh', code: 'CG', zone: 'Central', lat: 21.2787, lng: 81.8661, chapter_tag: '#BlueGreenChhattisgarh', summary: 'Community pond revivals and rural watershed security across Ambikapur and Raipur.' },
    { name: 'Uttar Pradesh', code: 'UP', zone: 'North', lat: 26.8467, lng: 80.9462, chapter_tag: '#BlueGreenUttarPradesh', summary: 'Restoring heritage ponds in Gorakhpur, Agra, Varanasi, and NCR corridors.' },
    { name: 'Delhi NCR', code: 'DL', zone: 'North', lat: 28.7041, lng: 77.1025, chapter_tag: '#BlueGreenDelhi', summary: 'Urban marshland cleanups, youth Science Badge labs, and native green pockets across NCR.' },
    { name: 'Punjab', code: 'PB', zone: 'North', lat: 31.1471, lng: 75.3412, chapter_tag: '#BlueGreenPunjab', summary: 'Hyacinth clearing and village pond restoration across Mohali, Chandigarh fringes, and Amritsar.' },
    { name: 'West Bengal', code: 'WB', zone: 'East', lat: 22.9868, lng: 87.8550, chapter_tag: '#BlueGreenBengal', summary: 'East wetland protection, pond de-weeding, and community awareness murals in Kolkata and Howrah.' },
    { name: 'Odisha', code: 'OD', zone: 'East', lat: 20.9517, lng: 85.0985, chapter_tag: '#BlueGreenOdisha', summary: 'Temple tank rejuvenation and coastal waste audits across Bhubaneswar and Puri.' },
    { name: 'Jammu & Kashmir', code: 'JK', zone: 'North', lat: 33.7782, lng: 76.5762, chapter_tag: '#BlueGreenKashmir', summary: 'High-altitude wetland awareness and shoreline plastic mitigation initiatives.' },
  ];

  const insertState = db.prepare(`
    INSERT INTO state_regions (name, code, zone, lat, lng, summary, chapter_tag, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const s of states) {
    insertState.run(s.name, s.code, s.zone, s.lat, s.lng, s.summary, s.chapter_tag);
  }

  // 4. District-wise Stats (Nation → State → District Rollup!)
  const districts = [
    // Tamil Nadu
    { state: 'Tamil Nadu', district: 'Chennai', wb: 46, uf: 12, on: 4, trees: 28500, notes: 'Madambakkam, Keezhkattalai, Vandalur, Samudra coastal belt' },
    { state: 'Tamil Nadu', district: 'Kanchipuram', wb: 34, uf: 6, on: 3, trees: 18400, notes: 'Sirukalathur Lake, Karasangal North Lake, Kunnam ForesTree' },
    { state: 'Tamil Nadu', district: 'Chengalpattu', wb: 31, uf: 5, on: 2, trees: 15200, notes: 'Pozhichalur North Pond & cascading peri-urban tanks' },
    { state: 'Tamil Nadu', district: 'Tiruvallur', wb: 28, uf: 4, on: 2, trees: 11800, notes: 'Pandeswaram Ponds Cluster & Kilnallathur Lake' },
    { state: 'Tamil Nadu', district: 'Coimbatore', wb: 22, uf: 7, on: 2, trees: 16400, notes: 'Selvachintamani Kulam & urban micro-forests' },
    { state: 'Tamil Nadu', district: 'Tirunelveli', wb: 19, uf: 3, on: 2, trees: 8900, notes: 'Moorthi Nainar Kulam & rural irrigation tanks' },
    { state: 'Tamil Nadu', district: 'Krishnagiri', wb: 14, uf: 3, on: 1, trees: 7200, notes: 'Datha & Basthi Lakes around Hosur' },
    // Karnataka
    { state: 'Karnataka', district: 'Tumakuru', wb: 18, uf: 5, on: 2, trees: 14600, notes: 'Hulikunte Kere, Hulikunte Vana & Hethanahalli Kere' },
    { state: 'Karnataka', district: 'Bengaluru Urban', wb: 15, uf: 4, on: 2, trees: 12300, notes: 'Agara Cyclakes trails & South Bengaluru Kere drives' },
    { state: 'Karnataka', district: 'Mysuru', wb: 8, uf: 2, on: 1, trees: 5400, notes: 'Urban lake cleanups & student Science Badge cohorts' },
    // Telangana
    { state: 'Telangana', district: 'Hyderabad', wb: 21, uf: 4, on: 2, trees: 11200, notes: 'Gachibowli Pond & urban wetland restorations' },
    { state: 'Telangana', district: 'Rangareddy', wb: 12, uf: 2, on: 1, trees: 6100, notes: 'Peri-urban groundwater recharge ponds' },
    // Andhra Pradesh
    { state: 'Andhra Pradesh', district: 'Visakhapatnam', wb: 11, uf: 2, on: 1, trees: 5800, notes: 'Coastal waste sweeps & freshwater tanks' },
    { state: 'Andhra Pradesh', district: 'NTR (Vijayawada)', wb: 9, uf: 1, on: 1, trees: 4200, notes: 'Feeder canal & pond restoration drives' },
    // Kerala
    { state: 'Kerala', district: 'Thiruvananthapuram', wb: 10, uf: 2, on: 1, trees: 5100, notes: 'Samudra shoreline care & temple ponds' },
    { state: 'Kerala', district: 'Ernakulam', wb: 8, uf: 1, on: 1, trees: 4300, notes: 'Kochi coastal habitat protection' },
    // Maharashtra
    { state: 'Maharashtra', district: 'Solapur', wb: 16, uf: 3, on: 2, trees: 9800, notes: 'Dhongargaon Lake (#BlueGreenSolapur)' },
    { state: 'Maharashtra', district: 'Nagpur', wb: 9, uf: 5, on: 2, trees: 16500, notes: 'NagVan riverbank urban forest & pond clusters' },
    { state: 'Maharashtra', district: 'Pune', wb: 12, uf: 3, on: 1, trees: 8400, notes: 'Community cleanups & native hillock plantations' },
    { state: 'Maharashtra', district: 'Mumbai Suburban', wb: 6, uf: 2, on: 1, trees: 4900, notes: 'Samudra beach & mangrove litter audits' },
    // Gujarat
    { state: 'Gujarat', district: 'Gandhinagar', wb: 14, uf: 3, on: 1, trees: 9600, notes: 'Zundal Mansarovar Lake (#BlueGreenGandhinagar)' },
    { state: 'Gujarat', district: 'Mehsana', wb: 11, uf: 2, on: 1, trees: 7200, notes: 'Panchot Pond (#BlueGreenMahesana)' },
    { state: 'Gujarat', district: 'Ahmedabad', wb: 10, uf: 2, on: 1, trees: 6500, notes: 'Makarba Lake & urban catchment tanks' },
    // Rajasthan
    { state: 'Rajasthan', district: 'Udaipur', wb: 7, uf: 1, on: 1, trees: 3600, notes: 'Lake inlet clearing & youth ecology walks' },
    { state: 'Rajasthan', district: 'Jaipur', wb: 6, uf: 2, on: 1, trees: 4800, notes: 'Heritage pond recharge & arid-zone planting' },
    // Madhya Pradesh
    { state: 'Madhya Pradesh', district: 'Indore', wb: 13, uf: 4, on: 2, trees: 11400, notes: 'Twin urban tanks & Miyawaki pockets' },
    { state: 'Madhya Pradesh', district: 'Bhopal', wb: 8, uf: 2, on: 1, trees: 5900, notes: 'Wetland citizen surveys & weed clearing' },
    // Chhattisgarh
    { state: 'Chhattisgarh', district: 'Surguja (Ambikapur)', wb: 12, uf: 2, on: 1, trees: 6400, notes: 'Ambikapur cluster of revived civic water bodies' },
    // Uttar Pradesh
    { state: 'Uttar Pradesh', district: 'Gorakhpur', wb: 8, uf: 2, on: 1, trees: 5200, notes: 'Chakia Pond (#BlueGreenUttarPradesh)' },
    { state: 'Uttar Pradesh', district: 'Agra', wb: 9, uf: 2, on: 1, trees: 5800, notes: 'Artauni Pond & Yamuna catchment awareness' },
    { state: 'Uttar Pradesh', district: 'Varanasi', wb: 5, uf: 1, on: 1, trees: 3100, notes: 'Community pond desilting surveys' },
    // Delhi NCR
    { state: 'Delhi NCR', district: 'South Delhi', wb: 11, uf: 3, on: 1, trees: 8700, notes: 'Urban wetland recovery & Science Badge drives' },
    { state: 'Delhi NCR', district: 'Gurugram', wb: 7, uf: 2, on: 1, trees: 5400, notes: 'Aravalli fringe pond & native planting' },
    // Punjab
    { state: 'Punjab', district: 'SAS Nagar (Mohali)', wb: 10, uf: 2, on: 1, trees: 6100, notes: 'Chunni Kalan Sagar & Chandigarh fringe lakes' },
    { state: 'Punjab', district: 'Amritsar', wb: 6, uf: 1, on: 1, trees: 3400, notes: 'Village pond hyacinth removal drives' },
    // West Bengal
    { state: 'West Bengal', district: 'Kolkata', wb: 9, uf: 2, on: 1, trees: 4900, notes: 'Urban marsh conservation & mural campaigns' },
    { state: 'West Bengal', district: 'Howrah', wb: 5, uf: 1, on: 1, trees: 2800, notes: 'Neighborhood pond volunteer sweeps' },
    // Odisha
    { state: 'Odisha', district: 'Khordha (Bhubaneswar)', wb: 7, uf: 2, on: 1, trees: 4100, notes: 'Heritage tank care & school rainwater labs' },
    // Jammu & Kashmir
    { state: 'Jammu & Kashmir', district: 'Srinagar', wb: 4, uf: 1, on: 1, trees: 2200, notes: 'High-altitude wetland awareness & waste audits' },
  ];

  const insertDistrict = db.prepare(`
    INSERT INTO district_stats
      (state_name, district_name, water_bodies_restored, urban_forests_created, ongoing_projects, trees_planted, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const d of districts) {
    insertDistrict.run(d.state, d.district, d.wb, d.uf, d.on, d.trees, d.notes, now);
  }

  // 5. Seed EFI Programs
  const programs = [
    {
      slug: 'lake-restoration',
      name: 'Lake & Pond Restoration',
      tagline: 'Scientific de-silting, bund sculpting & native wetland islands.',
      category: 'Water',
      description: 'EFI restores urban and rural lakes, ponds, kulams, and kere tanks using contour mapping, inlet/outlet unclogging, silt-traps, and wildlife nesting islands.',
      schedule: 'Year-round restoration & weekend care',
      impact_metric: '400+ water bodies scientifically revived across India',
      icon: 'Waves',
      image_url: '/media/images/lake-restoration.jpg',
    },
    {
      slug: 'forestree',
      name: 'ForesTree Urban Forests',
      tagline: 'Dense native micro-forests built and monitored past sapling survival.',
      category: 'Wildlife',
      description: 'Beyond tree planting, ForesTree creates Miyawaki-inspired and native block-plantation groves along lake bunds, riverbanks, and urban parks.',
      schedule: 'Monsoon planting & year-round mulching',
      impact_metric: '95+ urban & riparian micro-forests created',
      icon: 'Trees',
      image_url: '/media/images/volunteers-action.jpg',
    },
    {
      slug: 'samudra',
      name: 'Samudra Coastal Care',
      tagline: 'Tackling shoreline waste & marine debris across coastal cities.',
      category: 'Waste',
      description: 'Weekend sunrise coastal cleanups, ghost-net recovery, resin-level plastic audits, and sand-dune habitat protection across India’s east and west coasts.',
      schedule: 'Every Saturday 06:00 AM across coastal chapters',
      impact_metric: '142+ tonnes of coastal waste responsibly diverted',
      icon: 'Compass',
      image_url: '/media/images/lake-restoration.jpg',
    },
    {
      slug: 'science-badge',
      name: 'Science Badge Program',
      tagline: 'Youth citizen-science fellowship for schools & universities.',
      category: 'Wildlife',
      description: 'Students conduct dissolved-oxygen testing, bird counts, invasive weed mapping, and conservation documentation alongside field engineers.',
      schedule: 'Quarterly student cohorts nationwide',
      impact_metric: '120+ participating campuses across India',
      icon: 'Award',
      image_url: '/media/images/volunteers-action.jpg',
    },
    {
      slug: 'cyclakes',
      name: 'Cyclakes & Lake Safari',
      tagline: 'Pedal-powered urban hydrology trails mapping forgotten lakes.',
      category: 'Water',
      description: 'Guided cycling loops and morning walks connecting citizens to neighborhood water heritage, stormwater drains, and wintering migratory birds.',
      schedule: '2nd & 4th Sundays at dawn',
      impact_metric: '360+ urban ecology trails completed',
      icon: 'Bike',
      image_url: '/media/images/hero-lake.jpg',
    },
    {
      slug: 'schoolwaale',
      name: 'Schoolwaale',
      tagline: 'Rainwater harvesting, herbal gardens & zero-waste labs on campuses.',
      category: 'Waste',
      description: 'Transforming educational institutions into self-sustaining green campuses with percolation pits, composting bays, and student eco-councils.',
      schedule: 'Academic calendar implementations',
      impact_metric: '94+ partner schools empowered',
      icon: 'GraduationCap',
      image_url: '/media/images/volunteers-action.jpg',
    },
    {
      slug: 'hydrostan-efa',
      name: 'Hydrostan & E.F.A Films',
      tagline: 'Open-access water documentaries & wildlife storytelling.',
      category: 'Water',
      description: 'Partnering with the Environmental Film Association (E.F.A) to document before-and-after restorations, oral water histories, and short films on YouTube.',
      schedule: 'Weekly releases on @EFI YouTube',
      impact_metric: '210+ restoration films & documentaries archived',
      icon: 'Film',
      image_url: '/media/images/hero-lake.jpg',
    },
    {
      slug: 'biodiversity-wall-art',
      name: 'Biodiversity Wall Art',
      tagline: 'Vivid civic murals turning concrete walls into native field guides.',
      category: 'Wildlife',
      description: 'Volunteer artists paint local wetland birds, frogs, turtles, and keystone trees on municipal walls to spark everyday environmental stewardship.',
      schedule: 'Monthly chapter mural weekends',
      impact_metric: '1.4M+ sq. ft. of public biodiversity canvas',
      icon: 'Palette',
      image_url: '/media/images/volunteers-action.jpg',
    },
  ];

  const insertProgram = db.prepare(`
    INSERT INTO programs (slug, name, tagline, category, description, schedule, impact_metric, icon, image_url, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const p of programs) {
    insertProgram.run(p.slug, p.name, p.tagline, p.category, p.description, p.schedule, p.impact_metric, p.icon, p.image_url);
  }

  // 6. Seed Pan-India Projects (spanning South, West, Central, North, East)
  const projects = [
    {
      slug: 'sirukalathur-lake',
      title: 'Sirukalathur Lake',
      category: 'Lake Restoration',
      state: 'Tamil Nadu',
      district: 'Kanchipuram',
      city: 'Kanchipuram',
      chapter: '#BlueGreenKanchipuram',
      status: 'Completed',
      partner: 'Royal Enfield & Kanchipuram District Admin',
      area_acres: 62.5,
      silt_removed_tons: 48200,
      capacity_liters: 420000000,
      trees_planted: 6400,
      biodiversity_index: 9.1,
      latitude: 12.9685,
      longitude: 80.0721,
      year_started: 2024,
      year_completed: 2025,
      image_url: '/media/images/hero-lake.jpg',
      summary: 'Scientific de-silting, invasive Prosopis clearing, dual nesting islands, and native riparian bund planting revived a vital 62-acre reservoir.',
      scientific_method: '1. Bathymetric contour mapping & trash barrier installation.\n2. Mechanical de-silting of 48,200 tonnes to double storage depth.\n3. Vegetated bund sculpting with native palmyra, pongamia & vetiver.\n4. Dual isolated bird-nesting islands for migratory waterfowl.',
      featured: 1,
    },
    {
      slug: 'hulikunte-kere-vana',
      title: 'Hulikunte Kere & Vana',
      category: 'Urban Wetland',
      state: 'Karnataka',
      district: 'Tumakuru',
      city: 'Tumakuru',
      chapter: '#CareForKere',
      status: 'Completed',
      partner: 'Tumakuru District Admin & Citizen Volunteers',
      area_acres: 38.0,
      silt_removed_tons: 29600,
      capacity_liters: 265000000,
      trees_planted: 8500,
      biodiversity_index: 9.0,
      latitude: 13.3379,
      longitude: 77.1173,
      year_started: 2024,
      year_completed: 2025,
      image_url: '/media/images/lake-restoration.jpg',
      summary: 'Combined freshwater Kere revival paired with Hulikunte Vana—a dense native urban micro-forest strengthening Tumakuru’s groundwater table.',
      scientific_method: '1. Bund reinforcement & invasive weed removal.\n2. Inlet channel unclogging & stone pitching.\n3. Dense native tree grove plantation (Hulikunte Vana) along buffer fringes.',
      featured: 1,
    },
    {
      slug: 'dhongargaon-lake-solapur',
      title: 'Dhongargaon Lake',
      category: 'Lake Restoration',
      state: 'Maharashtra',
      district: 'Solapur',
      city: 'Solapur',
      chapter: '#BlueGreenSolapur',
      status: 'Completed',
      partner: 'Solapur Administration & Community Volunteers',
      area_acres: 41.2,
      silt_removed_tons: 33400,
      capacity_liters: 290000000,
      trees_planted: 4100,
      biodiversity_index: 8.6,
      latitude: 17.6599,
      longitude: 75.9064,
      year_started: 2024,
      year_completed: 2025,
      image_url: '/media/images/hero-lake.jpg',
      summary: 'Deepened a shallow drought-prone lakebed in Maharashtra, reviving local agriculture recharge wells and aquatic bird habitats.',
      scientific_method: '1. De-weeding invasive aquatic overgrowth.\n2. Radial basin deepening & earthen bund sculpting.\n3. Native dryland afforestation belt on outer slopes.',
      featured: 1,
    },
    {
      slug: 'zundal-mansarovar-lake',
      title: 'Zundal Mansarovar Lake',
      category: 'Lake Restoration',
      state: 'Gujarat',
      district: 'Gandhinagar',
      city: 'Gandhinagar',
      chapter: '#BlueGreenGandhinagar',
      status: 'Completed',
      partner: 'Nexus Malls & Gandhinagar Municipal Corp.',
      area_acres: 24.0,
      silt_removed_tons: 31500,
      capacity_liters: 215000000,
      trees_planted: 3800,
      biodiversity_index: 8.7,
      latitude: 23.1404,
      longitude: 72.5797,
      year_started: 2024,
      year_completed: 2025,
      image_url: '/media/images/lake-restoration.jpg',
      summary: 'Turned an abandoned excavation pit into a structured urban waterfront with reed-bed bio-filters and native shade groves in Gujarat.',
      scientific_method: '1. Slope stabilization & stepped rainwater catchment trenches.\n2. Reed-bed bio-filters at stormwater entry points.\n3. Native arid-zone tree plantation around outer embankments.',
      featured: 1,
    },
    {
      slug: 'nagvan-urban-forest',
      title: 'NagVan Riverbank Urban Forest',
      category: 'ForesTree',
      state: 'Maharashtra',
      district: 'Nagpur',
      city: 'Nagpur',
      chapter: '#BlueGreenNagpur',
      status: 'Ongoing',
      partner: 'Nagpur Municipal Corp. & Corporate Partners',
      area_acres: 19.5,
      silt_removed_tons: 0,
      capacity_liters: 24000000,
      trees_planted: 14500,
      biodiversity_index: 8.8,
      latitude: 21.1458,
      longitude: 79.0882,
      year_started: 2024,
      year_completed: null,
      image_url: '/media/images/volunteers-action.jpg',
      summary: 'Native riverbank afforestation initiative preventing soil erosion, deterring sand mining, and building an urban wildlife corridor in Nagpur.',
      scientific_method: '1. Soil enrichment & natural leaf-mulch beds.\n2. Multi-layer native tree canopy & pollinator shrubs.\n3. Drip watering & quarterly survival tracking.',
      featured: 1,
    },
    {
      slug: 'chakia-pond',
      title: 'Chakia Pond',
      category: 'Pond Revival',
      state: 'Uttar Pradesh',
      district: 'Gorakhpur',
      city: 'Gorakhpur',
      chapter: '#BlueGreenUttarPradesh',
      status: 'Ongoing',
      partner: 'Kotak Mahindra Bank & GIDA',
      area_acres: 11.2,
      silt_removed_tons: 14800,
      capacity_liters: 92000000,
      trees_planted: 1920,
      biodiversity_index: 7.9,
      latitude: 26.7606,
      longitude: 83.3732,
      year_started: 2025,
      year_completed: null,
      image_url: '/media/images/lake-restoration.jpg',
      summary: 'Countering highway runoff and heavy siltation in eastern UP through sediment traps, vegetated buffers, and revitalized pond ecology.',
      scientific_method: '1. Interceptor drains with gravel-sand filtration.\n2. Radial de-silting & embankment compaction.\n3. Community murals & school stewardship drives.',
      featured: 1,
    },
    {
      slug: 'gachibowli-pond-hyderabad',
      title: 'Gachibowli Pond',
      category: 'Pond Revival',
      state: 'Telangana',
      district: 'Hyderabad',
      city: 'Hyderabad',
      chapter: '#BlueGreenTelangana',
      status: 'Completed',
      partner: 'GHMC & Hyderabad Volunteers',
      area_acres: 9.8,
      silt_removed_tons: 12400,
      capacity_liters: 74000000,
      trees_planted: 2100,
      biodiversity_index: 8.3,
      latitude: 17.4401,
      longitude: 78.3489,
      year_started: 2023,
      year_completed: 2024,
      image_url: '/media/images/hero-lake.jpg',
      summary: 'Urban IT-corridor pond cleared of legacy garbage and regulated inflows, restoring aquatic habitat right inside west Hyderabad.',
      scientific_method: '1. Solid waste extraction & floating barrier installation.\n2. Inflow diversion & deep silt dredging.\n3. Native shoreline grass & shade tree planting.',
      featured: 0,
    },
    {
      slug: 'chunni-kalan-sagar-punjab',
      title: 'Chunni Kalan Sagar',
      category: 'Lake Restoration',
      state: 'Punjab',
      district: 'SAS Nagar (Mohali)',
      city: 'Mohali',
      chapter: '#BlueGreenPunjab',
      status: 'Ongoing',
      partner: 'Punjab Panchayat & Youth Volunteers',
      area_acres: 15.6,
      silt_removed_tons: 16200,
      capacity_liters: 118000000,
      trees_planted: 2800,
      biodiversity_index: 8.1,
      latitude: 30.6590,
      longitude: 76.5782,
      year_started: 2024,
      year_completed: null,
      image_url: '/media/images/lake-restoration.jpg',
      summary: 'Tackling choking water hyacinth and rural waste dumping to restore a traditional village water system in Punjab.',
      scientific_method: '1. Phased biological hyacinth extraction.\n2. Bund strengthening & protective perimeter fencing.\n3. Native tree belt plantation.',
      featured: 0,
    },
    {
      slug: 'pozhichalur-north-pond',
      title: 'Pozhichalur North Pond',
      category: 'Pond Revival',
      state: 'Tamil Nadu',
      district: 'Chengalpattu',
      city: 'Chengalpattu',
      chapter: '#BlueGreenChengalpattu',
      status: 'Completed',
      partner: 'CAMS & Chengalpattu District Admin',
      area_acres: 8.4,
      silt_removed_tons: 11200,
      capacity_liters: 68000000,
      trees_planted: 1450,
      biodiversity_index: 8.4,
      latitude: 12.9873,
      longitude: 80.1456,
      year_started: 2024,
      year_completed: 2025,
      image_url: '/media/images/lake-restoration.jpg',
      summary: 'Reclaimed from solid-waste dumping into a clean neighborhood groundwater recharge oasis with stepped stone access.',
      scientific_method: '1. Legacy waste extraction.\n2. Prosopis removal & silt profiling.\n3. Fencing, silt-traps & lotus pockets.',
      featured: 0,
    },
    {
      slug: 'artauni-pond-agra',
      title: 'Artauni Pond',
      category: 'Pond Revival',
      state: 'Uttar Pradesh',
      district: 'Agra',
      city: 'Agra',
      chapter: '#BlueGreenAgra',
      status: 'Completed',
      partner: 'Local Administration & Community Partners',
      area_acres: 10.5,
      silt_removed_tons: 13800,
      capacity_liters: 84000000,
      trees_planted: 1750,
      biodiversity_index: 8.0,
      latitude: 27.2046,
      longitude: 77.9479,
      year_started: 2023,
      year_completed: 2024,
      image_url: '/media/images/volunteers-action.jpg',
      summary: 'Restored semi-urban pond cleared of Prosopis overgrowth and solid waste to boost local recharge in Agra district.',
      scientific_method: '1. Garbage & weed extraction.\n2. Basin deepening & embankment leveling.\n3. Community awareness & native saplings.',
      featured: 0,
    },
    {
      slug: 'ambikapur-water-bodies',
      title: 'Ambikapur Water Bodies Cluster',
      category: 'Urban Wetland',
      state: 'Chhattisgarh',
      district: 'Surguja (Ambikapur)',
      city: 'Ambikapur',
      chapter: '#BlueGreenChhattisgarh',
      status: 'Completed',
      partner: 'Ambikapur Municipal Corporation',
      area_acres: 27.5,
      silt_removed_tons: 24500,
      capacity_liters: 198000000,
      trees_planted: 3900,
      biodiversity_index: 8.5,
      latitude: 23.1189,
      longitude: 83.1950,
      year_started: 2022,
      year_completed: 2024,
      image_url: '/media/images/hero-lake.jpg',
      summary: 'Multi-pond rejuvenation model connecting civic solid-waste governance with freshwater conservation in Chhattisgarh.',
      scientific_method: '1. Waste interception & segregated processing.\n2. Connected inlet drain clearing.\n3. Bund stabilization & green promenades.',
      featured: 0,
    },
    {
      slug: 'indore-bluegreen-ponds',
      title: 'Indore Twin Urban Tanks',
      category: 'Pond Revival',
      state: 'Madhya Pradesh',
      district: 'Indore',
      city: 'Indore',
      chapter: '#BlueGreenIndore',
      status: 'Ongoing',
      partner: 'Indore Smart City & Local Eco-Clubs',
      area_acres: 16.0,
      silt_removed_tons: 9500,
      capacity_liters: 145000000,
      trees_planted: 3200,
      biodiversity_index: 7.8,
      latitude: 22.7196,
      longitude: 75.8577,
      year_started: 2025,
      year_completed: null,
      image_url: '/media/images/volunteers-action.jpg',
      summary: 'Restoring percolation tanks and pairing them with dense Miyawaki urban micro-forests across Indore.',
      scientific_method: '1. Drone contour survey & baseline testing.\n2. Pre-monsoon de-silting.\n3. Native urban forest belt planting.',
      featured: 0,
    },
    {
      slug: 'panchot-pond',
      title: 'Panchot Pond',
      category: 'Pond Revival',
      state: 'Gujarat',
      district: 'Mehsana',
      city: 'Mehsana',
      chapter: '#BlueGreenMahesana',
      status: 'Ongoing',
      partner: 'DXC Technology & Mehsana Municipal Corp.',
      area_acres: 14.6,
      silt_removed_tons: 19400,
      capacity_liters: 128000000,
      trees_planted: 2150,
      biodiversity_index: 8.2,
      latitude: 23.6061,
      longitude: 72.3712,
      year_started: 2025,
      year_completed: null,
      image_url: '/media/images/lake-restoration.jpg',
      summary: 'Expanded semi-arid community tank doubling rainwater retention for nearby farms and borewells.',
      scientific_method: '1. Hydro-geological percolation excavation.\n2. Sediment extraction exposing recharge beds.\n3. Acacia & Neem windbreak belt.',
      featured: 0,
    },
    {
      slug: 'madambakkam-lake-sanctuary',
      title: 'Madambakkam Lake',
      category: 'Lake Restoration',
      state: 'Tamil Nadu',
      district: 'Chennai',
      city: 'Chennai',
      chapter: '#BlueGreenChennai',
      status: 'Completed',
      partner: 'EFI Citizens & State Water Resources Dept.',
      area_acres: 78.0,
      silt_removed_tons: 64500,
      capacity_liters: 540000000,
      trees_planted: 5200,
      biodiversity_index: 9.3,
      latitude: 12.9056,
      longitude: 80.1592,
      year_started: 2021,
      year_completed: 2023,
      image_url: '/media/images/hero-lake.jpg',
      summary: 'Iconic community-led restoration supporting 95+ bird species and buffering monsoon flood peaks in South Chennai.',
      scientific_method: '1. Bund reinforcement & sculpted bird islets.\n2. Flood-surplus channel clearing.\n3. Citizen monitoring & quarterly cleanups.',
      featured: 0,
    },
  ];

  const insertProject = db.prepare(`
    INSERT INTO projects
      (slug, title, category, state, district, city, chapter, status, partner, area_acres, silt_removed_tons, capacity_liters, trees_planted, biodiversity_index, latitude, longitude, year_started, year_completed, image_url, summary, scientific_method, ledger_hash, featured, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const projectIdBySlug = new Map<string, number>();

  for (const p of projects) {
    const block = appendLedgerBlock({
      eventType: 'PROJECT_MILESTONE',
      entityRef: `PRJ-${p.slug.toUpperCase()}`,
      title: `Restoration Verified: ${p.title} (${p.state})`,
      timestamp: `${p.year_started}-06-15T09:00:00.000Z`,
      payload: { slug: p.slug, state: p.state, district: p.district, status: p.status, area_acres: p.area_acres },
    });
    const res = insertProject.run(
      p.slug, p.title, p.category, p.state, p.district, p.city, p.chapter, p.status, p.partner,
      p.area_acres, p.silt_removed_tons, p.capacity_liters, p.trees_planted, p.biodiversity_index,
      p.latitude, p.longitude, p.year_started, p.year_completed, p.image_url, p.summary, p.scientific_method,
      block.hash, p.featured, now, now
    );
    projectIdBySlug.set(p.slug, Number(res.lastInsertRowid));
  }

  // 7. Before & After Same-Angle Slides (Admin can upload custom pairs!)
  const insertSlide = db.prepare(`
    INSERT INTO before_after_slides
      (title, project_id, location, state, district, before_image_url, after_image_url, before_label, after_label, before_metric, after_metric, caption, sort_order, active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertSlide.run(
    'Sirukalathur Lake — Bund & Basin Revival',
    projectIdBySlug.get('sirukalathur-lake') ?? null,
    'Kanchipuram, Tamil Nadu',
    'Tamil Nadu',
    'Kanchipuram',
    '/media/images/lake-restoration.jpg',
    '/media/images/lake-restoration.jpg',
    'Before (Choked Silt Baseline)',
    'After (BlueGreen Revived)',
    'Depth: 0.8m · Heavy Prosopis',
    'Depth: 3.6m · 420M L Storage',
    'Upload your own same-angle drone or bank-side Before & After images anytime from Admin Portal → Before & After Slides.',
    1,
    now
  );
  insertSlide.run(
    'Hulikunte Kere & Vana — Habitat Transformation',
    projectIdBySlug.get('hulikunte-kere-vana') ?? null,
    'Tumakuru, Karnataka',
    'Karnataka',
    'Tumakuru',
    '/media/images/hero-lake.jpg',
    '/media/images/hero-lake.jpg',
    'Before Restoration',
    'After Restoration',
    'Shallow Basin · Zero Canopy',
    '8,500 Native Trees · Active Wildlife',
    'Paired waterbody desilting and native Vana afforestation along Tumakuru’s catchment ridge.',
    2,
    now
  );
  insertSlide.run(
    'Zundal Mansarovar — Urban Waterfront',
    projectIdBySlug.get('zundal-mansarovar-lake') ?? null,
    'Gandhinagar, Gujarat',
    'Gujarat',
    'Gandhinagar',
    '/media/images/volunteers-action.jpg',
    '/media/images/lake-restoration.jpg',
    'Active Restoration Work',
    'Revived Waterfront',
    'Excavation Pit & Silt',
    '215M L Storage · Reed Bio-Filters',
    'Transformed with citizen stewardship, inlet bio-filters, and native shade trees.',
    3,
    now
  );

  // 8. YouTube Restoration Stories (Admins can paste any exact YouTube watch/shorts URL!)
  const insertVideo = db.prepare(`
    INSERT INTO youtube_stories
      (title, youtube_url, youtube_id, state, district, project_id, category, thumbnail_url, duration_label, description, featured, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const seedVideos = [
    {
      title: 'The Ariyalur Lake Story — Scientific Revival in Action',
      youtube_url: 'https://www.youtube.com/@EFI/search?query=Ariyalur%20Lake%20Story',
      state: 'Tamil Nadu',
      district: 'Chennai',
      project: 'madambakkam-lake-sanctuary',
      category: 'Lake Night Show',
      thumb: '/media/images/hero-lake.jpg',
      dur: '06:40',
      desc: 'Follow how EFI cleared dense invasive weeds and silt to bring Ariyalur Lake back to life for local communities.',
      featured: 1,
    },
    {
      title: 'Hulikunte Kere & Vana — #CareForKere Karnataka',
      youtube_url: 'https://www.youtube.com/@EFI/search?query=Hulikunte%20Kere',
      state: 'Karnataka',
      district: 'Tumakuru',
      project: 'hulikunte-kere-vana',
      category: 'Water & Forest',
      thumb: '/media/images/lake-restoration.jpg',
      dur: '05:15',
      desc: 'How water body restoration and a native Vana forest transformed groundwater security in Tumakuru.',
      featured: 1,
    },
    {
      title: 'Artauni Pond Revival — Agra, Uttar Pradesh',
      youtube_url: 'https://www.youtube.com/@EFI/search?query=Artauni%20Pond%20Agra',
      state: 'Uttar Pradesh',
      district: 'Agra',
      project: 'artauni-pond-agra',
      category: 'Lake In A Minute',
      thumb: '/media/images/volunteers-action.jpg',
      dur: '03:20',
      desc: 'From thorny overgrowth and waste dumping to a functioning rainwater basin in Uttar Pradesh.',
      featured: 1,
    },
    {
      title: 'Dhongargaon Lake — #BlueGreenSolapur Maharashtra',
      youtube_url: 'https://www.youtube.com/@EFI/search?query=Dhongargaon%20Lake',
      state: 'Maharashtra',
      district: 'Solapur',
      project: 'dhongargaon-lake-solapur',
      category: 'Restoration Film',
      thumb: '/media/images/hero-lake.jpg',
      dur: '04:50',
      desc: 'Rural community engagement and lakebed deepening powering agricultural recharge in Solapur.',
      featured: 0,
    },
    {
      title: 'Basthi & Datha Lakes — Hosur #BlueGreenKrishnagiri',
      youtube_url: 'https://www.youtube.com/@EFI/search?query=Basthi%20Datha%20Lakes',
      state: 'Tamil Nadu',
      district: 'Krishnagiri',
      project: 'sirukalathur-lake',
      category: 'Hydrostan',
      thumb: '/media/images/lake-restoration.jpg',
      dur: '05:45',
      desc: 'Twin urban lake cleanups showcasing the power of Water, Waste & Wildlife stewardship.',
      featured: 0,
    },
    {
      title: 'Chunni Kalan Sagar — Wetland Conservation in Punjab',
      youtube_url: 'https://www.youtube.com/@EFI/search?query=Chunni%20Kalan%20Sagar',
      state: 'Punjab',
      district: 'SAS Nagar (Mohali)',
      project: 'chunni-kalan-sagar-punjab',
      category: 'Pan-India Dispatch',
      thumb: '/media/images/volunteers-action.jpg',
      dur: '04:10',
      desc: 'Tackling choking water hyacinth and reviving traditional ponds across northern India.',
      featured: 0,
    },
  ];
  seedVideos.forEach((v, i) => {
    insertVideo.run(
      v.title, v.youtube_url, null, v.state, v.district,
      projectIdBySlug.get(v.project) ?? null, v.category, v.thumb, v.dur, v.desc, v.featured, i + 1, now
    );
  });

  // 9. Seed Events (RSVP Drives Pan-India)
  const events = [
    {
      slug: 'sirukalathur-bund-plantation',
      title: 'Sirukalathur Native Bund Care & Sapling Drive',
      program_id: 2,
      project_id: projectIdBySlug.get('sirukalathur-lake') ?? null,
      city: 'Kanchipuram',
      state: 'Tamil Nadu',
      venue: 'Sirukalathur Lake North Bund Gate',
      date_iso: '2026-12-27',
      start_time: '06:30',
      end_time: '09:30',
      capacity: 120,
      registered_count: 84,
      badge_tier: 'Hydro Guardian',
      status: 'Upcoming',
      description: 'Mulching, native vetiver reinforcement, and post-monsoon bird count along the restored northern bund.',
      image_url: '/media/images/volunteers-action.jpg',
      lead_name: 'Praveen Kumar',
    },
    {
      slug: 'hulikunte-vana-weekend',
      title: 'Hulikunte Vana Sapling Care & Kere Walk',
      program_id: 2,
      project_id: projectIdBySlug.get('hulikunte-kere-vana') ?? null,
      city: 'Tumakuru',
      state: 'Karnataka',
      venue: 'Hulikunte Kere West Bund',
      date_iso: '2027-01-03',
      start_time: '06:30',
      end_time: '09:30',
      capacity: 90,
      registered_count: 52,
      badge_tier: 'Riparian Scout',
      status: 'Upcoming',
      description: 'Check urban forest growth, remove invasive weeds, and document visiting waterfowl in Karnataka.',
      image_url: '/media/images/lake-restoration.jpg',
      lead_name: 'Rohan Kulkarni',
    },
    {
      slug: 'nagvan-nagpur-plantation',
      title: 'NagVan Riverbank Urban Forest Sprint',
      program_id: 2,
      project_id: projectIdBySlug.get('nagvan-urban-forest') ?? null,
      city: 'Nagpur',
      state: 'Maharashtra',
      venue: 'NagVan Riverbank Sector 2',
      date_iso: '2027-01-10',
      start_time: '07:00',
      end_time: '10:00',
      capacity: 100,
      registered_count: 61,
      badge_tier: 'Wetland Architect',
      status: 'Upcoming',
      description: 'Help nurture native riparian saplings protecting Nagpur’s riverbank against soil erosion.',
      image_url: '/media/images/volunteers-action.jpg',
      lead_name: 'Sneha Joshi',
    },
    {
      slug: 'gandhinagar-science-badge-camp',
      title: 'Science Badge Water Lab — Zundal Mansarovar',
      program_id: 4,
      project_id: projectIdBySlug.get('zundal-mansarovar-lake') ?? null,
      city: 'Gandhinagar',
      state: 'Gujarat',
      venue: 'Zundal Mansarovar Pavilion',
      date_iso: '2027-01-17',
      start_time: '07:00',
      end_time: '10:30',
      capacity: 80,
      registered_count: 49,
      badge_tier: 'Riparian Scout',
      status: 'Upcoming',
      description: 'Hands-on water turbidity, pH, and reed-bed filtration workshop for students and families.',
      image_url: '/media/images/lake-restoration.jpg',
      lead_name: 'Neha Patel',
    },
    {
      slug: 'chakia-pond-gorakhpur-rsvp',
      title: 'Chakia Pond Waste Audit & Wall Art Morning',
      program_id: 8,
      project_id: projectIdBySlug.get('chakia-pond') ?? null,
      city: 'Gorakhpur',
      state: 'Uttar Pradesh',
      venue: 'Chakia Pond Civic Boundary Wall',
      date_iso: '2027-01-24',
      start_time: '07:30',
      end_time: '11:00',
      capacity: 90,
      registered_count: 43,
      badge_tier: 'Riparian Scout',
      status: 'Upcoming',
      description: 'Community clean-up and native wetland species wall painting in eastern Uttar Pradesh.',
      image_url: '/media/images/hero-lake.jpg',
      lead_name: 'Ankit Verma',
    },
  ];
  const insertEvent = db.prepare(`
    INSERT INTO events
      (slug, title, program_id, project_id, city, state, venue, date_iso, start_time, end_time, capacity, registered_count, badge_tier, status, description, image_url, lead_name, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const e of events) {
    insertEvent.run(
      e.slug, e.title, e.program_id, e.project_id, e.city, e.state, e.venue, e.date_iso,
      e.start_time, e.end_time, e.capacity, e.registered_count, e.badge_tier, e.status,
      e.description, e.image_url, e.lead_name, now
    );
  }

  // 10. Seed Volunteer Registrations
  const insertVol = db.prepare(`
    INSERT INTO volunteer_registrations (event_id, full_name, email, phone, city, role_type, wallet_address, notes, status, proof_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const v of [
    { event_id: 1, name: 'Aarav Subramanian', email: 'aarav.s@example.org', city: 'Chennai', role: 'Student', status: 'Checked-In' },
    { event_id: 2, name: 'Harsha Gowda', email: 'harsha.g@example.org', city: 'Tumakuru', role: 'Citizen', status: 'Completed' },
    { event_id: 3, name: 'Aditi Kulkarni', email: 'aditi.k@example.org', city: 'Nagpur', role: 'Corporate', status: 'Confirmed' },
    { event_id: 4, name: 'Kavya Deshmukh', email: 'kavya.d@example.org', city: 'Gandhinagar', role: 'Intern', status: 'Confirmed' },
  ]) {
    let proof: string | null = null;
    if (v.status !== 'Confirmed') {
      proof = appendLedgerBlock({
        eventType: 'VOLUNTEER_PROOF',
        entityRef: `VOL-${v.name.split(' ')[0].toUpperCase()}`,
        title: `Verified RSVP Attendance: ${v.name} (${v.city})`,
        payload: { role: v.role, event_id: v.event_id, status: v.status },
      }).hash;
    }
    insertVol.run(v.event_id, v.name, v.email, null, v.city, v.role, null, null, v.status, proof, now);
  }

  // 11. Seed Donations (kept internally for Donate page/admin, removed from main Hero!)
  const insertDon = db.prepare(`
    INSERT INTO donations (donor_name, email, amount_inr, payment_method, project_id, wallet_address, tx_ref, status, ledger_hash, tax_80g_ref, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const d1 = appendLedgerBlock({ eventType: 'DONATION_VERIFIED', entityRef: 'CSR-FY26-01', title: 'Support Verified: Sirukalathur Lake', payload: { method: 'CSR Grant' } });
  insertDon.run('Apex Precision CSR', 'csr@example.org', 500000, 'CSR Grant', projectIdBySlug.get('sirukalathur-lake') ?? null, null, 'CSR-FY26-01', 'Verified', d1.hash, 'EFI-80G-2026-1001', 'Water & Wildlife stewardship', now);
  insertDon.run('Rhea Kapoor', 'rhea@example.org', 5000, 'UPI', projectIdBySlug.get('chakia-pond') ?? null, null, 'UPI-EFI-2091', 'Pending', null, null, 'For eastern UP pond revival', now);

  // 12. Seed Soulbound Badges
  const insertBadge = db.prepare(`
    INSERT INTO soulbound_badges (token_id, holder_name, holder_email, wallet_address, badge_name, tier, project_id, hours_verified, issued_at, tx_hash, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Minted')
  `);
  const b1 = appendLedgerBlock({ eventType: 'BADGE_MINTED', entityRef: 'EFI-SBT-0001', title: 'Eco-Badge Issued: Harsha Gowda', payload: { tier: 'Hydro Guardian' } });
  insertBadge.run('EFI-SBT-0001', 'Harsha Gowda', 'harsha.g@example.org', '0x91C8D3E4F20A11876542B09C7D654E21A34F88B2', 'CareForKere Guardian', 'Hydro Guardian', projectIdBySlug.get('hulikunte-kere-vana') ?? null, 24, now, b1.hash);

  // 13. Seed Blog Posts — MULTIPLE BLOGS LINKED TO RECENT PROJECTS!
  const blogPosts = [
    {
      slug: 'sirukalathur-lake-revival-kanchipuram',
      project: 'sirukalathur-lake',
      title: 'How Sirukalathur Lake Learned to Hold the Monsoon Again',
      subtitle: 'Six months of de-silting and bund sculpting revived 62 acres in Kanchipuram.',
      category: 'Lake Restoration',
      region_tag: '#BlueGreenKanchipuram',
      tags: ['Water', 'Wildlife', 'Tamil Nadu'],
      author_name: 'Meera Sundaram',
      author_role: 'Managing Editor, Search for Water!',
      cover_image: '/media/images/hero-lake.jpg',
      read_time_min: 6,
      featured: 1,
      views: 4280,
      claps: 312,
      published_at: '2026-12-10T07:00:00.000Z',
      excerpt: 'Before restoration, Sirukalathur looked like a thorny corridor. Today its dual nesting islands mirror dawn skies.',
      content_md: `## Reviving a 62-Acre Recharge Basin\n\nThrough **#BlueGreenKanchipuram**, legacy waste removal, contour de-silting of 48,200 tonnes, and 6,400 native saplings turned Sirukalathur Lake back into a thriving freshwater sanctuary.\n\n> "Every lake we revive protects cities from floods and feeds groundwater through summer."`,
    },
    {
      slug: 'sirukalathur-bird-census-return',
      project: 'sirukalathur-lake',
      title: 'Spot-Billed Ducks & Herons: First Bird Count at Sirukalathur',
      subtitle: 'Tracking how dual nesting islands boosted resident and migratory birdlife within one monsoon.',
      category: 'Wildlife',
      region_tag: '#BlueGreenKanchipuram',
      tags: ['Wildlife', 'Science', 'Birds'],
      author_name: 'Dr. Kavitha Balan',
      author_role: 'Aquatic Ecology Advisor',
      cover_image: '/media/images/lake-restoration.jpg',
      read_time_min: 4,
      featured: 0,
      views: 2140,
      claps: 178,
      published_at: '2026-12-16T06:30:00.000Z',
      excerpt: 'Isolated earthen islands protect breeding waterfowl from disturbance—bringing life back across the water edge.',
      content_md: `## Habitat Islands Matter\n\nWithin weeks of monsoon filling, over 40 bird species were documented roosting along Sirukalathur’s newly sculpted earthen islands.\n\n### Observations\n- Spot-billed ducks nesting in leeward reed pockets\n- Painted storks foraging in shallow gradient edges\n- Dragonfly diversity recovering strongly`,
    },
    {
      slug: 'hulikunte-kere-tumakuru-revival',
      project: 'hulikunte-kere-vana',
      title: 'Hulikunte Kere: Restoring Karnataka’s Traditional Water Architecture',
      subtitle: 'Inside #CareForKere Tumakuru where desilting and bund strengthening restored a vital village tank.',
      category: 'Lake Restoration',
      region_tag: '#BlueGreenKarnataka',
      tags: ['Karnataka', 'Water', 'CareForKere'],
      author_name: 'Rohan Kulkarni',
      author_role: 'Karnataka Chapter Lead',
      cover_image: '/media/images/lake-restoration.jpg',
      read_time_min: 5,
      featured: 0,
      views: 2950,
      claps: 214,
      published_at: '2026-12-04T07:00:00.000Z',
      excerpt: 'Tumakuru’s Kere network once anchored rural resilience. Hulikunte shows how science brings it roaring back.',
      content_md: `## Reclaiming Tumakuru’s Kere\n\nWorking with district officials and local citizens, **#CareForKere** deepened Hulikunte Kere, reinforced its earthen bunds, and cleared choked feeder canals.\n\nSurrounding farmers already report stronger post-monsoon percolation.`,
    },
    {
      slug: 'hulikunte-vana-urban-forest',
      project: 'hulikunte-kere-vana',
      title: 'Hulikunte Vana: Planting a Native Forest Beside the Kere',
      subtitle: 'Why pairing every restored water body with a native tree belt doubles ecological resilience.',
      category: 'Urban Forests',
      region_tag: '#BlueGreenKarnataka',
      tags: ['Wildlife', 'ForesTree', 'Karnataka'],
      author_name: 'Rohan Kulkarni',
      author_role: 'Karnataka Chapter Lead',
      cover_image: '/media/images/volunteers-action.jpg',
      read_time_min: 4,
      featured: 0,
      views: 1890,
      claps: 152,
      published_at: '2026-12-12T07:00:00.000Z',
      excerpt: '8,500 native saplings rooted beside Hulikunte Kere anchor soil, shade the bank, and welcome pollinators.',
      content_md: `## Water + Forest Together\n\n**Hulikunte Vana** brings dense native species along the lake buffer—cooling micro-climates and holding bund soil through heavy rains.`,
    },
    {
      slug: 'dhongargaon-lake-solapur-maharashtra',
      project: 'dhongargaon-lake-solapur',
      title: 'Dhongargaon Lake: Groundwater Hope in Solapur',
      subtitle: 'How de-weeding and radial deepening helped #BlueGreenSolapur capture every drop of rain.',
      category: 'Lake Restoration',
      region_tag: '#BlueGreenMaharashtra',
      tags: ['Maharashtra', 'Solapur', 'Water'],
      author_name: 'Sneha Joshi',
      author_role: 'West India Correspondent',
      cover_image: '/media/images/hero-lake.jpg',
      read_time_min: 5,
      featured: 0,
      views: 2340,
      claps: 196,
      published_at: '2026-11-26T08:00:00.000Z',
      excerpt: 'In drought-prone Solapur, every cubic metre of restored lake storage changes lives downstream.',
      content_md: `## Every Drop Counts in Solapur\n\nBy extracting compacted silt and clearing invasive weeds across 41 acres, **Dhongargaon Lake** now holds 290 million litres of monsoon rainwater.`,
    },
    {
      slug: 'nagvan-riverbank-afforestation-nagpur',
      project: 'nagvan-urban-forest',
      title: 'NagVan: Growing a Living Riverbank Shield in Nagpur',
      subtitle: 'Protecting Maharashtra’s river edges from erosion and sand mining with native afforestation.',
      category: 'Urban Forests',
      region_tag: '#BlueGreenMaharashtra',
      tags: ['Maharashtra', 'ForesTree', 'Wildlife'],
      author_name: 'Sneha Joshi',
      author_role: 'West India Correspondent',
      cover_image: '/media/images/volunteers-action.jpg',
      read_time_min: 5,
      featured: 0,
      views: 1960,
      claps: 164,
      published_at: '2026-11-18T08:00:00.000Z',
      excerpt: '14,500 native saplings are steadily anchoring Nagpur’s riverbank and drawing birds and butterflies back to the city.',
      content_md: `## A Green Wall Along the River\n\n**NagVan** pairs ecological restoration with citizen stewardship—building natural shade belts that safeguard both soil and wildlife corridors.`,
    },
    {
      slug: 'zundal-mansarovar-gandhinagar',
      project: 'zundal-mansarovar-lake',
      title: 'Zundal Mansarovar: Sculpting Water Architecture in Gandhinagar',
      subtitle: 'Turning an abandoned urban pit into a living blue-green lung in Gujarat.',
      category: 'Wetland Conservation',
      region_tag: '#BlueGreenGujarat',
      tags: ['Gujarat', 'Water', 'Waste'],
      author_name: 'Neha Patel',
      author_role: 'Gujarat Chapter Lead',
      cover_image: '/media/images/lake-restoration.jpg',
      read_time_min: 5,
      featured: 0,
      views: 2410,
      claps: 189,
      published_at: '2026-11-10T08:00:00.000Z',
      excerpt: 'Reed-bed bio-filters purify stormwater before it ever touches the lake basin.',
      content_md: `## Semi-Arid Innovation\n\nWith 215 million litres of structured storage and 3,800 native trees, **Zundal Mansarovar** anchors Gandhinagar’s monsoon resilience.`,
    },
    {
      slug: 'zundal-reed-bed-science-note',
      project: 'zundal-mansarovar-lake',
      title: 'Inside the Reed-Bed Bio-Filters Protecting Zundal Lake',
      subtitle: 'Nature-based filtration removes turbidity and urban runoff pollutants without chemicals.',
      category: 'Science',
      region_tag: '#BlueGreenGujarat',
      tags: ['Science', 'Gujarat', 'Water'],
      author_name: 'Neha Patel',
      author_role: 'Gujarat Chapter Lead',
      cover_image: '/media/images/hero-lake.jpg',
      read_time_min: 4,
      featured: 0,
      views: 1580,
      claps: 121,
      published_at: '2026-11-20T07:00:00.000Z',
      excerpt: 'Clean lakes begin at the stormwater inlet. Here is how gravel-reed beds filter city water naturally.',
      content_md: `## Letting Plants Filter the City\n\nConstructed wetland pockets trap coarse waste, settle fine silt, and absorb excess nutrients before stormwater reaches the main reservoir.`,
    },
    {
      slug: 'chakia-pond-gorakhpur-field-note',
      project: 'chakia-pond',
      title: 'Chakia Pond: Bringing BlueGreen Restoration to Eastern UP',
      subtitle: 'Highway runoff traps, radial de-silting, and neighborhood pride in Gorakhpur.',
      category: 'Pond Restoration',
      region_tag: '#BlueGreenUttarPradesh',
      tags: ['Uttar Pradesh', 'Waste', 'Water'],
      author_name: 'Ankit Verma',
      author_role: 'North Chapter Coordinator',
      cover_image: '/media/images/volunteers-action.jpg',
      read_time_min: 4,
      featured: 0,
      views: 1620,
      claps: 138,
      published_at: '2026-10-22T09:00:00.000Z',
      excerpt: 'Interceptor gravel drains protect Chakia Pond’s 92 million litre basin right beside Gorakhpur’s industrial belt.',
      content_md: `## Where Highways Meet Water\n\nCountering years of roadside runoff and waste dumping, **Chakia Pond** proves industrial corridors can still nurture thriving local wetlands.`,
    },
    {
      slug: 'chakia-pond-community-murals',
      project: 'chakia-pond',
      title: 'Painting Gorakhpur’s Birds & Frogs Along Chakia Pond',
      subtitle: 'Student volunteers turn perimeter concrete into vivid biodiversity education.',
      category: 'Volunteer',
      region_tag: '#BlueGreenUttarPradesh',
      tags: ['Volunteer', 'Wildlife', 'UP'],
      author_name: 'Ankit Verma',
      author_role: 'North Chapter Coordinator',
      cover_image: '/media/images/lake-restoration.jpg',
      read_time_min: 3,
      featured: 0,
      views: 1210,
      claps: 109,
      published_at: '2026-12-01T07:00:00.000Z',
      excerpt: 'Art builds civic memory—reminding every passerby that ponds are living wildlife habitats.',
      content_md: `## Art Meets Conservation\n\nWhen local students paint herons, lotuses, and turtles beside their neighborhood pond, dumping drops dramatically.`,
    },
  ];

  const insertPost = db.prepare(`
    INSERT INTO blog_posts
      (slug, title, subtitle, category, region_tag, project_id, tags_json, author_name, author_role, cover_image, read_time_min, excerpt, content_md, status, featured, views, claps, proof_hash, published_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Published', ?, ?, ?, ?, ?, ?, ?)
  `);
  const postIds: number[] = [];
  for (const post of blogPosts) {
    const b = appendLedgerBlock({
      eventType: 'BLOG_PUBLISHED',
      entityRef: `BLOG-${post.slug.toUpperCase()}`,
      title: `Field Story Published: ${post.title}`,
      timestamp: post.published_at,
      payload: {
        slug: post.slug,
        region_tag: post.region_tag,
        content_sha256: '0x' + crypto.createHash('sha256').update(post.content_md).digest('hex'),
      },
    });
    const res = insertPost.run(
      post.slug, post.title, post.subtitle, post.category, post.region_tag,
      projectIdBySlug.get(post.project) ?? null, JSON.stringify(post.tags),
      post.author_name, post.author_role, post.cover_image, post.read_time_min,
      post.excerpt, post.content_md, post.featured, post.views, post.claps, b.hash,
      post.published_at, now, now
    );
    postIds.push(Number(res.lastInsertRowid));
  }

  // 14. Seed Comments, Subscribers, Messages & Settings
  db.prepare(`INSERT INTO blog_comments (post_id, author_name, author_email, body, status, created_at) VALUES (?, ?, ?, ?, 'Approved', ?)`)
    .run(postIds[0], 'Suresh Venkatesh', 'suresh@example.org', 'Visited Sirukalathur last Sunday — incredible bird activity around the nesting islands!', now);
  db.prepare(`INSERT INTO blog_comments (post_id, author_name, author_email, body, status, created_at) VALUES (?, ?, ?, ?, 'Approved', ?)`)
    .run(postIds[2], 'Naveen Rao', 'naveen@example.org', 'Hulikunte Kere & Vana is a blueprint every district in Karnataka should adopt.', now);

  db.prepare(`INSERT INTO subscribers (email, source, created_at) VALUES (?, 'web', ?)`).run('volunteer@example.org', now);
  db.prepare(`INSERT INTO subscribers (email, source, created_at) VALUES (?, 'blog', ?)`).run('reader@efiblog.org', now);

  db.prepare(`INSERT INTO contact_messages (name, email, subject, city, inquiry_type, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'Open', ?)`)
    .run('Nikhil Bansal', 'nikhil@example.org', 'Pan-India Lake Restoration Partnership', 'Bengaluru', 'CSR Partnership', 'Looking to collaborate across Karnataka, Maharashtra, and Tamil Nadu in FY27.', now);

  const insertSetting = db.prepare(`INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)`);
  for (const [k, v] of [
    ['hero_headline', 'India’s Water, Waste & Wildlife — Restored Together.'],
    ['hero_subheadline', 'A pan-India volunteer-driven movement reviving freshwater lakes, creating native urban forests, and protecting biodiversity across 16+ states & 39+ districts.'],
    ['announcement_banner', 'Pan-India Weekend RSVP Drives Open — Chennai · Tumakuru · Nagpur · Gandhinagar · Gorakhpur'],
    ['chain_network_label', 'EFI BlueGreen Transparency Ledger (SHA-256 Verified)'],
    ['contact_email', 'admin@indiaenvironment.org'],
    ['founder_email', 'arun@indiaenvironment.org'],
    ['contact_phone', '+91 99402 03871 / +91 73580 61118'],
    ['hq_address', '21/11, Arundale Beach Road, Valmiki Nagar, Kalakshetra Colony, Besant Nagar, Chennai – 600090'],
    ['youtube_channel_url', 'https://www.youtube.com/@EFI'],
    ['web_url', 'http://localhost:5173'],
    ['blog_url', 'http://localhost:5174'],
    ['admin_url', 'http://localhost:5175'],
  ]) {
    insertSetting.run(k, v, now);
  }

  return { seeded: true, message: 'EFI Pan-India database (16 states, 39 districts, 14 projects, 10 linked blogs, slides & videos) seeded!' };
}

const isMain = /seed\.(ts|js)$/.test(process.argv[1]?.replace(/\\/g, '/') || '');
if (isMain) {
  const force = process.argv.includes('--force');
  console.log(seedDatabase(force).message);
}
