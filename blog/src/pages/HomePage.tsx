import { useEffect, useState, useMemo, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Clock, Eye, Heart, CheckCircle2, ArrowRight } from 'lucide-react';
import { apiGet, apiPost, formatDate, mediaUrl, shortHash } from '../lib/api';
import type { BlogPost, BlogTaxonomy } from '../types';

export function HomePage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [taxonomy, setTaxonomy] = useState<BlogTaxonomy>({ categories: [], regions: [] });
  const [category, setCategory] = useState('All');
  const [region, setRegion] = useState('All');
  const [search, setSearch] = useState('');
  const [subEmail, setSubEmail] = useState('');
  const [subDone, setSubDone] = useState(false);

  useEffect(() => {
    Promise.all([
      apiGet<BlogPost[]>('/blog/posts?limit=50'),
      apiGet<BlogTaxonomy>('/blog/categories'),
    ])
      .then(([p, t]) => {
        setPosts(p);
        setTaxonomy(t);
      })
      .catch(console.error);
  }, []);

  const featured = posts.find((p) => p.featured === 1) || posts[0] || null;

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (region !== 'All' && p.region_tag !== region) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.region_tag.toLowerCase().includes(q) ||
          p.author_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [posts, category, region, search]);

  const listPosts =
    category === 'All' && region === 'All' && !search.trim() && featured
      ? filtered.filter((p) => p.id !== featured.id)
      : filtered;

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/subscribe', { email: subEmail, source: 'blog' });
      setSubDone(true);
      setSubEmail('');
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      {/* Editorial Intro */}
      <div className="mb-10 flex flex-col justify-between gap-6 border-b pb-10 md:flex-row md:items-end" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            <ShieldCheck className="h-3.5 w-3.5" /> Provenance-Verified Conservation Journalism
          </div>
          <h1
            className="mt-3 text-5xl leading-[1.03] sm:text-7xl"
            style={{ fontFamily: 'var(--font-serif-display)' }}
          >
            Stories from India’s Living <em className="italic">Water Bodies</em>
          </h1>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lakes, authors, tags…"
            className="w-full rounded-full border py-2.5 pl-10 pr-4 text-sm outline-none"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          />
        </div>
      </div>

      {/* Featured Cover Story */}
      {featured && category === 'All' && region === 'All' && !search.trim() && (
        <Link
          to={`/post/${featured.slug}`}
          className="journal-card group mb-14 grid overflow-hidden rounded-[2rem] transition hover:opacity-[0.98] lg:grid-cols-12"
        >
          <div className="relative aspect-[16/10] overflow-hidden lg:col-span-7 lg:aspect-auto">
            <img
              src={mediaUrl(featured.cover_image)}
              alt={featured.title}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          </div>
          <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded-full px-2.5 py-0.5 font-medium" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                  Featured Dispatch
                </span>
                <span style={{ color: 'var(--text-muted)' }}>{featured.region_tag}</span>
              </div>
              <h2
                className="mt-4 text-3xl leading-[1.12] sm:text-4xl"
                style={{ fontFamily: 'var(--font-serif-display)' }}
              >
                {featured.title}
              </h2>
              <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {featured.subtitle}
              </p>
            </div>

            <div className="mt-8 space-y-4">
              <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>
                  <strong style={{ color: 'var(--text)' }}>{featured.author_name}</strong> · {formatDate(featured.published_at)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {featured.read_time_min} min
                </span>
              </div>
              <div
                className="flex items-center justify-between rounded-xl px-3.5 py-2 font-mono text-[11px]"
                style={{ background: 'var(--surface-muted)', color: 'var(--text-muted)' }}
              >
                <span className="inline-flex items-center gap-1" style={{ color: 'var(--accent)' }}>
                  <ShieldCheck className="h-3.5 w-3.5" /> Hash Verified
                </span>
                <span>{shortHash(featured.proof_hash)}</span>
              </div>
            </div>
          </div>
        </Link>
      )}

      {/* Filter Pills */}
      <div className="mb-8 space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { setCategory('All'); setRegion('All'); }}
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition"
            style={{
              background: category === 'All' ? 'var(--accent)' : 'var(--surface)',
              color: category === 'All' ? '#041216' : 'var(--text)',
              border: '1px solid var(--border)',
            }}
          >
            All Stories ({posts.length})
          </button>
          {taxonomy.categories.map((c) => (
            <button
              key={c.category}
              onClick={() => setCategory(c.category)}
              className="rounded-full px-3.5 py-1.5 text-xs font-medium transition"
              style={{
                background: category === c.category ? 'var(--accent)' : 'var(--surface)',
                color: category === c.category ? '#041216' : 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              {c.category} ({c.count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {taxonomy.regions.map((r) => (
            <button
              key={r.region_tag}
              onClick={() => setRegion(region === r.region_tag ? 'All' : r.region_tag)}
              className="rounded-full px-2.5 py-1 font-mono text-[11px] transition"
              style={{
                background: region === r.region_tag ? 'var(--accent-soft)' : 'transparent',
                color: region === r.region_tag ? 'var(--accent)' : 'var(--text-muted)',
                border: '1px solid var(--border)',
              }}
            >
              {r.region_tag}
            </button>
          ))}
        </div>
      </div>

      {/* Article Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {listPosts.map((post) => (
          <Link
            key={post.id}
            to={`/post/${post.slug}`}
            className="journal-card group flex flex-col overflow-hidden rounded-3xl transition hover:-translate-y-0.5"
          >
            <div className="aspect-[16/10] overflow-hidden">
              <img
                src={mediaUrl(post.cover_image)}
                alt={post.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span style={{ color: 'var(--accent)' }}>{post.region_tag}</span>
                <span style={{ color: 'var(--text-muted)' }}>{post.category}</span>
              </div>
              <h3
                className="mt-2.5 text-2xl leading-snug"
                style={{ fontFamily: 'var(--font-serif-display)' }}
              >
                {post.title}
              </h3>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {post.excerpt}
              </p>
              <div
                className="mt-auto flex items-center justify-between border-t pt-4 mt-5 text-[11px]"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                <span>{post.author_name}</span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {post.views}</span>
                  <span className="inline-flex items-center gap-1"><Heart className="h-3 w-3" /> {post.claps}</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Newsletter Banner */}
      <div className="journal-card mt-16 rounded-[2rem] p-8 sm:p-12">
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              Weekly Field Dispatch
            </p>
            <h2 className="mt-2 text-4xl" style={{ fontFamily: 'var(--font-serif-display)' }}>
              Follow India’s lakes back to life.
            </h2>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              Receive newly restored pond reports, hydrology explainers, and #BlueGreen weekend photo-essays.
            </p>
          </div>
          <div className="md:col-span-5">
            {subDone ? (
              <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--accent)' }}>
                <CheckCircle2 className="h-5 w-5" /> Subscribed! Watch your inbox for our next field note.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  required
                  type="email"
                  value={subEmail}
                  onChange={(e) => setSubEmail(e.target.value)}
                  placeholder="reader@domain.org"
                  className="flex-1 rounded-full border px-4 py-2.5 text-sm outline-none"
                  style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)', color: 'var(--text)' }}
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full px-5 py-2.5 text-sm font-semibold"
                  style={{ background: 'var(--accent)', color: '#031016' }}
                >
                  Join <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
