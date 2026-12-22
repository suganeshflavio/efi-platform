import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Users, Award, X } from 'lucide-react';
import { apiGet, apiPost, mediaUrl } from '../lib/api';
import type { VolunteerEvent } from '../types';
import { useWallet } from '../context/WalletContext';

export function VolunteerPage() {
  const [params] = useSearchParams();
  const [events, setEvents] = useState<VolunteerEvent[]>([]);
  const [stateFilter, setStateFilter] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState<VolunteerEvent | null>(null);
  const [receipt, setReceipt] = useState<{ receipt: string; eventTitle: string; message: string } | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { address } = useWallet();

  const [form, setForm] = useState({ full_name: '', email: '', phone: '', city: '', role_type: 'Citizen', notes: '' });

  const loadEvents = () => {
    apiGet<VolunteerEvent[]>('/events').then((rows) => {
      setEvents(rows);
      const q = params.get('event');
      if (q) { const hit = rows.find((r) => String(r.id) === q); if (hit) setSelectedEvent(hit); }
    }).catch(console.error);
  };
  useEffect(() => { loadEvents(); }, []);

  const states = ['All', ...Array.from(new Set(events.map((e) => e.state)))];
  const visible = stateFilter === 'All' ? events : events.filter((e) => e.state === stateFilter);

  const submitRsvp = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setSubmitting(true); setError('');
    try {
      const res = await apiPost<{ receipt: string; eventTitle: string; message: string }>(`/events/${selectedEvent.id}/register`, { ...form, wallet_address: address });
      setReceipt(res);
      loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'RSVP failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hydro-bg min-h-screen px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">Vaanga, Let’s Volunteer · Pan-India RSVP</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0c2329] sm:text-5xl">RSVP for Weekend Field Drives</h1>
        <p className="mt-3 max-w-2xl text-base text-[#4e6b71]">
          Anyone across India can volunteer — students, families, corporate teams, and senior citizens. Reserve your spot in a state drive below.
        </p>

        <div className="mt-8 flex flex-wrap gap-2">
          {states.map((s) => (
            <button key={s} onClick={() => setStateFilter(s)} className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${stateFilter === s ? 'bg-teal-700 text-white' : 'bg-white text-[#39555b] ring-1 ring-teal-900/15 hover:bg-teal-50'}`}>
              {s}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((ev) => {
            const pct = Math.min(100, Math.round((ev.registered_count / ev.capacity) * 100));
            return (
              <div key={ev.id} className="glass-card glass-card-hover flex flex-col overflow-hidden rounded-3xl">
                <div className="relative h-44 overflow-hidden">
                  <img src={mediaUrl(ev.image_url)} alt={ev.title} className="h-full w-full object-cover" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 shadow"><Award className="h-3 w-3" /> {ev.state}</span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-700">
                    <Calendar className="h-3.5 w-3.5" /> {ev.date_iso} · {ev.start_time}–{ev.end_time}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#0c2329]">{ev.title}</h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#527076]"><MapPin className="h-3.5 w-3.5 text-teal-600" /> {ev.venue}, {ev.city}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#4e6b71]">{ev.description}</p>
                  <div className="mt-auto pt-5">
                    <div className="flex justify-between text-[11px] font-medium text-[#527076]">
                      <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {ev.registered_count}/{ev.capacity} RSVP’d</span>
                      <span>Lead: {ev.lead_name}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-teal-100">
                      <div className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                    <button
                      onClick={() => { setReceipt(null); setError(''); setSelectedEvent(ev); setForm((f) => ({ ...f, city: ev.city })); }}
                      className="mt-4 w-full rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white hover:bg-teal-600"
                    >
                      RSVP Now
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
              <button onClick={() => setSelectedEvent(null)} className="absolute right-5 top-5 text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
              {receipt ? (
                <div className="space-y-4 py-4 text-center">
                  <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
                  <h3 className="font-display text-2xl font-extrabold text-[#0c2329]">RSVP Confirmed!</h3>
                  <p className="text-sm text-[#4e6b71]">{receipt.eventTitle}</p>
                  <div className="rounded-xl bg-teal-50 py-3 font-mono text-sm font-bold text-teal-900 ring-1 ring-teal-200">{receipt.receipt}</div>
                  <button onClick={() => setSelectedEvent(null)} className="rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white">Done</button>
                </div>
              ) : (
                <form onSubmit={submitRsvp} className="space-y-4">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase text-teal-700">Volunteer RSVP</p>
                    <h3 className="mt-1 font-display text-xl font-bold text-[#0c2329]">{selectedEvent.title}</h3>
                    <p className="text-xs text-[#527076]">{selectedEvent.date_iso} · {selectedEvent.venue}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input required placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600" />
                    <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600" />
                    <input placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600" />
                    <select value={form.role_type} onChange={(e) => setForm({ ...form, role_type: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none">
                      <option value="Citizen">Citizen Volunteer</option><option value="Student">Student</option><option value="Corporate">Corporate Team</option><option value="Senior Citizen">Senior Citizen</option><option value="Intern">Internship</option>
                    </select>
                  </div>
                  <textarea rows={2} placeholder="Group size or notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600" />
                  {error && <p className="text-xs text-rose-600">{error}</p>}
                  <button type="submit" disabled={submitting} className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-600 disabled:opacity-60">
                    {submitting ? 'Confirming…' : 'Confirm RSVP'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
