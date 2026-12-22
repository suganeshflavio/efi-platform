import { useEffect, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import { Plus, Pencil, Trash2, Upload, ShieldCheck, MessageSquare, X } from 'lucide-react';
import { api, shortHash, uploadImageFile } from '../lib/api';

interface ProjectOpt { id: number; title: string; state: string; }
interface PostRow {
  id: number;
  title: string;
  subtitle: string;
  category: string;
  region_tag: string;
  project_id: number | null;
  project_title?: string | null;
  tags: string[];
  author_name: string;
  author_role: string;
  cover_image: string;
  read_time_min: number;
  excerpt: string;
  content_md: string;
  status: 'Published' | 'Draft' | 'Archived';
  featured: number;
  views: number;
  claps: number;
  proof_hash: string | null;
}

const emptyPost = {
  title: '', subtitle: '', category: 'Lake Restoration', region_tag: '#BlueGreenIndia',
  project_id: '' as string | number, tagsText: 'Water, Wildlife', author_name: 'Meera Sundaram',
  author_role: 'Managing Editor, Search for Water!', cover_image: '/media/images/lake-restoration.jpg',
  read_time_min: 5, excerpt: '', content_md: '## Field Report\n\nWrite your story in **Markdown**.',
  status: 'Published' as 'Published' | 'Draft' | 'Archived', featured: false,
};

export function BlogAdminPage() {
  const [tab, setTab] = useState<'posts' | 'comments'>('posts');
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [comments, setComments] = useState<Array<{ id: number; post_title: string; author_name: string; body: string; status: string }>>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyPost);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    api.get<PostRow[]>('/admin/blog/posts').then(setPosts).catch(console.error);
    api.get<ProjectOpt[]>('/admin/projects').then(setProjects).catch(console.error);
    api.get<Array<{ id: number; post_title: string; author_name: string; body: string; status: string }>>('/admin/blog/comments').then(setComments).catch(console.error);
  };
  useEffect(() => { load(); }, []);

  const openEdit = (p: PostRow) => {
    setEditingId(p.id);
    setForm({
      title: p.title, subtitle: p.subtitle, category: p.category, region_tag: p.region_tag,
      project_id: p.project_id ?? '', tagsText: (p.tags || []).join(', '), author_name: p.author_name,
      author_role: p.author_role, cover_image: p.cover_image, read_time_min: p.read_time_min,
      excerpt: p.excerpt, content_md: p.content_md, status: p.status, featured: p.featured === 1,
    });
    setOpen(true);
  };

  const handleUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try { const url = await uploadImageFile(file); setForm((f) => ({ ...f, cover_image: url })); }
    catch (e) { setError(e instanceof Error ? e.message : 'Upload failed'); }
    finally { setUploading(false); }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = {
      title: form.title, subtitle: form.subtitle, category: form.category, region_tag: form.region_tag,
      project_id: form.project_id ? Number(form.project_id) : null,
      tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      author_name: form.author_name, author_role: form.author_role, cover_image: form.cover_image,
      read_time_min: Number(form.read_time_min), excerpt: form.excerpt, content_md: form.content_md,
      status: form.status, featured: form.featured,
    };
    try {
      if (editingId) await api.put(`/admin/blog/posts/${editingId}`, payload);
      else await api.post('/admin/blog/posts', payload);
      setOpen(false); load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">Blog CMS (efiblog.org)</h1>
          <p className="text-xs text-[#4e6b71]">Attach multiple stories to any project so they appear directly under it on the main site.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab('posts')} className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${tab === 'posts' ? 'bg-teal-700 text-white' : 'bg-white text-[#39555b] ring-1 ring-slate-200'}`}>Stories ({posts.length})</button>
          <button onClick={() => setTab('comments')} className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold ${tab === 'comments' ? 'bg-teal-700 text-white' : 'bg-white text-[#39555b] ring-1 ring-slate-200'}`}><MessageSquare className="h-3.5 w-3.5" /> Comments</button>
          <button onClick={() => { setEditingId(null); setForm(emptyPost); setOpen(true); }} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white"><Plus className="h-4 w-4" /> Write Story</button>
        </div>
      </div>

      {tab === 'posts' ? (
        <div className="panel overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-teal-900/10 bg-[#f2f8f6] font-mono text-[10px] uppercase text-[#4e6b71]">
                <tr><th className="px-4 py-3">Story</th><th className="px-4 py-3">Linked Project</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Hash</th><th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-teal-900/10">
                {posts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#f6fbf9]">
                    <td className="px-4 py-3"><div className="font-bold text-[#0c2329]">{p.title}</div><div className="font-mono text-[10px] text-sky-700">{p.region_tag} · {p.category}</div></td>
                    <td className="px-4 py-3 text-[#39555b]">{p.project_title || 'General'}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.status === 'Published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{p.status}</span></td>
                    <td className="px-4 py-3 font-mono text-[10px] text-emerald-700">{p.proof_hash ? <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> {shortHash(p.proof_hash)}</span> : 'Draft'}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(p)} className="mr-2 rounded-lg p-1.5 text-slate-500 hover:bg-teal-50"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={async () => { if (confirm('Delete story?')) { await api.del(`/admin/blog/posts/${p.id}`); load(); } }} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
              <div><div className="text-xs text-[#4e6b71]"><strong className="text-[#0c2329]">{c.author_name}</strong> on {c.post_title}</div><p className="mt-1 text-sm text-[#39555b]">{c.body}</p></div>
              <button onClick={async () => { await api.del(`/admin/blog/comments/${c.id}`); load(); }} className="rounded-lg bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">Delete</button>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="panel flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-teal-900/10 px-6 py-4">
              <h2 className="font-display text-lg font-bold text-[#0c2329]">{editingId ? 'Edit Story' : 'Write New Field Story'}</h2>
              <button onClick={() => setOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={save} className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="grid gap-3 md:grid-cols-2">
                <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark md:col-span-2" />
                <input required placeholder="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-dark md:col-span-2" />
                <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="input-dark">
                  <option value="">No specific project link</option>
                  {projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.title} ({pr.state})</option>)}
                </select>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-dark">
                  <option>Lake Restoration</option><option>Pond Restoration</option><option>Urban Forests</option><option>Wetland Conservation</option><option>Wildlife</option><option>Beach Cleanup</option><option>Science</option><option>Volunteer</option>
                </select>
                <input required placeholder="#BlueGreenRegion" value={form.region_tag} onChange={(e) => setForm({ ...form, region_tag: e.target.value })} className="input-dark font-mono text-xs" />
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'Published' | 'Draft' | 'Archived' })} className="input-dark">
                  <option value="Published">Published</option><option value="Draft">Draft</option><option value="Archived">Archived</option>
                </select>
                <div className="flex gap-2 md:col-span-2">
                  <input placeholder="Cover URL" value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} className="input-dark flex-1 font-mono text-xs" />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 ring-1 ring-sky-200">
                    <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : 'Upload'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
                  </label>
                </div>
                <textarea required rows={2} placeholder="Short excerpt" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="input-dark md:col-span-2" />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <textarea required rows={10} value={form.content_md} onChange={(e) => setForm({ ...form, content_md: e.target.value })} className="input-dark font-mono text-xs" />
                <div className="md-preview h-[220px] overflow-y-auto rounded-xl border border-teal-900/10 bg-[#f9fcfb] p-4 text-sm">
                  <ReactMarkdown>{form.content_md}</ReactMarkdown>
                </div>
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">Cancel</button>
                <button type="submit" className="rounded-xl bg-sky-700 px-5 py-2 text-xs font-bold text-white">Save Story</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
