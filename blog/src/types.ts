export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  region_tag: string;
  tags: string[];
  author_name: string;
  author_role: string;
  cover_image: string;
  read_time_min: number;
  excerpt: string;
  content_md?: string;
  status: string;
  featured: number;
  views: number;
  claps: number;
  proof_hash: string | null;
  published_at: string;
  comments?: BlogComment[];
  ledgerProof?: {
    block_index: number;
    timestamp: string;
    hash: string;
    prev_hash: string;
    network_label: string;
  } | null;
  related?: BlogPost[];
}

export interface BlogComment {
  id: number;
  author_name: string;
  wallet_address: string | null;
  body: string;
  created_at: string;
}

export interface BlogTaxonomy {
  categories: Array<{ category: string; count: number }>;
  regions: Array<{ region_tag: string; count: number }>;
}
