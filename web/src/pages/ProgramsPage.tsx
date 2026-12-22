import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Waves, Trees, Compass, Award, Bike, GraduationCap, Film, Palette, Calendar, ArrowRight } from 'lucide-react';
import { apiGet, mediaUrl } from '../lib/api';
import type { Program } from '../types';

const iconMap: Record<string, typeof Waves> = { Waves, Trees, Compass, Award, Bike, GraduationCap, Film, Palette };

export function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  useEffect(() => { apiGet<Program[]>('/programs').then(setPrograms).catch(console.error); }, []);

  return (
    <div className="hydro-bg min-h-screen px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">Water · Waste · Wildlife</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0c2329] sm:text-5xl">EFI Conservation Programs</h1>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {programs.map((pg) => {
            const Icon = iconMap[pg.icon] || Waves;
            return (
              <div key={pg.id} className="glass-card glass-card-hover overflow-hidden rounded-3xl">
                <div className="relative h-48 overflow-hidden">
                  <img src={mediaUrl(pg.image_url)} alt={pg.name} className="h-full w-full object-cover" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 font-mono text-[11px] font-bold text-teal-800 shadow">{pg.category}</span>
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white"><Icon className="h-5 w-5" /></div>
                    <h2 className="font-display text-2xl font-bold text-[#0c2329]">{pg.name}</h2>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-teal-800">{pg.tagline}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#4e6b71]">{pg.description}</p>
                  <div className="mt-4 rounded-2xl bg-[#f1f8f6] p-4 text-xs">
                    <div className="flex items-center gap-1.5 text-[#39555b]"><Calendar className="h-3.5 w-3.5 text-teal-700" /> {pg.schedule}</div>
                    <div className="mt-1 font-semibold text-emerald-800">{pg.impact_metric}</div>
                  </div>
                  <Link to="/rsvp" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:underline">
                    RSVP to participate <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
