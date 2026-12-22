import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, Upload, X, Image as ImageIcon } from 'lucide-react';
import { api, mediaUrl, uploadImageFile } from '../lib/api';

interface SlideRow {
  id: number;
  title: string;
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
  sort_order: number;
  active: number;
}

const init = {
  title: '',
  location: '',
  state: 'Tamil Nadu',
  district: '',
  before_image_url: '',
  after_image_url: '',
  before_label: 'Before Restoration',
  after_label: 'After Restoration',
  before_metric: '',
  after_metric: '',
  caption: '',
  sort_order: 1,
  active: true,
};

export function BeforeAfterAdminPage() {
  const [rows, setRows] = useState<SlideRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(init);
  const [uploading, setUploading] = useState<'before' | 'after' | null>(null);
  const [error, setError] = useState('');

  const load = () => api.get<SlideRow[]>('/admin/before-after').then(setRows).catch(console.error);
  useEffect(() => { load(); }, []);

  const upload = async (slot: 'before' | 'after', file?: File) => {
    if (!file) return;
    setUploading(slot);
    try {
      const url = await uploadImageFile(file);
      setForm((f) => ({ ...f, [slot === 'before' ? 'before_image_url' : 'after_image_url']: url }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(null);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.before_image_url || !form.after_image_url) {
      setError('Please upload both a Before image and an After image.');
      return;
    }
    await api.post('/admin/before-after', { ...form, sort_order: Number(form.sort_order) });
    setOpen(false);
    setForm(init);
    load();
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this Before & After slide?')) return;
    await api.del(`/admin/before-after/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">Before & After Slides</h1>
          <p className="text-xs text-[#4e6b71]">Upload matching same-angle Before & After photos for the homepage slider.</p>
        </div>
        <button onClick={() => { setError(''); setForm(init); setOpen(true); }} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
          <Plus className="h-4 w-4" /> Upload New Slide Pair
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {rows.map((s) => (
          <div key={s.id} className="panel overflow-hidden rounded-2xl">
            <div className="grid grid-cols-2 gap-0.5 bg-teal-900/10">
              <div className="relative">
                <img src={mediaUrl(s.before_image_url)} alt="Before" className="h-40 w-full object-cover" />
                <span className="absolute left-2 top-2 rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold text-amber-800">{s.before_label}</span>
              </div>
              <div className="relative">
                <img src={mediaUrl(s.after_image_url)} alt="After" className="h-40 w-full object-cover" />
                <span className="absolute left-2 top-2 rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-800">{s.after_label}</span>
              </div>
            </div>
            <div className="flex items-start justify-between p-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0c2329]">{s.title}</h3>
                <p className="text-xs text-[#4e6b71]">{s.location} · Order #{s.sort_order}</p>
                <p className="mt-1 text-[11px] font-mono text-teal-800">{s.before_metric} → {s.after_metric}</p>
              </div>
              <button onClick={() => remove(s.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="panel max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0c2329]">Upload Same-Angle Before & After Pair</h2>
              <button onClick={() => setOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <input required placeholder="Slide Title (e.g., Sirukalathur Bund)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark sm:col-span-2" />
                <input required placeholder="Location (e.g., Tumakuru, Karnataka)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-dark" />
                <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-dark" />
                <input required placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="input-dark" />
                <input type="number" placeholder="Sort Order" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} className="input-dark" />
              </div>

              {/* Dual Upload Boxes */}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/50 p-5 text-center hover:bg-amber-50">
                  {form.before_image_url ? (
                    <img src={mediaUrl(form.before_image_url)} alt="Before preview" className="h-28 w-full rounded-xl object-cover" />
                  ) : (
                    <>
                      <ImageIcon className="h-7 w-7 text-amber-600" />
                      <span className="text-xs font-bold text-amber-900">Upload BEFORE Photo</span>
                    </>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-amber-800 shadow-sm">
                    <Upload className="h-3 w-3" /> {uploading === 'before' ? 'Uploading…' : 'Choose File'}
                  </span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => upload('before', e.target.files?.[0])} />
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-5 text-center hover:bg-emerald-50">
                  {form.after_image_url ? (
                    <img src={mediaUrl(form.after_image_url)} alt="After preview" className="h-28 w-full rounded-xl object-cover" />
                  ) : (
                    <>
                      <ImageIcon className="h-7 w-7 text-emerald-600" />
                      <span className="text-xs font-bold text-emerald-900">Upload AFTER Photo</span>
                    </>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-emerald-800 shadow-sm">
                    <Upload className="h-3 w-3" /> {uploading === 'after' ? 'Uploading…' : 'Choose File'}
                  </span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => upload('after', e.target.files?.[0])} />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input placeholder="Before metric (e.g., Depth: 0.8m)" value={form.before_metric} onChange={(e) => setForm({ ...form, before_metric: e.target.value })} className="input-dark" />
                <input placeholder="After metric (e.g., Depth: 3.6m)" value={form.after_metric} onChange={(e) => setForm({ ...form, after_metric: e.target.value })} className="input-dark" />
              </div>
              <textarea rows={2} placeholder="Short caption" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} className="input-dark" />
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <button type="submit" className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-600">Publish Comparison Slide</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
