import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { apiGet, formatDate, mediaUrl } from '../lib/api';
import type { BlogPost } from '../types';

export function RegionsPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    apiGet<BlogPost[]>('/blog/posts?limit=50').then(setPosts).catch(console.error);
  }, []);

  const grouped = posts.reduce<Record<string, BlogPost[]>>((acc, p) => {
    (acc[p.region_tag] ||= []).push(p);
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <p className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
        Chapter Archive
      </p>
      <h1 className="mt-2 text-5xl sm:text-6xl" style={{ fontFamily: 'var(--font-serif-display)' }}>
        #BlueGreen Regional Dispatches
      </h1>

      <div className="mt-12 space-y-12">
        {Object.entries(grouped).map(([tag, items]) => (
          <section key={tag}>
            <h2 className="mb-4 flex items-center gap-2 font-mono text-lg font-semibold" style={{ color: 'var(--accent)' }}>
              <MapPin className="h-4 w-4" /> {tag} ({items.length})
            </h2>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => (
                <Link key={p.id} to={`/post/${p.slug}`} className="journal-card overflow-hidden rounded-2xl">
                  <img src={mediaUrl(p.cover_image)} alt={p.title} className="h-40 w-full object-cover" />
                  <div className="p-5">
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {p.category} · {formatDate(p.published_at)}
                    </div>
                    <div className="mt-1 text-xl leading-snug" style={{ fontFamily: 'var(--font-serif-display)' }}>
                      {p.title}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
