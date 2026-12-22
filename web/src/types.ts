export interface Project {
  id: number;
  slug: string;
  title: string;
  category: string;
  state: string;
  district: string;
  city: string;
  chapter: string;
  status: 'Ongoing' | 'Completed' | 'Planned';
  partner: string;
  area_acres: number;
  silt_removed_tons: number;
  capacity_liters: number;
  trees_planted: number;
  biodiversity_index: number;
  latitude: number;
  longitude: number;
  year_started: number;
  year_completed: number | null;
  image_url: string;
  summary: string;
  scientific_method: string;
  ledger_hash: string | null;
  featured: number;
  stories?: BlogPostSummary[];
  ledgerProof?: LedgerBlock | null;
  relatedEvents?: VolunteerEvent[];
  relatedStories?: BlogPostSummary[];
  relatedVideos?: YoutubeStory[];
  slides?: BeforeAfterSlide[];
}

export interface DistrictStat {
  id: number;
  state_name: string;
  district_name: string;
  water_bodies_restored: number;
  urban_forests_created: number;
  ongoing_projects: number;
  trees_planted: number;
  notes: string;
  updated_at: string;
}

export interface StateRegion {
  id: number;
  name: string;
  code: string;
  zone: string;
  lat: number;
  lng: number;
  summary: string;
  chapter_tag: string;
  water_bodies_restored: number;
  urban_forests_created: number;
  ongoing_projects: number;
  trees_planted: number;
  district_count: number;
  districts: DistrictStat[];
  projects: Project[];
}

export interface GeoSummary {
  nation: {
    water_bodies_restored: number;
    urban_forests_created: number;
    ongoing_projects: number;
    trees_planted: number;
    states_covered: number;
    districts_covered: number;
  };
  states: StateRegion[];
  districts: DistrictStat[];
}

export interface BeforeAfterSlide {
  id: number;
  title: string;
  project_id: number | null;
  project_title?: string | null;
  project_slug?: string | null;
  location: string;
  state: string;
  district: string;
  before_image_url: string;
  after_image_url: string;
  before_label: string;
  after_label: string;
  before_metric: string;
  after_metric: string;
  caption: string;
}

export interface YoutubeStory {
  id: number;
  title: string;
  youtube_url: string;
  youtube_id: string | null;
  state: string;
  district: string;
  project_id: number | null;
  project_title?: string | null;
  category: string;
  thumbnail_url: string;
  duration_label: string;
  description: string;
  featured: number;
}

export interface Program {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  description: string;
  schedule: string;
  impact_metric: string;
  icon: string;
  image_url: string;
}

export interface VolunteerEvent {
  id: number;
  slug: string;
  title: string;
  program_name?: string;
  project_title?: string;
  project_slug?: string;
  city: string;
  state: string;
  venue: string;
  date_iso: string;
  start_time: string;
  end_time: string;
  capacity: number;
  registered_count: number;
  badge_tier: string;
  status: string;
  description: string;
  image_url: string;
  lead_name: string;
}

export interface BlogPostSummary {
  id: number;
  slug: string;
  title: string;
  subtitle?: string;
  category: string;
  region_tag: string;
  cover_image: string;
  read_time_min: number;
  excerpt: string;
  author_name?: string;
  published_at: string;
  proof_hash?: string;
}

export interface LedgerBlock {
  id: number;
  block_index: number;
  timestamp: string;
  event_type: string;
  entity_ref: string;
  title: string;
  payload_json: string;
  payload?: Record<string, unknown>;
  prev_hash: string;
  hash: string;
  network_label: string;
}

export interface LedgerIntegrity {
  valid: boolean;
  totalBlocks: number;
  verifiedAt: string;
  networkLabel: string;
  tipHash: string | null;
  brokenAtBlock: number | null;
  reason: string | null;
}

export interface SoulboundBadge {
  id?: number;
  token_id: string;
  holder_name: string;
  holder_email?: string;
  wallet_address: string;
  badge_name: string;
  tier: string;
  project_id?: number | null;
  project_title?: string | null;
  hours_verified?: number;
  issued_at: string;
  tx_hash: string;
  status: string;
  block_index?: number;
}

export interface OverviewStats {
  waterBodiesRestored: number;
  urbanForestsCreated: number;
  ongoingProjectsTotal: number;
  treesPlantedNational: number;
  statesCovered: number;
  districtsCovered: number;
  projects: {
    active_records: number;
    completed_projects: number;
    ongoing_projects: number;
    total_area_acres: number;
    total_silt_tons: number;
    total_capacity_liters: number;
    total_trees_planted: number;
  };
  publishedStories: number;
  youtubeStories: number;
  upcomingEvents: number;
  beforeAfterSlides: number;
  ledger: LedgerIntegrity;
}
