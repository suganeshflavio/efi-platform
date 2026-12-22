import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  ArrowLeft,
  Clock,
  Eye,
  Heart,
  ShieldCheck,
  Share2,
  Check,
  MessageSquare,
  X,
} from 'lucide-react';
import { apiGet, apiPost, formatDate, mediaUrl, shortHash } from '../lib/api';
import type { BlogPost, BlogComment } from '../types';

export function PostDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [claps, setClaps] = useState(0);
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cBody, setCBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiGet<BlogPost>(`/blog/posts/${slug}`)
      .then((p) => {
        setPost(p);
        setClaps(p.claps);
        setComments(p.comments || []);
      })
      .catch(console.error);
  }, [slug]);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const clap = async () => {
    if (!slug) return;
    try {
      const res = await apiPost<{ claps: number }>(`/blog/posts/${slug}/clap`, { count: 1 });
      setClaps(res.claps);
    } catch {
      // ignore
    }
  };

  const share = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setSubmitting(true);
    try {
      const created = await apiPost<BlogComment>(`/blog/posts/${slug}/comments`, {
        author_name: cName,
        author_email: cEmail,
        body: cBody,
      });
      setComments((prev) => [created, ...prev]);
      setCName('');
      setCEmail('');
      setCBody('');
    } finally {
      setSubmitting(false);
    }
  };

  if (!post) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-sm opacity-60">Loading field dispatch…</div>;
  }

  return (
    <>
      {/* Reading Progress Bar */}
      <div
        className="fixed left-0 top-[72px] z-40 h-0.5 transition-all duration-100"
        style={{ width: `${progress}%`, background: 'var(--accent)' }}
      />

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm opacity-70 hover:opacity-100">
          <ArrowLeft className="h-4 w-4" /> All Field Dispatches
        </Link>

        <header className="mt-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded-full px-3 py-1" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              {post.category}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>{post.region_tag}</span>
            <span style={{ color: 'var(--text-muted)' }}>· {formatDate(post.published_at)}</span>
          </div>

          <h1
            className="text-4xl leading-[1.08] sm:text-6xl"
            style={{ fontFamily: 'var(--font-serif-display)' }}
          >
            {post.title}
          </h1>
          <p className="text-lg leading-relaxed sm:text-xl" style={{ color: 'var(--text-muted)' }}>
            {post.subtitle}
          </p>

          <div
            className="flex flex-wrap items-center justify-between gap-4 border-y py-4 text-xs"
            style={{ borderColor: 'var(--border)' }}
          >
            <div>
              <div className="font-semibold">{post.author_name}</div>
              <div style={{ color: 'var(--text-muted)' }}>{post.author_role}</div>
            </div>
            <div className="flex flex-wrap items-center gap-3" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {post.read_time_min} min read</span>
              <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {post.views}</span>
              <button
                onClick={() => setProofOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition hover:opacity-90"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Provenance Proof
              </button>
            </div>
          </div>
        </header>

        <figure className="my-10 overflow-hidden rounded-3xl border" style={{ borderColor: 'var(--border)' }}>
          <img src={mediaUrl(post.cover_image)} alt={post.title} className="max-h-[500px] w-full object-cover" />
        </figure>

        {/* Safe Markdown Prose */}
        <div className="editorial-prose mx-auto max-w-[70ch]">
          <ReactMarkdown>{post.content_md || ''}</ReactMarkdown>
        </div>

        {/* Action Bar */}
        <div
          className="mx-auto mt-12 flex max-w-[70ch] flex-wrap items-center justify-between gap-4 border-y py-5"
          style={{ borderColor: 'var(--border)' }}
        >
          <button
            onClick={clap}
            className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition active:scale-95"
            style={{ borderColor: 'var(--accent)', color: 'var(--accent)', background: 'var(--accent-soft)' }}
          >
            <Heart className="h-4 w-4" /> Endorse Story · {claps}
          </button>
          <div className="flex gap-2">
            <button
              onClick={share}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border)' }}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? 'Link Copied' : 'Share'}
            </button>
          </div>
        </div>

        {/* Comments */}
        <section className="mx-auto mt-14 max-w-[70ch] space-y-6">
          <h2 className="flex items-center gap-2 text-3xl" style={{ fontFamily: 'var(--font-serif-display)' }}>
            <MessageSquare className="h-6 w-6" style={{ color: 'var(--accent)' }} /> Field Responses ({comments.length})
          </h2>

          <form onSubmit={submitComment} className="journal-card space-y-3 rounded-2xl p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Your Name"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                className="rounded-xl border px-3.5 py-2 text-sm outline-none"
                style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)', color: 'var(--text)' }}
              />
              <input
                type="email"
                placeholder="Email (optional, kept private)"
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                className="rounded-xl border px-3.5 py-2 text-sm outline-none"
                style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)', color: 'var(--text)' }}
              />
            </div>
            <textarea
              required
              rows={3}
              placeholder="Share a field observation, memory of this lake, or question…"
              value={cBody}
              onChange={(e) => setCBody(e.target.value)}
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
              style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)', color: 'var(--text)' }}
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full px-5 py-2 text-xs font-semibold"
              style={{ background: 'var(--accent)', color: '#031016' }}
            >
              {submitting ? 'Posting…' : 'Post Response'}
            </button>
          </form>

          <div className="space-y-3">
            {comments.map((c) => (
              <div key={c.id} className="journal-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {c.author_name}{' '}
                    {c.wallet_address && (
                      <span className="ml-1 font-mono text-[10px] opacity-60">{c.wallet_address}</span>
                    )}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>{formatDate(c.created_at)}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {c.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Related */}
        {post.related && post.related.length > 0 && (
          <section className="mt-16 border-t pt-10" style={{ borderColor: 'var(--border)' }}>
            <h3 className="mb-6 text-3xl" style={{ fontFamily: 'var(--font-serif-display)' }}>
              Continue Reading
            </h3>
            <div className="grid gap-6 md:grid-cols-3">
              {post.related.map((r) => (
                <Link key={r.id} to={`/post/${r.slug}`} className="journal-card overflow-hidden rounded-2xl">
                  <img src={mediaUrl(r.cover_image)} alt={r.title} className="h-36 w-full object-cover" />
                  <div className="p-4">
                    <div className="font-mono text-[10px]" style={{ color: 'var(--accent)' }}>{r.region_tag}</div>
                    <div className="mt-1 font-semibold leading-snug">{r.title}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>

      {/* Web3 Provenance Modal */}
      {proofOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="journal-card relative w-full max-w-lg rounded-3xl p-6 sm:p-8">
            <button onClick={() => setProofOpen(false)} className="absolute right-5 top-5 opacity-70 hover:opacity-100">
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 font-mono text-xs uppercase" style={{ color: 'var(--accent)' }}>
              <ShieldCheck className="h-4 w-4" /> Web3 Content Provenance Certificate
            </div>
            <h3 className="mt-2 text-2xl" style={{ fontFamily: 'var(--font-serif-display)' }}>{post.title}</h3>
            <div className="mt-5 space-y-3 rounded-2xl p-4 font-mono text-xs" style={{ background: 'var(--surface-muted)' }}>
              <div className="flex justify-between">
                <span className="opacity-60">Ledger Block</span>
                <span>#{post.ledgerProof?.block_index ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-60">Previous Hash</span>
                <span>{shortHash(post.ledgerProof?.prev_hash)}</span>
              </div>
              <div>
                <div className="opacity-60">Block Proof Hash</div>
                <div className="mt-1 break-all" style={{ color: 'var(--accent)' }}>{post.proof_hash || 'Pending'}</div>
              </div>
              <div className="text-[10px] opacity-60">
                {post.ledgerProof?.network_label || 'EFI BlueGreen Ledger (SHA-256 Hash-Chained)'}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
