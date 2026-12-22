import { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { api, formatInr, shortHash } from '../lib/api';

interface DonationRow {
  id: number;
  donor_name: string;
  email: string;
  amount_inr: number;
  payment_method: string;
  project_title: string | null;
  tx_ref: string;
  status: string;
  tax_80g_ref: string | null;
  ledger_hash: string | null;
}

export function DonationsAdminPage() {
  const [rows, setRows] = useState<DonationRow[]>([]);

  const load = () => api.get<DonationRow[]>('/admin/donations').then(setRows).catch(console.error);
  useEffect(() => { load(); }, []);

  const verify = async (id: number) => {
    await api.patch(`/admin/donations/${id}/verify`, {});
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0c2329]">Donations & CSR Ledger</h1>
        <p className="text-xs text-slate-600">Audit incoming UPI, Card, USDC, and CSR pledges and issue 80G ledger proofs.</p>
      </div>

      <div className="panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.06] bg-white/[0.02] font-mono text-[10px] uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Donor</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Rail / Ref</th>
                <th className="px-4 py-3">Allocated Site</th>
                <th className="px-4 py-3">80G / Proof</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((d) => (
                <tr key={d.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0c2329]">{d.donor_name}</div>
                    <div className="text-[11px] text-slate-600">{d.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-teal-800">{formatInr(d.amount_inr)}</td>
                  <td className="px-4 py-3">
                    <div className="text-slate-200">{d.payment_method}</div>
                    <div className="font-mono text-[10px] text-slate-500">{d.tx_ref}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{d.project_title || 'General Fund'}</td>
                  <td className="px-4 py-3 font-mono text-[10px]">
                    <div className="text-slate-300">{d.tax_80g_ref || 'Pending'}</div>
                    {d.ledger_hash && <div className="inline-flex items-center gap-1 text-emerald-800"><ShieldCheck className="h-3 w-3" /> {shortHash(d.ledger_hash)}</div>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {d.status === 'Pending' ? (
                      <button onClick={() => verify(d.id)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-3 py-1 text-[11px] font-semibold text-[#031016]">
                        <CheckCircle2 className="h-3 w-3" /> Verify & Anchor
                      </button>
                    ) : (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">Verified</span>
                    )}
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
