import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Shield } from 'lucide-react';
import { api } from '../lib/api';

interface StaffRow {
  id: number;
  name: string;
  email: string;
  role: string;
  chapter: string;
}

export function SettingsAdminPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<StaffRow[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get<Record<string, string>>('/settings').then(setSettings).catch(console.error);
    api.get<StaffRow[]>('/admin/users').then(setUsers).catch(() => {});
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await api.put('/admin/settings', settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={submit} className="panel space-y-4 rounded-2xl p-6 lg:col-span-7">
        <h1 className="font-display text-2xl font-bold text-[#0c2329]">Platform Settings</h1>
        {Object.entries(settings).map(([k, v]) => (
          <div key={k}>
            <label className="mb-1 block font-mono text-[10px] uppercase text-slate-600">{k}</label>
            <input
              value={v}
              onChange={(e) => setSettings((prev) => ({ ...prev, [k]: e.target.value }))}
              className="input-dark text-xs"
            />
          </div>
        ))}
        <div className="flex items-center gap-3 pt-2">
          <button type="submit" className="rounded-xl bg-teal-400 px-5 py-2 text-xs font-semibold text-[#031016]">Save Configuration</button>
          {saved && <span className="inline-flex items-center gap-1 text-xs text-emerald-800"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
        </div>
      </form>

      <div className="panel rounded-2xl p-6 lg:col-span-5 space-y-4">
        <div className="flex items-center gap-2 font-display text-lg font-bold text-[#0c2329]">
          <Shield className="h-5 w-5 text-teal-800" /> Staff RBAC Roster
        </div>
        {users.length === 0 ? (
          <p className="text-xs text-slate-600">Super Admin role required to view full staff roster.</p>
        ) : (
          <div className="space-y-2.5">
            {users.map((u) => (
              <div key={u.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0c2329]">{u.name}</span>
                  <span className="rounded bg-teal-400/15 px-2 py-0.5 font-mono text-[10px] text-teal-800">{u.role}</span>
                </div>
                <div className="text-xs text-slate-600">{u.email} · {u.chapter}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
