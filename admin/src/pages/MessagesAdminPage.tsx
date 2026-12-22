import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../lib/api';

interface MsgRow {
  id: number;
  name: string;
  email: string;
  subject: string;
  city: string | null;
  inquiry_type: string;
  message: string;
  status: string;
  created_at: string;
}

interface SubRow {
  id: number;
  email: string;
  source: string;
  wallet_address: string | null;
  created_at: string;
}

export function MessagesAdminPage() {
  const [tab, setTab] = useState<'messages' | 'subs'>('messages');
  const [msgs, setMsgs] = useState<MsgRow[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);

  const load = () => {
    api.get<MsgRow[]>('/admin/messages').then(setMsgs).catch(console.error);
    api.get<SubRow[]>('/admin/subscribers').then(setSubs).catch(console.error);
  };
  useEffect(() => { load(); }, []);

  const updateStatus = async (id: number, status: string) => {
    await api.patch(`/admin/messages/${id}`, { status });
    load();
  };

  const exportCsv = () => {
    const csv = ['email,source,wallet_address,created_at', ...subs.map((s) => `${s.email},${s.source},${s.wallet_address || ''},${s.created_at}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'efi-subscribers.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-[#0c2329]">Inbox & Newsletter Subscribers</h1>
        <div className="flex gap-2">
          <button onClick={() => setTab('messages')} className={`rounded-xl px-3.5 py-2 text-xs font-medium ${tab === 'messages' ? 'bg-white/10 text-[#0c2329]' : 'text-slate-600'}`}>
            Inquiries ({msgs.length})
          </button>
          <button onClick={() => setTab('subs')} className={`rounded-xl px-3.5 py-2 text-xs font-medium ${tab === 'subs' ? 'bg-white/10 text-[#0c2329]' : 'text-slate-600'}`}>
            Subscribers ({subs.length})
          </button>
          {tab === 'subs' && (
            <button onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-3.5 py-2 text-xs font-semibold text-[#031016]">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          )}
        </div>
      </div>

      {tab === 'messages' ? (
        <div className="space-y-3">
          {msgs.map((m) => (
            <div key={m.id} className="panel rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-teal-400/15 px-2.5 py-0.5 font-mono text-[10px] text-teal-800">{m.inquiry_type}</span>
                  <h3 className="mt-2 font-semibold text-[#0c2329]">{m.subject}</h3>
                  <div className="text-xs text-slate-600">{m.name} ({m.email}) {m.city ? `· ${m.city}` : ''}</div>
                </div>
                <select
                  value={m.status}
                  onChange={(e) => updateStatus(m.id, e.target.value)}
                  className="rounded-lg border border-white/10 bg-white border-slate-300 text-[#0c2329] px-2.5 py-1 text-xs text-[#0c2329]"
                >
                  <option>Open</option><option>In Review</option><option>Resolved</option>
                </select>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{m.message}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel overflow-hidden rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.06] bg-white/[0.02] font-mono text-[10px] uppercase text-slate-600">
              <tr><th className="px-4 py-3">Email</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Wallet</th><th className="px-4 py-3">Joined</th></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {subs.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 text-[#0c2329]">{s.email}</td>
                  <td className="px-4 py-3 font-mono text-teal-800">{s.source}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{s.wallet_address || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(s.created_at).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
