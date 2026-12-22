import { useEffect, useState } from 'react';
import { Award, ShieldCheck } from 'lucide-react';
import { api, shortHash } from '../lib/api';

interface BadgeRow {
  id: number;
  token_id: string;
  holder_name: string;
  wallet_address: string;
  badge_name: string;
  tier: string;
  hours_verified: number;
  tx_hash: string;
  status: string;
}

export function BadgesAdminPage() {
  const [rows, setRows] = useState<BadgeRow[]>([]);
  const load = () => api.get<BadgeRow[]>('/admin/badges').then(setRows).catch(console.error);
  useEffect(() => { load(); }, []);

  const revoke = async (id: number) => {
    if (!confirm('Revoke this Soulbound credential?')) return;
    await api.patch(`/admin/badges/${id}/revoke`, {});
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0c2329]">Soulbound Eco-Badges (SBT)</h1>
        <p className="text-xs text-slate-600">Issued non-transferable credentials linked to volunteer hours and ledger blocks.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((b) => (
          <div key={b.id} className="panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-teal-800"><Award className="h-4 w-4" /> {b.token_id}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${b.status === 'Minted' ? 'bg-emerald-500/15 text-emerald-800' : 'bg-rose-500/15 text-rose-300'}`}>
                {b.status}
              </span>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#0c2329]">{b.badge_name}</h3>
              <p className="text-xs text-slate-600">{b.holder_name} · {b.tier} · {b.hours_verified} hrs</p>
            </div>
            <div className="rounded-xl bg-[#eef6f4] px-3 py-2 font-mono text-[10px] text-slate-600">
              <div>Wallet: {shortHash(b.wallet_address)}</div>
              <div className="mt-0.5 flex items-center gap-1 text-emerald-800"><ShieldCheck className="h-3 w-3" /> {shortHash(b.tx_hash)}</div>
            </div>
            {b.status === 'Minted' && (
              <button onClick={() => revoke(b.id)} className="text-xs text-rose-400 hover:underline">Revoke Credential</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
