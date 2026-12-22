import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, CheckCircle2, RefreshCw, Sparkles, Blocks } from 'lucide-react';
import { apiGet, apiPost, shortHash } from '../lib/api';
import type { LedgerBlock, LedgerIntegrity, Project, SoulboundBadge } from '../types';
import { SoulboundCard } from '../components/SoulboundCard';
import { useWallet } from '../context/WalletContext';

export function ImpactLedgerPage() {
  const [blocks, setBlocks] = useState<LedgerBlock[]>([]);
  const [integrity, setIntegrity] = useState<LedgerIntegrity | null>(null);
  const [badges, setBadges] = useState<SoulboundBadge[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [verifying, setVerifying] = useState(false);
  const wallet = useWallet();
  const [mintForm, setMintForm] = useState({ holder_name: '', holder_email: '', wallet_address: '', tier: 'Riparian Scout', project_id: '' });
  const [minted, setMinted] = useState<SoulboundBadge | null>(null);

  const loadAll = async () => {
    const [lg, ver, bd, pr] = await Promise.all([
      apiGet<LedgerBlock[]>('/ledger?limit=60'),
      apiGet<LedgerIntegrity>('/ledger/verify'),
      apiGet<SoulboundBadge[]>('/badges'),
      apiGet<Project[]>('/projects'),
    ]);
    setBlocks(lg); setIntegrity(ver); setBadges(bd); setProjects(pr);
  };
  useEffect(() => { loadAll().catch(console.error); }, []);
  useEffect(() => { if (wallet.address) setMintForm((f) => ({ ...f, wallet_address: wallet.address || '' })); }, [wallet.address]);

  const runVerify = async () => {
    setVerifying(true);
    setIntegrity(await apiGet<LedgerIntegrity>('/ledger/verify'));
    setTimeout(() => setVerifying(false), 300);
  };

  const mint = async (e: FormEvent) => {
    e.preventDefault();
    const res = await apiPost<SoulboundBadge>('/badges/mint', {
      holder_name: mintForm.holder_name,
      holder_email: mintForm.holder_email,
      wallet_address: mintForm.wallet_address || wallet.address || '0xEFI000000000000000000000',
      tier: mintForm.tier,
      project_id: mintForm.project_id ? Number(mintForm.project_id) : null,
    });
    setMinted(res);
    loadAll();
  };

  return (
    <div className="hydro-bg min-h-screen px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-12">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">Web3 Transparency</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0c2329] sm:text-5xl">EFI Proof Ledger</h1>
            <p className="mt-3 text-base text-[#4e6b71]">
              Every district metric update, restoration milestone, RSVP check-in, and published field story chains forward via SHA-256 verification.
            </p>
          </div>
          <div className="glass-card rounded-3xl p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase text-[#527076]">Audit Status</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> {integrity?.valid ? 'Verified & Valid' : 'Checking…'}
              </span>
            </div>
            <div className="mt-4 font-display text-3xl font-extrabold text-[#0c2329]">{integrity?.totalBlocks ?? '—'} Blocks</div>
            <button onClick={runVerify} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white hover:bg-teal-600">
              <RefreshCw className={`h-3.5 w-3.5 ${verifying ? 'animate-spin' : ''}`} /> Verify Chain Integrity
            </button>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8 grid gap-8 lg:grid-cols-12">
          <form onSubmit={mint} className="space-y-3 lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-teal-700"><Sparkles className="h-4 w-4" /> Eco-Badge SBT (Demo)</div>
            <h2 className="font-display text-2xl font-extrabold text-[#0c2329]">Mint a Volunteer Credential</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Full Name" value={mintForm.holder_name} onChange={(e) => setMintForm({ ...mintForm, holder_name: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
              <input required type="email" placeholder="Email" value={mintForm.holder_email} onChange={(e) => setMintForm({ ...mintForm, holder_email: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
              <input placeholder="Wallet Address (optional)" value={mintForm.wallet_address} onChange={(e) => setMintForm({ ...mintForm, wallet_address: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs sm:col-span-2" />
              <select value={mintForm.tier} onChange={(e) => setMintForm({ ...mintForm, tier: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm">
                <option>Riparian Scout</option><option>Hydro Guardian</option><option>Wetland Architect</option><option>BlueGreen Patron</option>
              </select>
              <select value={mintForm.project_id} onChange={(e) => setMintForm({ ...mintForm, project_id: e.target.value })} className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm">
                <option value="">All India Action</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <button type="submit" className="rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-600">Mint Credential</button>
          </form>
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="w-full max-w-sm">
              <SoulboundCard badge={minted || badges[0] || { token_id: 'EFI-SBT-PREVIEW', holder_name: 'Your Name', wallet_address: '0x...', badge_name: 'Riparian Scout Credential', tier: mintForm.tier, issued_at: '', tx_hash: '0x0000000000000', status: 'Minted' }} />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold text-[#0c2329]"><Blocks className="h-6 w-6 text-teal-700" /> Verified Block Log</h2>
          {blocks.map((b) => (
            <div key={b.id} className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-teal-100 px-2 py-0.5 font-mono font-bold text-teal-900">#{b.block_index}</span>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-800">{b.event_type}</span>
                <span className="font-semibold text-[#0c2329]">{b.title}</span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" /> {shortHash(b.hash)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
