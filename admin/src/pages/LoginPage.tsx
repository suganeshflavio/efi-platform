import { useState, type FormEvent } from 'react';
import { ShieldCheck, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@indiaenvironment.org');
  const [password, setPassword] = useState('EfiAdmin@2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#f4f8f7] lg:grid-cols-12">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-[#2e5e2a] via-[#487a02] to-[#643a15] p-12 text-white lg:col-span-6 lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-white p-1.5 shadow">
            <img src="/efi-logo.png" alt="EFI Logo" className="h-10 w-10 object-contain" />
          </div>
          <div>
            <div className="font-display text-lg font-bold">EFI Command Center</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-teal-100">Water · Waste · Wildlife</div>
          </div>
        </div>
        <div className="max-w-lg space-y-4">
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            Manage pan-India districts, Before & After slides, blogs & YouTube stories in one place.
          </h1>
          <p className="text-sm leading-relaxed text-teal-50/90">
            Every district restoration count rolls up live to State & National totals on indiaenvironment.org, and blog stories link directly to efiblog.org.
          </p>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-mono text-xs">
            <ShieldCheck className="h-4 w-4" /> Role-Based JWT Auth
          </span>
        </div>
        <div className="text-xs text-teal-100/80">Environmentalist Foundation of India · Pan-India HQ</div>
      </div>

      <div className="flex items-center justify-center p-6 lg:col-span-6">
        <div className="panel w-full max-w-md rounded-3xl p-8">
          <h2 className="font-display text-2xl font-extrabold text-[#0c2329]">Staff Sign In</h2>
          <p className="mt-1 text-xs text-[#4e6b71]">Access the EFI Pan-India Admin Portal.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#39555b]">Email</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-dark pl-11" />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#39555b]">Password</label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-dark pl-11" />
              </div>
            </div>
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-600">
              {loading ? 'Signing in…' : 'Enter Admin Portal'}
            </button>
          </form>
          <div className="mt-6 border-t border-teal-900/10 pt-4 space-y-2">
            <div className="font-mono text-[10px] uppercase text-[#5d7a80]">Demo Credentials</div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setEmail('admin@indiaenvironment.org'); setPassword('EfiAdmin@2026'); }} className="rounded-xl bg-teal-50 p-2.5 text-left text-[11px] font-semibold text-teal-900 ring-1 ring-teal-200 hover:bg-teal-100">
                Super Admin
                <div className="font-mono text-[10px] font-normal opacity-75">Full Access</div>
              </button>
              <button type="button" onClick={() => { setEmail('editor@efiblog.org'); setPassword('EfiEditor@2026'); }} className="rounded-xl bg-sky-50 p-2.5 text-left text-[11px] font-semibold text-sky-900 ring-1 ring-sky-200 hover:bg-sky-100">
                Blog Editor
                <div className="font-mono text-[10px] font-normal opacity-75">CMS & Stories</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
