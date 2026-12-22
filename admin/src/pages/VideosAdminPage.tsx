import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, Youtube, X } from 'lucide-react';
import { api, mediaUrl } from '../lib/api';

interface VideoRow {
  id: number;
  title: string;
  youtube_url: string;
  youtube_id: string | null;
  state: string;
  district: string;
  category: string;
  thumbnail_url: string;
  duration_label: string;
  description: string;
}

const init = {
  title: '',
  youtube_url: '',
  state: 'Tamil Nadu',
  district: '',
  category: 'Lake Night Show',
  duration_label: '05:00',
  description: '',
  featured: false,
};

export function VideosAdminPage() {
  const [rows, setRows] = useState<VideoRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(init);
  const [error, setError] = useState('');

  const load = () => api.get<VideoRow[]>('/admin/videos').then(setRows).catch(console.error);
  useEffect(() => { load(); }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/videos', form);
      setOpen(false);
      setForm(init);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save video');
    }
  };

  const remove = async (id: number) => {
    if (!confirm('Remove this YouTube story?')) return;
    await api.del(`/admin/videos/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">YouTube Restoration Stories</h1>
          <p className="text-xs text-[#4e6b71]">Paste any exact YouTube watch/shorts URL to embed a live player & thumbnail automatically.</p>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500">
          <Plus className="h-4 w-4" /> Add YouTube Story
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((v) => (
          <div key={v.id} className="panel overflow-hidden rounded-2xl">
            <img src={mediaUrl(v.thumbnail_url || '/media/images/hero-lake.jpg')} alt={v.title} className="h-40 w-full object-cover" />
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-rose-700"><Youtube className="h-3.5 w-3.5" /> {v.category}</span>
                  <h3 className="mt-1 font-bold text-[#0c2329] text-sm">{v.title}</h3>
                  <p className="text-[11px] text-[#527076]">{v.state} {v.district ? `· ${v.district}` : ''} {v.youtube_id ? '· Embedded ✓' : '· External link'}</p>
                </div>
                <button onClick={() => remove(v.id)} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="panel w-full max-w-lg rounded-3xl p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0c2329]">Add YouTube Story</h2>
              <button onClick={() => setOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <input required placeholder="Story Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
              <input required type="url" placeholder="https://www.youtube.com/watch?v=..." value={form.youtube_url} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} className="input-dark font-mono text-xs" />
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-dark" />
                <input placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="input-dark" />
                <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-dark" />
                <input placeholder="Duration (e.g., 05:20)" value={form.duration_label} onChange={(e) => setForm({ ...form, duration_label: e.target.value })} className="input-dark" />
              </div>
              <textarea rows={2} placeholder="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-dark" />
              <label className="inline-flex items-center gap-2 text-xs text-[#39555b]">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Feature first
              </label>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <button type="submit" className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-500">Save Video Story</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
