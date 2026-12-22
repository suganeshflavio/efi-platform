import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, PlayCircle } from 'lucide-react';
import { apiGet, mediaUrl } from '../lib/api';
import type { BlogPost } from '../types';

export function HydrostanPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    apiGet<BlogPost[]>('/blog/posts?limit=50').then(setPosts).catch(console.error);
  }, []);

  const filmStories = posts.filter((p) => p.category === 'Hydrostan' || p.category === 'Beach Cleanup' || p.featured === 1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
        <Film className="h-4 w-4" /> Environmental Film Association × EFI
      </div>
      <h1 className="mt-2 text-5xl sm:text-6xl" style={{ fontFamily: 'var(--font-serif-display)' }}>
        Hydrostan Visual Dispatches
      </h1>
      <p className="mt-3 max-w-2xl text-base" style={{ color: 'var(--text-muted)' }}>
        Open-access water documentaries, oral histories of disappearing lakes, and weekend citizen cinematography from across India.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {filmStories.map((p) => (
          <Link key={p.id} to={`/post/${p.slug}`} className="journal-card group overflow-hidden rounded-3xl">
            <div className="relative aspect-video overflow-hidden">
              <img src={mediaUrl(p.cover_image)} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                <PlayCircle className="h-14 w-14 text-white/90 drop-shadow-lg transition group-hover:scale-110" />
              </div>
              <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 font-mono text-[10px] text-teal-200">
                {p.region_tag} · {p.read_time_min} min dispatch
              </span>
            </div>
            <div className="p-6">
              <h3 className="text-2xl leading-snug" style={{ fontFamily: 'var(--font-serif-display)' }}>
                {p.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>{p.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
