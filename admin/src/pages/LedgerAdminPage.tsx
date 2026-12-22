import { useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { api, shortHash } from '../lib/api';

interface BlockRow {
  block_index: number;
  timestamp: string;
  event_type: string;
  entity_ref: string;
  title: string;
  prev_hash: string;
  hash: string;
}

interface AuditRes {
  valid: boolean;
  totalBlocks: number;
  verifiedAt: string;
  tipHash: string | null;
  networkLabel: string;
  reason: string | null;
}

export function LedgerAdminPage() {
  const [blocks, setBlocks] = useState<BlockRow[]>([]);
  const [audit, setAudit] = useState<AuditRes | null>(null);
  const [running, setRunning] = useState(false);

  const load = async () => {
    const [b, a] = await Promise.all([
      api.get<BlockRow[]>('/ledger?limit=100'),
      api.get<AuditRes>('/admin/ledger/audit'),
    ]);
    setBlocks(b);
    setAudit(a);
  };
  useEffect(() => { load().catch(console.error); }, []);

  const verify = async () => {
    setRunning(true);
    const a = await api.get<AuditRes>('/admin/ledger/audit');
    setAudit(a);
    setTimeout(() => setRunning(false), 300);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0c2329]">Immutable Proof Ledger</h1>
          <p className="text-xs text-slate-600">{audit?.networkLabel}</p>
        </div>
        <button onClick={verify} className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-[#031016]">
          <RefreshCw className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} /> Run Full SHA-256 Audit
        </button>
      </div>

      {audit && (
        <div className={`panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 border ${audit.valid ? 'border-emerald-400/30' : 'border-rose-400/40'}`}>
          <div className="flex items-center gap-3">
            {audit.valid ? <CheckCircle2 className="h-6 w-6 text-emerald-400" /> : <AlertTriangle className="h-6 w-6 text-rose-400" />}
            <div>
              <div className="font-semibold text-[#0c2329]">{audit.valid ? 'Chain Integrity Verified (0 Tampered Blocks)' : 'Tamper Detected!'}</div>
              <div className="font-mono text-[11px] text-slate-600">{audit.totalBlocks} blocks audited · Tip {shortHash(audit.tipHash)}</div>
            </div>
          </div>
          <span className="font-mono text-[11px] text-slate-500">{new Date(audit.verifiedAt).toLocaleTimeString()}</span>
        </div>
      )}

      <div className="space-y-2.5">
        {blocks.map((b) => (
          <div key={b.block_index} className="panel rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="rounded bg-teal-400/15 px-2 py-0.5 font-mono font-bold text-teal-800">#{b.block_index}</span>
                <span className="rounded-full bg-sky-50 px-2 py-0.5 font-mono text-[10px] text-sky-800">{b.event_type}</span>
                <span className="font-semibold text-[#0c2329]">{b.title}</span>
              </div>
              <span className="font-mono text-[10px] text-slate-500">{new Date(b.timestamp).toLocaleString('en-IN')}</span>
            </div>
            <div className="mt-2 grid gap-2 font-mono text-[10px] sm:grid-cols-2">
              <div className="rounded-lg bg-[#eef6f4] px-3 py-1.5 text-slate-600">PREV: {b.prev_hash}</div>
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800">
                <span className="truncate">HASH: {b.hash}</span>
                <ShieldCheck className="ml-2 h-3.5 w-3.5 shrink-0" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
