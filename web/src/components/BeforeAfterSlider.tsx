import { useState } from 'react';
import { ChevronLeft, ChevronRight, MoveHorizontal, MapPin } from 'lucide-react';
import { mediaUrl } from '../lib/api';
import type { BeforeAfterSlide } from '../types';

export function BeforeAfterSlider({ slides }: { slides: BeforeAfterSlide[] }) {
  const [index, setIndex] = useState(0);
  const [pos, setPos] = useState(50);

  if (!slides.length) return null;
  const active = slides[index % slides.length];
  const sameSample = active.before_image_url === active.after_image_url;

  return (
    <div className="poster-card rounded-3xl p-5 sm:p-7">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-hand text-2xl font-bold text-[#5d9c04]">Slide to see the comeback!</span>
          <h3 className="font-display text-2xl font-extrabold text-[#2a2e23] sm:text-3xl">{active.title}</h3>
          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#643a15]">
            <MapPin className="h-3.5 w-3.5 text-[#5d9c04]" /> {active.location}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#eaf3dc] px-3 py-1 font-mono text-xs font-bold text-[#3a7839]">
            {index + 1} / {slides.length}
          </span>
          <button onClick={() => { setIndex((i) => (i - 1 + slides.length) % slides.length); setPos(50); }} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#643a15]/25 bg-white text-[#47280d] hover:bg-[#eaf3dc]">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={() => { setIndex((i) => (i + 1) % slides.length); setPos(50); }} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#643a15]/25 bg-white text-[#47280d] hover:bg-[#eaf3dc]">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border-2 border-[#643a15]/15 select-none">
        <img src={mediaUrl(active.after_image_url)} alt={active.after_label} className="h-full w-full object-cover" draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <img
            src={mediaUrl(active.before_image_url)}
            alt={active.before_label}
            className={`h-full w-full object-cover ${sameSample ? 'grayscale-[82%] sepia-[45%] brightness-[0.72]' : ''}`}
            draggable={false}
          />
          <div className="absolute left-3 top-3 rounded-xl bg-[#fcfaf2]/95 px-3 py-1.5 shadow">
            <div className="text-[10px] font-extrabold uppercase text-[#643a15]">{active.before_label}</div>
            {active.before_metric && <div className="text-xs font-bold text-[#2a2e23]">{active.before_metric}</div>}
          </div>
        </div>
        <div className="absolute right-3 top-3 rounded-xl bg-[#fcfaf2]/95 px-3 py-1.5 shadow">
          <div className="text-[10px] font-extrabold uppercase text-[#3a7839]">{active.after_label}</div>
          {active.after_metric && <div className="text-xs font-bold text-[#2a2e23]">{active.after_metric}</div>}
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
          <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#5d9c04] bg-white text-[#5d9c04] shadow-xl">
            <MoveHorizontal className="h-5 w-5" />
          </div>
        </div>
        <input type="range" min={6} max={94} value={pos} onChange={(e) => setPos(Number(e.target.value))} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" aria-label="Before and after comparison" />
      </div>
      <p className="mt-3 text-xs font-medium text-[#5d6352]">{active.caption}</p>
    </div>
  );
}
