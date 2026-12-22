import { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { apiGet, apiPost } from '../lib/api';

interface Pledge {
  id: number;
  slug: string;
  title: string;
  short_action: string;
  category: string;
  icon_emoji: string;
  color_hex: string;
  commit_count: number;
}

const STORAGE_KEY = 'efi_my_pledges';

export function EcoPledgeWall() {
  const [pledges, setPledges] = useState<Pledge[]>([]);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  });

  useEffect(() => {
    apiGet<{ total: number; pledges: Pledge[] }>('/pledges')
      .then((res) => {
        setPledges(res.pledges);
        setTotal(res.total);
      })
      .catch(console.error);
  }, []);

  const takePledge = async (slug: string) => {
    if (done.includes(slug)) return;
    try {
      const res = await apiPost<{ pledge: Pledge; total: number }>(`/pledges/${slug}/commit`, {});
      setPledges((prev) => prev.map((p) => (p.slug === slug ? res.pledge : p)));
      setTotal(res.total);
      const next = [...done, slug];
      setDone(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  if (!pledges.length) return null;

  return (
    <section className="relative bg-[#eaf3dc] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="font-hand text-3xl font-bold text-[#643a15]">Change starts in your backpack!</span>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-[#2a2e23] sm:text-5xl">
              Take a Daily Eco-Pledge
            </h2>
            <p className="mt-2 text-base font-medium text-[#46513a]">
              Students, kids, parents, everyone — tap the habits you promise to practice starting today. Small everyday choices add up to massive change.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-[#5d9c04]/30 bg-white px-6 py-4 text-center shadow-sm">
            <div className="font-display text-4xl font-extrabold text-[#5d9c04]">{total.toLocaleString('en-IN')}</div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#643a15]">Citizen Pledges Taken</div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pledges.map((p) => {
            const committed = done.includes(p.slug);
            return (
              <button
                key={p.id}
                onClick={() => takePledge(p.slug)}
                className={`group flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
                  committed
                    ? 'border-[#5d9c04] bg-[#f7fced] shadow-[4px_4px_0_#5d9c04]'
                    : 'border-[#643a15]/15 bg-white hover:-translate-y-1 hover:border-[#5d9c04] hover:shadow-[4px_6px_0_rgba(93,156,4,0.22)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{p.icon_emoji}</span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                      style={{ backgroundColor: p.color_hex }}
                    >
                      {p.category}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-bold text-[#2a2e23]">{p.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4f5745]">{p.short_action}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-black/8 pt-3.5 text-xs font-bold">
                  <span className="text-[#643a15]">{p.commit_count.toLocaleString('en-IN')} people pledged</span>
                  {committed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#5d9c04] px-3 py-1 text-white">
                      <Check className="h-3.5 w-3.5" /> I’m In!
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#5d9c04] group-hover:underline">
                      <Sparkles className="h-3.5 w-3.5" /> Tap to Pledge
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
