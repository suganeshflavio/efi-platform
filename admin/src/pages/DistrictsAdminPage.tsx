import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, MapPin, X } from 'lucide-react';
import { api } from '../lib/api';

interface StateRow { id: number; name: string; code: string; zone: string; }
interface DistrictRow {
  id: number;
  state_name: string;
  district_name: string;
  water_bodies_restored: number;
  urban_forests_created: number;
  ongoing_projects: number;
  trees_planted: number;
  notes: string;
}

const init = {
  state_name: 'Tamil Nadu',
  district_name: '',
  water_bodies_restored: 0,
  urban_forests_created: 0,
  ongoing_projects: 0,
  trees_planted: 0,
  notes: '',
};

export function DistrictsAdminPage() {
  const [states, setStates] = useState<StateRow[]>([]);
  const [rows, setRows] = useState<DistrictRow[]>([]);
  const [stateFilter, setStateFilter] = useState('All');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(init);

  const load = () => {
    api.get<StateRow[]>('/admin/states').then(setStates).catch(console.error);
    api.get<DistrictRow[]>('/admin/districts').then(setRows).catch(console.error);
  };
  useEffect(() => { load(); }, []);

  const visible = stateFilter === 'All' ? rows : rows.filter((r) => r.state_name === stateFilter);
  const totalWb = visible.reduce((a, r) => a + r.water_bodies_restored, 0);
  const totalUf = visible.reduce((a, r) => a + r.urban_forests_created, 0);

  const openEdit = (d: DistrictRow) => {
    setEditingId(d.id);
    setForm({
      state_name: d.state_name,
      district_name: d.district_name,
      water_bodies_restored: d.water_bodies_restored,
      urban_forests_created: d.urban_forests_created,
      ongoing_projects: d.ongoing_projects,
      trees_planted: d.trees_planted,
      notes: d.notes,
    });
    setOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      water_bodies_restored: Number(form.water_bodies_restored),
      urban_forests_created: Number(form.urban_forests_created),
      ongoing_projects: Number(form.ongoing_projects),
      trees_planted: Number(form.trees_planted),
    };
    if (editingId) await api.put(`/admin/districts/${editingId}`, payload);
    else await api.post('/admin/districts', payload);
    setOpen(false);
    setEditingId(null);
    setForm(init);
    load();
  };

  const del = async (id: number) => {
    if (!confirm('Remove this district row?')) return;
    await api.del(`/admin/districts/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">India Atlas: State & District Metrics</h1>
          <p className="text-xs text-[#4e6b71]">District numbers roll up automatically to State & National totals on the interactive map.</p>
        </div>
        <div className="flex gap-2">
          <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="input-dark max-w-[200px]">
            <option value="All">All States ({states.length})</option>
            {states.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
          <button
            onClick={() => { setEditingId(null); setForm(init); setOpen(true); }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-600"
          >
            <Plus className="h-4 w-4" /> Add / Update District
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="panel rounded-2xl p-4">
          <div className="text-xs text-[#4e6b71]">Districts Shown</div>
          <div className="font-display text-2xl font-extrabold text-[#0c2329]">{visible.length}</div>
        </div>
        <div className="panel rounded-2xl p-4">
          <div className="text-xs text-teal-800">Water Bodies Restored</div>
          <div className="font-display text-2xl font-extrabold text-teal-900">{totalWb}</div>
        </div>
        <div className="panel rounded-2xl p-4">
          <div className="text-xs text-emerald-800">Urban Forests Created</div>
          <div className="font-display text-2xl font-extrabold text-emerald-900">{totalUf}</div>
        </div>
      </div>

      <div className="panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-teal-900/10 bg-[#f2f8f6] font-mono text-[10px] uppercase text-[#4e6b71]">
              <tr>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Water Bodies</th>
                <th className="px-4 py-3">Urban Forests</th>
                <th className="px-4 py-3">Ongoing</th>
                <th className="px-4 py-3">Native Trees</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-teal-900/10">
              {visible.map((d) => (
                <tr key={d.id} className="hover:bg-[#f6fbf9]">
                  <td className="px-4 py-3 font-medium text-[#39555b]">{d.state_name}</td>
                  <td className="px-4 py-3 font-semibold text-[#0c2329]"><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-teal-600" /> {d.district_name}</span></td>
                  <td className="px-4 py-3 font-mono font-bold text-teal-800">{d.water_bodies_restored}</td>
                  <td className="px-4 py-3 font-mono font-bold text-emerald-800">{d.urban_forests_created}</td>
                  <td className="px-4 py-3 font-mono text-sky-800">{d.ongoing_projects}</td>
                  <td className="px-4 py-3 font-mono text-[#4e6b71]">{d.trees_planted.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(d)} className="mr-2 rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-800"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => del(d.id)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="panel w-full max-w-lg rounded-3xl p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0c2329]">{editingId ? 'Edit District Metrics' : 'Add / Update District'}</h2>
              <button onClick={() => setOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select value={form.state_name} onChange={(e) => setForm({ ...form, state_name: e.target.value })} className="input-dark">
                  {states.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
                <input required placeholder="District Name" value={form.district_name} onChange={(e) => setForm({ ...form, district_name: e.target.value })} className="input-dark" />
                <div>
                  <label className="text-[10px] font-semibold uppercase text-[#4e6b71]">Water Bodies Restored</label>
                  <input type="number" min={0} value={form.water_bodies_restored} onChange={(e) => setForm({ ...form, water_bodies_restored: Number(e.target.value) })} className="input-dark" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-[#4e6b71]">Urban Forests Created</label>
                  <input type="number" min={0} value={form.urban_forests_created} onChange={(e) => setForm({ ...form, urban_forests_created: Number(e.target.value) })} className="input-dark" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-[#4e6b71]">Ongoing Projects</label>
                  <input type="number" min={0} value={form.ongoing_projects} onChange={(e) => setForm({ ...form, ongoing_projects: Number(e.target.value) })} className="input-dark" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-[#4e6b71]">Native Trees Planted</label>
                  <input type="number" min={0} value={form.trees_planted} onChange={(e) => setForm({ ...form, trees_planted: Number(e.target.value) })} className="input-dark" />
                </div>
              </div>
              <textarea rows={2} placeholder="Key lakes / forests / notes in this district" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-dark" />
              <button type="submit" className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-600">Save District Numbers</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
