import { useState, type MouseEvent } from 'react';
import { Award, ShieldCheck, Waves } from 'lucide-react';
import { shortHash } from '../lib/api';
import type { SoulboundBadge } from '../types';

export function SoulboundCard({ badge }: { badge: SoulboundBadge }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 12 });
  };

  return (
    <div style={{ perspective: '1000px' }}>
      <div
        onMouseMove={onMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 160ms ease-out',
        }}
        className="relative overflow-hidden rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50 via-white to-sky-50 p-6 shadow-xl shadow-teal-900/10"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-teal-800 ring-1 ring-teal-200">
            <Waves className="h-3 w-3 text-teal-600" /> Eco-Badge SBT
          </span>
          <span className="font-mono text-xs font-semibold text-teal-900">{badge.token_id}</span>
        </div>

        <div className="mt-7 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-md">
            <Award className="h-7 w-7" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-teal-700">{badge.tier}</p>
            <h4 className="font-display text-xl font-extrabold text-[#0c2329]">{badge.badge_name}</h4>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 border-t border-teal-900/10 pt-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5d7a80]">Volunteer</div>
            <div className="mt-0.5 truncate text-sm font-bold text-[#0c2329]">{badge.holder_name}</div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5d7a80]">Status</div>
            <div className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
              <ShieldCheck className="h-4 w-4" /> Verified
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-white px-3 py-2 font-mono text-[11px] text-[#4e6b71] ring-1 ring-teal-900/10">
          <span>Proof Hash</span>
          <span className="text-teal-800">{shortHash(badge.tx_hash, 8, 6)}</span>
        </div>
      </div>
    </div>
  );
}
