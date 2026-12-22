import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Waves, Trash2, Bird } from 'lucide-react';
import { apiGet, mediaUrl } from '../lib/api';
import type { GeoSummary } from '../types';

export function AboutPage() {
  const [geo, setGeo] = useState<GeoSummary | null>(null);
  useEffect(() => { apiGet<GeoSummary>('/geo/summary').then(setGeo).catch(console.error); }, []);

  return (
    <div className="hydro-bg min-h-screen px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">Founded 2007 · Pan-India NGO</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0c2329] sm:text-5xl">
              About Environmentalist Foundation of India
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#39555b]">
              E.F.I is a non-profit, non-political, volunteer-driven trust founded by Arun Krishnamurthy in 2007. From Tamil Nadu to Karnataka, Telangana, Maharashtra, Gujarat, Madhya Pradesh, Uttar Pradesh, Punjab, Rajasthan, Chhattisgarh, West Bengal, Odisha, Kerala, Andhra Pradesh, Delhi NCR, and Jammu & Kashmir — we unite citizens to restore India’s natural habitats.
            </p>
          </div>
          <div className="overflow-hidden rounded-[2rem] border border-teal-900/10 shadow-xl lg:col-span-6">
            <img src={mediaUrl('/media/images/volunteers-action.jpg')} alt="EFI volunteers" className="h-80 w-full object-cover" />
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: Waves, title: 'Water', text: 'Scientific lake, pond, kulam & kere revival restoring groundwater recharge and flood buffers.' },
            { icon: Trash2, title: 'Waste', text: 'Zero-dump basins and Samudra coastal cleanups led every weekend by local citizens.' },
            { icon: Bird, title: 'Wildlife', text: 'Urban native forests (ForesTree/Vana) and nesting islands sustaining biodiversity.' },
          ].map((c) => (
            <div key={c.title} className="glass-card rounded-3xl p-6">
              <c.icon className="h-6 w-6 text-teal-700" />
              <h3 className="mt-3 font-display text-xl font-bold text-[#0c2329]">{c.title}</h3>
              <p className="mt-1.5 text-sm text-[#4e6b71]">{c.text}</p>
            </div>
          ))}
        </div>

        {geo && (
          <div className="glass-card rounded-3xl p-8">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-teal-700">
              <MapPin className="h-4 w-4" /> Active Presence Across {geo.nation.states_covered} States & {geo.nation.districts_covered} Districts
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {geo.states.map((s) => (
                <span key={s.id} className="rounded-full bg-[#eef6f4] px-4 py-1.5 text-sm font-semibold text-[#0c2329] ring-1 ring-teal-200">
                  {s.name} <span className="font-mono text-xs text-teal-700">({s.water_bodies_restored})</span>
                </span>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/rsvp" className="rounded-full bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white">RSVP to Volunteer</Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                <ShieldCheck className="h-4 w-4" /> 12A & 80G Compliant
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
