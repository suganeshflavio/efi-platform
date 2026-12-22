import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, X, Upload, ShieldCheck } from 'lucide-react';
import { api, mediaUrl, shortHash, uploadImageFile } from '../lib/api';

interface Project {
  id: number;
  title: string;
  category: string;
  state: string;
  district: string;
  city: string;
  chapter: string;
  status: string;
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
}

const emptyForm = {
  title: '',
  category: 'Lake Restoration',
  state: 'Tamil Nadu',
  district: 'Chennai',
  city: 'Chennai',
  chapter: '#BlueGreenChennai',
  status: 'Ongoing',
  partner: 'Citizen Volunteers',
  area_acres: 10,
  silt_removed_tons: 5000,
  capacity_liters: 45000000,
  trees_planted: 1000,
  biodiversity_index: 8.2,
  latitude: 13.08,
  longitude: 80.27,
  year_started: 2026,
  year_completed: '' as string | number,
  image_url: '/media/images/lake-restoration.jpg',
  summary: '',
  scientific_method: '1. Bathymetric survey\n2. Contour de-silting\n3. Native bund planting',
  featured: false,
};

export function ProjectsAdminPage() {
  const [rows, setRows] = useState<Project[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = () => api.get<Project[]>('/admin/projects').then(setRows).catch(console.error);
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditingId(null); setForm(emptyForm); setError(''); setModalOpen(true); };
  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({ ...p, district: p.district || p.city, year_completed: p.year_completed ?? '', featured: p.featured === 1 });
    setError('');
    setModalOpen(true);
  };

  const handleUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try { setForm((f) => ({ ...f, image_url: '' })); const url = await uploadImageFile(file); setForm((f) => ({ ...f, image_url: url })); }
    catch (e) { setError(e instanceof Error ? e.message : 'Upload failed'); }
    finally { setUploading(false); }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = {
      ...form,
      area_acres: Number(form.area_acres), silt_removed_tons: Number(form.silt_removed_tons),
      capacity_liters: Number(form.capacity_liters), trees_planted: Number(form.trees_planted),
      biodiversity_index: Number(form.biodiversity_index), latitude: Number(form.latitude),
      longitude: Number(form.longitude), year_started: Number(form.year_started),
      year_completed: form.year_completed ? Number(form.year_completed) : null,
    };
    try {
      if (editingId) await api.put(`/admin/projects/${editingId}`, payload);
      else await api.post('/admin/projects', payload);
      setModalOpen(false);
      load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this project?')) return;
    await api.del(`/admin/projects/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">Pan-India Restoration Projects</h1>
          <p className="text-xs text-[#4e6b71]">Link each project to its state & district so it appears on the multi-level map.</p>
        </div>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-600">
          <Plus className="h-4 w-4" /> New Project
        </button>
      </div>

      <div className="panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-teal-900/10 bg-[#f2f8f6] font-mono text-[10px] uppercase text-[#4e6b71]">
              <tr>
                <th className="px-4 py-3">Water Body / Forest</th>
                <th className="px-4 py-3">District & State</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Ledger Hash</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-teal-900/10">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-[#f6fbf9]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={mediaUrl(p.image_url)} alt="" className="h-9 w-12 rounded-lg object-cover" />
                      <div>
                        <div className="font-bold text-[#0c2329]">{p.title}</div>
                        <div className="font-mono text-[10px] text-teal-700">{p.chapter}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#39555b]">{p.district || p.city}, {p.state}</td>
                  <td className="px-4 py-3 text-[#4e6b71]">{p.category}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}`}>{p.status}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-emerald-700">
                    <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> {shortHash(p.ledger_hash)}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(p)} className="mr-2 rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-800"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => remove(p.id)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="panel max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0c2329]">{editingId ? 'Edit Project' : 'New Project'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input required placeholder="Project Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-dark">
                  <option>Lake Restoration</option><option>Pond Revival</option><option>Urban Wetland</option><option>Samudra Coast</option><option>ForesTree</option>
                </select>
                <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-dark" />
                <input required placeholder="District (for Map Drill-Down)" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="input-dark" />
                <input required placeholder="City / Town" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-dark" />
                <input required placeholder="#BlueGreenChapter" value={form.chapter} onChange={(e) => setForm({ ...form, chapter: e.target.value })} className="input-dark font-mono text-xs" />
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-dark">
                  <option>Ongoing</option><option>Completed</option><option>Planned</option>
                </select>
                <input required placeholder="Partner / Sponsor" value={form.partner} onChange={(e) => setForm({ ...form, partner: e.target.value })} className="input-dark" />
                <input type="number" step="0.1" placeholder="Area Acres" value={form.area_acres} onChange={(e) => setForm({ ...form, area_acres: Number(e.target.value) })} className="input-dark" />
                <input type="number" placeholder="Trees Planted" value={form.trees_planted} onChange={(e) => setForm({ ...form, trees_planted: Number(e.target.value) })} className="input-dark" />
                <input type="number" placeholder="Storage Litres" value={form.capacity_liters} onChange={(e) => setForm({ ...form, capacity_liters: Number(e.target.value) })} className="input-dark" />
                <input type="number" placeholder="Year Started" value={form.year_started} onChange={(e) => setForm({ ...form, year_started: Number(e.target.value) })} className="input-dark" />
              </div>
              <div className="flex items-center gap-2">
                <input placeholder="Image URL" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="input-dark flex-1 font-mono text-xs" />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                  <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading…' : 'Upload'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
                </label>
              </div>
              <textarea required rows={2} placeholder="Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="input-dark" />
              <textarea required rows={3} placeholder="Scientific steps" value={form.scientific_method} onChange={(e) => setForm({ ...form, scientific_method: e.target.value })} className="input-dark font-mono text-xs" />
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#39555b]">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Feature on Home Page
              </label>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">Cancel</button>
                <button type="submit" className="rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white">Save Project</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
