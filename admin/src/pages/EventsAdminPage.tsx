import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, X, Calendar } from 'lucide-react';
import { api } from '../lib/api';

interface EventRow {
  id: number;
  title: string;
  city: string;
  state: string;
  venue: string;
  date_iso: string;
  start_time: string;
  end_time: string;
  capacity: number;
  registered_count: number;
  badge_tier: string;
  status: string;
  lead_name: string;
  description: string;
}

const init = {
  title: '',
  city: 'Chennai',
  state: 'Tamil Nadu',
  venue: '',
  date_iso: '2027-01-24',
  start_time: '06:30',
  end_time: '09:30',
  capacity: 100,
  badge_tier: 'Riparian Scout',
  status: 'Upcoming',
  lead_name: '',
  description: '',
  image_url: '/media/images/volunteers-action.jpg',
};

export function EventsAdminPage() {
  const [rows, setRows] = useState<EventRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(init);
  const [error, setError] = useState('');

  const load = () => api.get<EventRow[]>('/admin/events').then(setRows).catch(console.error);
  useEffect(() => { load(); }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/events', { ...form, capacity: Number(form.capacity) });
      setOpen(false);
      setForm(init);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const remove = async (id: number) => {
    if (!confirm('Delete event?')) return;
    await api.del(`/admin/events/${id}`).catch((e) => alert(e.message));
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">Weekend Drives & Events</h1>
          <p className="text-xs text-slate-600">Manage field drives, Samudra cleanups, Cyclakes trails & Science Badge labs.</p>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-[#031016]">
          <Plus className="h-4 w-4" /> Schedule Drive
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((ev) => {
          const pct = Math.min(100, Math.round((ev.registered_count / ev.capacity) * 100));
          return (
            <div key={ev.id} className="panel rounded-2xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-teal-800">
                    <Calendar className="h-3.5 w-3.5" /> {ev.date_iso} · {ev.start_time}–{ev.end_time}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#0c2329]">{ev.title}</h3>
                  <p className="text-xs text-slate-600">{ev.venue}, {ev.city} ({ev.state})</p>
                </div>
                <button onClick={() => remove(ev.id)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex justify-between text-[11px] text-slate-600">
                <span>{ev.registered_count} / {ev.capacity} registered</span>
                <span className="text-amber-300">{ev.badge_tier}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-teal-100">
                <div className="h-full bg-teal-400" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="panel w-full max-w-lg rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0c2329]">Schedule Volunteer Drive</h2>
              <button onClick={() => setOpen(false)} className="text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <input required placeholder="Drive Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-dark" />
                <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-dark" />
                <input required type="date" value={form.date_iso} onChange={(e) => setForm({ ...form, date_iso: e.target.value })} className="input-dark" />
                <input required type="number" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="input-dark" />
                <input required placeholder="Lead Name" value={form.lead_name} onChange={(e) => setForm({ ...form, lead_name: e.target.value })} className="input-dark" />
                <select value={form.badge_tier} onChange={(e) => setForm({ ...form, badge_tier: e.target.value })} className="input-dark bg-white border-teal-900/15">
                  <option>Riparian Scout</option><option>Hydro Guardian</option><option>Wetland Architect</option>
                </select>
              </div>
              <input required placeholder="Venue / Gate" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="input-dark" />
              <textarea required rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-dark" />
              {error && <p className="text-xs text-rose-400">{error}</p>}
              <button type="submit" className="w-full rounded-xl bg-teal-400 py-2.5 text-sm font-semibold text-[#031016]">Publish Drive</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
