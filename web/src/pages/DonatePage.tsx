import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { apiGet, apiPost } from '../lib/api';
import type { Project } from '../types';

export function DonatePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState(2500);
  const [method, setMethod] = useState<'UPI' | 'Card' | 'Crypto (USDC)' | 'CSR Grant'>('UPI');
  const [projectId, setProjectId] = useState('');
  const [receipt, setReceipt] = useState<{ tax_80g_ref: string; ledger_hash: string; demoNotice: string } | null>(null);

  useEffect(() => { apiGet<Project[]>('/projects').then(setProjects).catch(console.error); }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await apiPost<{ tax_80g_ref: string; ledger_hash: string; demoNotice: string }>('/donations', {
      donor_name: name, email, amount_inr: Number(amount), payment_method: method, project_id: projectId ? Number(projectId) : null,
    });
    setReceipt(res);
  };

  return (
    <div className="hydro-bg min-h-screen px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">12A & 80G Public Charitable Trust</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0c2329]">Support Pan-India Conservation</h1>
        <div className="glass-card mt-8 rounded-3xl p-8">
          {receipt ? (
            <div className="space-y-4 text-center py-6">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
              <h2 className="font-display text-2xl font-bold text-[#0c2329]">Thank You!</h2>
              <p className="text-xs text-amber-700">{receipt.demoNotice}</p>
              <div className="rounded-xl bg-teal-50 p-4 font-mono text-xs text-teal-900">
                <div>80G Ref: {receipt.tax_80g_ref}</div>
                <div className="mt-1 break-all">{receipt.ledger_hash}</div>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <input required placeholder="Donor / Org Name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
                <input required type="email" placeholder="Email for Receipt" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm" />
                <input required type="number" min={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-sm" />
                <select value={method} onChange={(e) => setMethod(e.target.value as 'UPI')} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm">
                  <option>UPI</option><option>Card</option><option>Crypto (USDC)</option><option>CSR Grant</option>
                </select>
              </div>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm">
                <option value="">General Pan-India Water, Waste & Wildlife Fund</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.state})</option>)}
              </select>
              <button type="submit" className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-600">
                Record Demo Support Pledge
              </button>
              <p className="flex items-center justify-center gap-1 text-xs text-[#527076]"><ShieldCheck className="h-3.5 w-3.5 text-teal-700" /> Demo Sandbox — no payment is charged.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
