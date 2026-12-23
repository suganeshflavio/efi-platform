const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) || '').replace(/\/+$/, '');

export const BLOG_URL = ((import.meta.env.VITE_BLOG_URL as string | undefined) || 'https://efi-blog.vercel.app').replace(/\/+$/, '');
export const ADMIN_URL = ((import.meta.env.VITE_ADMIN_URL as string | undefined) || 'https://efi-admin.vercel.app').replace(/\/+$/, '');

export function mediaUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${API_BASE}${path.startsWith('/') ? path : '/' + path}`;
}

export async function apiGet<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${API_BASE}/api${endpoint}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function apiPost<T>(endpoint: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}/api${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function shortHash(hash: string | null | undefined, head = 8, tail = 6): string {
  if (!hash) return '—';
  if (hash.length <= head + tail + 3) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatLitres(litres: number): string {
  if (litres >= 1e9) return `${(litres / 1e9).toFixed(2)}B L`;
  if (litres >= 1e6) return `${(litres / 1e6).toFixed(0)}M L`;
  if (litres >= 1e3) return `${(litres / 1e3).toFixed(0)}K L`;
  return `${litres} L`;
}
