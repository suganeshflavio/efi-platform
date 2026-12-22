import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Droplets, Trees } from 'lucide-react';
import { apiGet, formatLitres, mediaUrl } from '../lib/api';
import type { Project } from '../types';

const categories = ['All', 'Lake Restoration', 'Pond Revival', 'Urban Wetland', 'Samudra Coast', 'ForesTree'];

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [category, setCategory] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiGet<Project[]>('/projects').then(setProjects).catch(console.error);
  }, []);

  const states = useMemo(() => ['All', ...Array.from(new Set(projects.map((p) => p.state)))], [projects]);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (stateFilter !== 'All' && p.state !== stateFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return `${p.title} ${p.state} ${p.district} ${p.city} ${p.chapter} ${p.partner}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [projects, category, stateFilter, search]);

  return (
    <div className="hydro-bg min-h-screen px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700">Pan-India Registry</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0c2329] sm:text-5xl">
          Restored Lakes, Ponds & Urban Forests
        </h1>

        <div className="glass-card mt-8 rounded-3xl p-5 space-y-4">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project, state, district, or #BlueGreen chapter…"
                className="w-full rounded-xl border border-teal-900/15 bg-white py-2.5 pl-10 pr-4 text-sm text-[#0c2329] outline-none focus:border-teal-500"
              />
            </div>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="rounded-xl border border-teal-900/15 bg-white px-4 py-2.5 text-sm font-medium text-[#0c2329] outline-none"
            >
              {states.map((s) => <option key={s} value={s}>{s === 'All' ? 'All States' : s}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === cat ? 'bg-teal-700 text-white' : 'bg-[#eef6f4] text-[#39555b] hover:bg-teal-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Link key={p.id} to={`/projects/${p.slug}`} className="glass-card glass-card-hover group flex flex-col overflow-hidden rounded-3xl">
              <div className="relative aspect-[16/10] overflow-hidden">
                <img src={mediaUrl(p.image_url)} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute left-3.5 top-3.5 rounded-full bg-white/92 px-2.5 py-0.5 font-mono text-[10px] font-bold text-teal-800 shadow">{p.state}</span>
                <span className={`absolute right-3.5 top-3.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}`}>{p.status}</span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="flex items-center gap-1 text-xs font-medium text-[#527076]">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" /> {p.district || p.city}, {p.state}
                </p>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[#0c2329] group-hover:text-teal-700">{p.title}</h3>
                <p className="mt-2 line-clamp-2 text-xs text-[#4e6b71]">{p.summary}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-4 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-sky-800"><Droplets className="h-3 w-3" /> {formatLitres(p.capacity_liters)}</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-emerald-800"><Trees className="h-3 w-3" /> {p.trees_planted.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
