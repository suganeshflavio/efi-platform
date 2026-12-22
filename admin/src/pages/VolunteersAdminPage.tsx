import { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { api, shortHash } from '../lib/api';

interface VolRow {
  id: number;
  full_name: string;
  email: string;
  city: string;
  role_type: string;
  event_title: string | null;
  status: string;
  proof_hash: string | null;
  wallet_address: string | null;
}

export function VolunteersAdminPage() {
  const [rows, setRows] = useState<VolRow[]>([]);
  const [search, setSearch] = useState('');

  const load = () => api.get<VolRow[]>('/admin/volunteers').then(setRows).catch(console.error);
  useEffect(() => { load(); }, []);

  const setStatus = async (id: number, status: string) => {
    await api.patch(`/admin/volunteers/${id}/status`, { status });
    load();
  };

  const filtered = rows.filter((r) =>
    `${r.full_name} ${r.email} ${r.city} ${r.role_type}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">Volunteer Registry</h1>
          <p className="text-xs text-slate-600">Checking in a volunteer automatically mints a VOLUNTEER_PROOF block on the ledger.</p>
        </div>
        <input
          placeholder="Search name, city, role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-dark max-w-xs"
        />
      </div>

      <div className="panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.06] bg-white/[0.02] font-mono text-[10px] uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Volunteer</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Role / City</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Proof Hash</th>
                <th className="px-4 py-3 text-right">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0c2329]">{v.full_name}</div>
                    <div className="text-[11px] text-slate-600">{v.email}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{v.event_title || 'General'}</td>
                  <td className="px-4 py-3 text-slate-600">{v.role_type} · {v.city}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      v.status === 'Completed' || v.status === 'Checked-In' ? 'bg-emerald-500/15 text-emerald-800' : 'bg-sky-500/15 text-sky-800'
                    }`}>{v.status}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-emerald-800">
                    {v.proof_hash ? <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> {shortHash(v.proof_hash)}</span> : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      {v.status === 'Confirmed' && (
                        <button
                          onClick={() => setStatus(v.id, 'Checked-In')}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-400/15 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-400/25"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Check-In
                        </button>
                      )}
                      {v.status === 'Checked-In' && (
                        <button
                          onClick={() => setStatus(v.id, 'Completed')}
                          className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-500/25"
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
