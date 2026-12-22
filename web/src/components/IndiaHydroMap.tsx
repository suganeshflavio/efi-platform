import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ChevronRight, ArrowLeft, Waves, Trees, ArrowRight, Compass } from 'lucide-react';
import type { DistrictStat, GeoSummary, StateRegion } from '../types';

function projectToSvg(lat: number, lng: number): { x: number; y: number } {
  return {
    x: 34 + ((lng - 67.5) / (97.5 - 67.5)) * 332,
    y: 26 + ((36.8 - lat) / (36.8 - 7.5)) * 368,
  };
}

const zones = ['All', 'North', 'South', 'West', 'Central', 'East'];

export function IndiaHydroMap({ geo }: { geo: GeoSummary }) {
  const [zone, setZone] = useState('All');
  const [selectedState, setSelectedState] = useState<StateRegion | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictStat | null>(null);

  const visibleStates = useMemo(
    () => (zone === 'All' ? geo.states : geo.states.filter((s) => s.zone === zone)),
    [geo.states, zone]
  );

  const districtProjects = useMemo(() => {
    if (!selectedState || !selectedDistrict) return [];
    return selectedState.projects.filter(
      (p) =>
        p.district.toLowerCase() === selectedDistrict.district_name.toLowerCase() ||
        p.city.toLowerCase() === selectedDistrict.district_name.toLowerCase()
    );
  }, [selectedState, selectedDistrict]);

  return (
    <div className="space-y-4">
      <div className="poster-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <button
            onClick={() => { setSelectedState(null); setSelectedDistrict(null); }}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
              !selectedState ? 'bg-[#5d9c04] text-white' : 'bg-[#eaf3dc] text-[#3a7839] hover:bg-[#dcebc6]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" /> India
          </button>
          {selectedState && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#643a15]/50" />
              <button
                onClick={() => setSelectedDistrict(null)}
                className={`rounded-full px-3 py-1 transition ${
                  !selectedDistrict ? 'bg-[#0e5a82] text-white' : 'bg-[#dff0fa] text-[#0e5a82]'
                }`}
              >
                {selectedState.name}
              </button>
            </>
          )}
          {selectedDistrict && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#643a15]/50" />
              <span className="rounded-full bg-[#643a15] px-3 py-1 text-white">{selectedDistrict.district_name}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {zones.map((z) => (
            <button
              key={z}
              onClick={() => { setZone(z); setSelectedState(null); setSelectedDistrict(null); }}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                zone === z ? 'bg-[#643a15] text-white' : 'bg-[#f4efe2] text-[#47280d] hover:bg-[#eaf3dc]'
              }`}
            >
              {z}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Map SVG */}
        <div className="poster-card rounded-3xl p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-xl font-extrabold text-[#2a2e23]">Tap any state to explore districts</h3>
            <span className="rounded-full bg-[#eaf3dc] px-3 py-1 font-mono text-[11px] font-bold text-[#3a7839]">
              {visibleStates.length} States
            </span>
          </div>

          <div className="relative flex items-center justify-center rounded-2xl border border-[#0e5a82]/15 bg-[#dff0fa]/65 p-2">
            <svg viewBox="0 0 400 420" className="h-[360px] w-full max-w-[400px] sm:h-[400px]">
              <path
                d="M148 34 L172 32 L185 52 L202 68 L206 94 L236 108 L268 122 L305 112 L338 118 L348 134 L330 156 L308 164 L292 178 L278 166 L266 184 L268 214 L244 238 L224 268 L200 296 L186 336 L172 374 L158 366 L142 326 L124 286 L108 242 L94 202 L68 188 L56 168 L76 146 L94 128 L108 98 L124 72 L134 50 Z"
                fill="#c7df9f"
                stroke="#643a15"
                strokeWidth="1.8"
                strokeOpacity="0.65"
                strokeLinejoin="round"
              />
              {visibleStates.map((s) => {
                const { x, y } = projectToSvg(s.lat, s.lng);
                const isSel = selectedState?.id === s.id;
                const r = Math.min(16, Math.max(7.5, 5.5 + Math.sqrt(s.water_bodies_restored) * 0.72));
                return (
                  <g key={s.id} transform={`translate(${x}, ${y})`} className="cursor-pointer" onClick={() => { setSelectedState(s); setSelectedDistrict(null); }}>
                    <circle r={r + (isSel ? 5 : 2)} fill={isSel ? 'rgba(100,58,21,0.22)' : 'rgba(93,156,4,0.2)'} />
                    <circle r={r} fill={isSel ? '#643a15' : '#5d9c04'} stroke="#ffffff" strokeWidth="2" />
                    <text textAnchor="middle" dy="3.5" fontSize="7.5" fontWeight="800" fill="#ffffff">{s.code}</text>
                    <title>{s.name}: {s.water_bodies_restored} water bodies · {s.urban_forests_created} urban forests</title>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Drill-Down Inspector */}
        <div className="poster-card rounded-3xl p-6 lg:col-span-6">
          {selectedState && selectedDistrict ? (
            <div className="space-y-4">
              <button onClick={() => setSelectedDistrict(null)} className="inline-flex items-center gap-1 text-xs font-bold text-[#5d9c04] hover:underline">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to {selectedState.name} Districts
              </button>
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#643a15]">{selectedState.name} · District Report</span>
                  <h3 className="font-display text-3xl font-extrabold text-[#2a2e23]">{selectedDistrict.district_name}</h3>
                </div>
                <MapPin className="h-6 w-6 text-[#5d9c04]" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#dff0fa] p-3.5"><div className="font-display text-3xl font-extrabold text-[#0e5a82]">{selectedDistrict.water_bodies_restored}</div><div className="text-[10px] font-bold uppercase text-[#0e5a82]">Water Bodies</div></div>
                <div className="rounded-xl bg-[#eaf3dc] p-3.5"><div className="font-display text-3xl font-extrabold text-[#3a7839]">{selectedDistrict.urban_forests_created}</div><div className="text-[10px] font-bold uppercase text-[#3a7839]">Urban Forests</div></div>
                <div className="rounded-xl bg-[#fdf1d4] p-3.5"><div className="font-display text-3xl font-extrabold text-[#643a15]">{selectedDistrict.ongoing_projects}</div><div className="text-[10px] font-bold uppercase text-[#643a15]">Ongoing</div></div>
              </div>
              {selectedDistrict.notes && <p className="rounded-xl bg-[#fcfaf2] px-4 py-3 text-sm text-[#424737] ring-1 ring-[#643a15]/12">{selectedDistrict.notes}</p>}
              {districtProjects.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#643a15]">Featured Sites Here</div>
                  {districtProjects.map((p) => (
                    <Link key={p.id} to={`/projects/${p.slug}`} className="flex items-center justify-between rounded-xl border border-[#643a15]/15 bg-[#fcfaf2] px-4 py-3 text-sm font-bold text-[#2a2e23] hover:border-[#5d9c04]">
                      <span>{p.title} <span className="font-normal text-[#5d6352]">· {p.status}</span></span>
                      <ArrowRight className="h-4 w-4 text-[#5d9c04]" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : selectedState ? (
            <div className="space-y-4">
              <button onClick={() => setSelectedState(null)} className="inline-flex items-center gap-1 text-xs font-bold text-[#5d9c04] hover:underline">
                <ArrowLeft className="h-3.5 w-3.5" /> All India States
              </button>
              <div>
                <span className="font-mono text-[10px] font-bold uppercase text-[#0e5a82]">{selectedState.zone} India · {selectedState.chapter_tag}</span>
                <h3 className="font-display text-3xl font-extrabold text-[#2a2e23]">{selectedState.name}</h3>
                <p className="mt-1 text-sm text-[#4f5745]">{selectedState.summary}</p>
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-[#dff0fa] py-3"><div className="font-display text-2xl font-extrabold text-[#0e5a82]">{selectedState.water_bodies_restored}</div><div className="text-[10px] font-bold text-[#0e5a82]">Water Bodies</div></div>
                <div className="rounded-xl bg-[#eaf3dc] py-3"><div className="font-display text-2xl font-extrabold text-[#3a7839]">{selectedState.urban_forests_created}</div><div className="text-[10px] font-bold text-[#3a7839]">Urban Forests</div></div>
                <div className="rounded-xl bg-[#fdf1d4] py-3"><div className="font-display text-2xl font-extrabold text-[#643a15]">{selectedState.district_count}</div><div className="text-[10px] font-bold text-[#643a15]">Districts</div></div>
              </div>
              <div className="max-h-[245px] space-y-2 overflow-y-auto pr-1">
                {selectedState.districts.map((d) => (
                  <button key={d.id} onClick={() => setSelectedDistrict(d)} className="flex w-full items-center justify-between rounded-xl border border-[#643a15]/12 bg-[#fcfaf2] px-4 py-2.5 text-left transition hover:border-[#5d9c04] hover:bg-[#eaf3dc]/60">
                    <span className="text-sm font-bold text-[#2a2e23]">{d.district_name}</span>
                    <span className="flex items-center gap-2 font-mono text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#dff0fa] px-2 py-0.5 text-[#0e5a82]"><Waves className="h-3 w-3" /> {d.water_bodies_restored}</span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#eaf3dc] px-2 py-0.5 text-[#3a7839]"><Trees className="h-3 w-3" /> {d.urban_forests_created}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#643a15]">Nation → State → District</span>
                <h3 className="font-display text-2xl font-extrabold text-[#2a2e23]">All-India Presence</h3>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-center">
                <div className="rounded-xl bg-[#dff0fa] p-3"><div className="font-display text-2xl font-extrabold text-[#0e5a82]">{geo.nation.water_bodies_restored}</div><div className="text-[10px] font-bold text-[#0e5a82]">Water Bodies</div></div>
                <div className="rounded-xl bg-[#eaf3dc] p-3"><div className="font-display text-2xl font-extrabold text-[#3a7839]">{geo.nation.urban_forests_created}</div><div className="text-[10px] font-bold text-[#3a7839]">Urban Forests</div></div>
                <div className="rounded-xl bg-[#fdf1d4] p-3"><div className="font-display text-2xl font-extrabold text-[#643a15]">{geo.nation.states_covered}</div><div className="text-[10px] font-bold text-[#643a15]">States/UTs</div></div>
                <div className="rounded-xl bg-[#f3ede2] p-3"><div className="font-display text-2xl font-extrabold text-[#47280d]">{geo.nation.districts_covered}</div><div className="text-[10px] font-bold text-[#47280d]">Districts</div></div>
              </div>
              <div className="max-h-[290px] space-y-2 overflow-y-auto pr-1">
                {visibleStates.slice().sort((a, b) => b.water_bodies_restored - a.water_bodies_restored).map((s) => (
                  <button key={s.id} onClick={() => { setSelectedState(s); setSelectedDistrict(null); }} className="flex w-full items-center justify-between rounded-xl border border-[#643a15]/12 bg-[#fcfaf2] px-4 py-2.5 text-left transition hover:border-[#5d9c04] hover:bg-[#eaf3dc]/50">
                    <span className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5d9c04] font-mono text-[10px] font-bold text-white">{s.code}</span>
                      <span>
                        <div className="text-sm font-bold text-[#2a2e23]">{s.name}</div>
                        <div className="text-[11px] text-[#5d6352]">{s.zone} · {s.district_count} districts</div>
                      </span>
                    </span>
                    <span className="flex items-center gap-2 font-mono text-[11px] font-bold">
                      <span className="rounded-md bg-[#dff0fa] px-2 py-0.5 text-[#0e5a82]">{s.water_bodies_restored} WB</span>
                      <span className="rounded-md bg-[#eaf3dc] px-2 py-0.5 text-[#3a7839]">{s.urban_forests_created} UF</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
