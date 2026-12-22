import { useState, useMemo, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import indiaMap from '@svg-maps/india';
import { MapPin, ChevronRight, ArrowLeft, Waves, Trees, ArrowRight, Compass } from 'lucide-react';
import type { DistrictStat, GeoSummary, StateRegion } from '../types';

const zones = ['All', 'North', 'South', 'West', 'Central', 'East'];

// Map @svg-maps/india IDs -> backend state names
const SVG_ID_TO_STATE: Record<string, string> = {
  ap: 'Andhra Pradesh',
  ar: 'Arunachal Pradesh',
  as: 'Assam',
  br: 'Bihar',
  ct: 'Chhattisgarh',
  dl: 'Delhi NCR',
  ga: 'Goa',
  gj: 'Gujarat',
  hr: 'Haryana',
  hp: 'Himachal Pradesh',
  jk: 'Jammu & Kashmir',
  jh: 'Jharkhand',
  ka: 'Karnataka',
  kl: 'Kerala',
  mp: 'Madhya Pradesh',
  mh: 'Maharashtra',
  mn: 'Manipur',
  ml: 'Meghalaya',
  mz: 'Mizoram',
  nl: 'Nagaland',
  or: 'Odisha',
  py: 'Puducherry',
  pb: 'Punjab',
  rj: 'Rajasthan',
  sk: 'Sikkim',
  tn: 'Tamil Nadu',
  tg: 'Telangana',
  tr: 'Tripura',
  up: 'Uttar Pradesh',
  ut: 'Uttarakhand',
  wb: 'West Bengal',
};

function getFillColor(wb: number, isSelected: boolean, isHovered: boolean, dimmed: boolean): string {
  if (isSelected) return '#643a15';
  if (dimmed) return '#f1f5ea';
  if (isHovered) return wb > 0 ? '#467802' : '#d8e7c5';
  if (wb >= 100) return '#2e5e2a';
  if (wb >= 35) return '#5d9c04';
  if (wb >= 15) return '#8bc23c';
  if (wb > 0) return '#c5e296';
  return '#e9f0df';
}

export function IndiaHydroMap({ geo }: { geo: GeoSummary }) {
  const [zone, setZone] = useState('All');
  const [selectedState, setSelectedState] = useState<StateRegion | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictStat | null>(null);
  const [hovered, setHovered] = useState<{
    name: string;
    stateData: StateRegion | null;
    x: number;
    y: number;
  } | null>(null);

  const stateByName = useMemo(() => {
    const map = new Map<string, StateRegion>();
    for (const s of geo.states) map.set(s.name.toLowerCase(), s);
    return map;
  }, [geo.states]);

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

  const onSvgMove = (e: MouseEvent<SVGPathElement>, displayName: string, stateData: StateRegion | null) => {
    const wrapper = e.currentTarget.closest('.india-map-stage')?.getBoundingClientRect();
    if (!wrapper) return;
    setHovered({
      name: displayName,
      stateData,
      x: e.clientX - wrapper.left,
      y: e.clientY - wrapper.top,
    });
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb + Zone Filter Bar */}
      <div className="poster-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <button
            onClick={() => { setSelectedState(null); setSelectedDistrict(null); }}
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 transition ${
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
                className={`rounded-full px-3.5 py-1.5 transition ${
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
              <span className="rounded-full bg-[#643a15] px-3.5 py-1.5 text-white">
                {selectedDistrict.district_name}
              </span>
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
        {/* REAL ACCURATE INDIA STATE-BOUNDARY SVG MAP */}
        <div className="poster-card rounded-3xl p-5 sm:p-6 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-xl font-extrabold text-[#2a2e23]">
              Tap any state to explore districts
            </h3>
            <span className="shrink-0 rounded-full bg-[#eaf3dc] px-3 py-1 font-mono text-[11px] font-bold text-[#3a7839]">
              {visibleStates.length} Active States
            </span>
          </div>

          <div
            className="india-map-stage relative flex items-center justify-center overflow-hidden rounded-2xl border border-[#0e5a82]/15 bg-gradient-to-b from-[#e4f3fc] via-[#edf7fc] to-[#e3f2fa] px-2 py-4"
            onMouseLeave={() => setHovered(null)}
          >
            <svg
              viewBox={indiaMap.viewBox}
              className="h-[400px] w-full max-w-[430px] drop-shadow-sm sm:h-[460px]"
              role="img"
              aria-label="Interactive map of India showing EFI state restoration counts"
            >
              {indiaMap.locations.map((loc) => {
                const mappedName = SVG_ID_TO_STATE[loc.id] || loc.name;
                const stateData = stateByName.get(mappedName.toLowerCase()) || null;
                const isSelected = Boolean(selectedState && stateData && selectedState.id === stateData.id);
                const isHovered = hovered?.name === mappedName;
                const inZone = zone === 'All' || (stateData ? stateData.zone === zone : false);
                const dimmed = zone !== 'All' && !inZone;
                const wb = stateData?.water_bodies_restored ?? 0;

                return (
                  <path
                    key={loc.id}
                    d={loc.path}
                    fill={getFillColor(wb, isSelected, isHovered, dimmed)}
                    stroke={isSelected ? '#ffffff' : isHovered ? '#2a2e23' : '#4a6b35'}
                    strokeWidth={isSelected ? 2 : isHovered ? 1.4 : 0.75}
                    strokeLinejoin="round"
                    className={`transition-colors duration-150 ${stateData ? 'cursor-pointer' : 'cursor-default'}`}
                    onMouseMove={(e) => onSvgMove(e, mappedName, stateData)}
                    onMouseEnter={(e) => onSvgMove(e, mappedName, stateData)}
                    onClick={() => {
                      if (stateData) {
                        setSelectedState(stateData);
                        setSelectedDistrict(null);
                      }
                    }}
                  />
                );
              })}
            </svg>

            {/* Crisp Dynamic Tooltip */}
            {hovered && (
              <div
                className="pointer-events-none absolute z-20 min-w-[170px] rounded-xl border border-[#643a15]/20 bg-white/97 px-3.5 py-2.5 shadow-xl backdrop-blur"
                style={{
                  left: Math.min(hovered.x + 14, 240),
                  top: Math.max(hovered.y - 64, 10),
                }}
              >
                <div className="font-display text-sm font-extrabold text-[#2a2e23]">{hovered.name}</div>
                {hovered.stateData ? (
                  <div className="mt-1 space-y-0.5 text-[11px] font-bold">
                    <div className="text-[#0e5a82]">{hovered.stateData.water_bodies_restored} Water Bodies Restored</div>
                    <div className="text-[#3a7839]">{hovered.stateData.urban_forests_created} Urban Forests Created</div>
                    <div className="pt-0.5 font-mono text-[10px] font-semibold text-[#643a15]">
                      Click for {hovered.stateData.district_count} districts →
                    </div>
                  </div>
                ) : (
                  <div className="mt-0.5 text-[11px] text-[#5d6352]">Upcoming EFI chapter</div>
                )}
              </div>
            )}
          </div>

          {/* Choropleth Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-[#4a503f]">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-[#8ca66e] bg-[#e9f0df]" /> Upcoming</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#c5e296]" /> 1–14</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#8bc23c]" /> 15–34</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#5d9c04]" /> 35–99</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#2e5e2a]" /> 100+ WB</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#643a15]" /> Selected</span>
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
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#643a15]">
                    {selectedState.name} · District Report
                  </span>
                  <h3 className="font-display text-3xl font-extrabold text-[#2a2e23]">
                    {selectedDistrict.district_name}
                  </h3>
                </div>
                <MapPin className="h-6 w-6 text-[#5d9c04]" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#dff0fa] p-3.5">
                  <div className="font-display text-3xl font-extrabold text-[#0e5a82]">{selectedDistrict.water_bodies_restored}</div>
                  <div className="text-[10px] font-bold uppercase text-[#0e5a82]">Water Bodies</div>
                </div>
                <div className="rounded-xl bg-[#eaf3dc] p-3.5">
                  <div className="font-display text-3xl font-extrabold text-[#3a7839]">{selectedDistrict.urban_forests_created}</div>
                  <div className="text-[10px] font-bold uppercase text-[#3a7839]">Urban Forests</div>
                </div>
                <div className="rounded-xl bg-[#fdf1d4] p-3.5">
                  <div className="font-display text-3xl font-extrabold text-[#643a15]">{selectedDistrict.ongoing_projects}</div>
                  <div className="text-[10px] font-bold uppercase text-[#643a15]">Ongoing</div>
                </div>
              </div>
              {selectedDistrict.notes && (
                <p className="rounded-xl bg-[#fcfaf2] px-4 py-3 text-sm text-[#424737] ring-1 ring-[#643a15]/12">
                  {selectedDistrict.notes}
                </p>
              )}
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
                <span className="font-mono text-[10px] font-bold uppercase text-[#0e5a82]">
                  {selectedState.zone} India · {selectedState.chapter_tag}
                </span>
                <h3 className="font-display text-3xl font-extrabold text-[#2a2e23]">{selectedState.name}</h3>
                <p className="mt-1 text-sm text-[#4f5745]">{selectedState.summary}</p>
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-[#dff0fa] py-3">
                  <div className="font-display text-2xl font-extrabold text-[#0e5a82]">{selectedState.water_bodies_restored}</div>
                  <div className="text-[10px] font-bold text-[#0e5a82]">Water Bodies</div>
                </div>
                <div className="rounded-xl bg-[#eaf3dc] py-3">
                  <div className="font-display text-2xl font-extrabold text-[#3a7839]">{selectedState.urban_forests_created}</div>
                  <div className="text-[10px] font-bold text-[#3a7839]">Urban Forests</div>
                </div>
                <div className="rounded-xl bg-[#fdf1d4] py-3">
                  <div className="font-display text-2xl font-extrabold text-[#643a15]">{selectedState.district_count}</div>
                  <div className="text-[10px] font-bold text-[#643a15]">Districts</div>
                </div>
              </div>
              <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                {selectedState.districts.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDistrict(d)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#643a15]/12 bg-[#fcfaf2] px-4 py-2.5 text-left transition hover:border-[#5d9c04] hover:bg-[#eaf3dc]/60"
                  >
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
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#643a15]">
                  Nation → State → District
                </span>
                <h3 className="font-display text-2xl font-extrabold text-[#2a2e23]">All-India Presence</h3>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-center sm:grid-cols-4">
                <div className="rounded-xl bg-[#dff0fa] p-3">
                  <div className="font-display text-2xl font-extrabold text-[#0e5a82]">{geo.nation.water_bodies_restored}</div>
                  <div className="text-[10px] font-bold text-[#0e5a82]">Water Bodies</div>
                </div>
                <div className="rounded-xl bg-[#eaf3dc] p-3">
                  <div className="font-display text-2xl font-extrabold text-[#3a7839]">{geo.nation.urban_forests_created}</div>
                  <div className="text-[10px] font-bold text-[#3a7839]">Urban Forests</div>
                </div>
                <div className="rounded-xl bg-[#fdf1d4] p-3">
                  <div className="font-display text-2xl font-extrabold text-[#643a15]">{geo.nation.states_covered}</div>
                  <div className="text-[10px] font-bold text-[#643a15]">States/UTs</div>
                </div>
                <div className="rounded-xl bg-[#f3ede2] p-3">
                  <div className="font-display text-2xl font-extrabold text-[#47280d]">{geo.nation.districts_covered}</div>
                  <div className="text-[10px] font-bold text-[#47280d]">Districts</div>
                </div>
              </div>
              <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                {visibleStates
                  .slice()
                  .sort((a, b) => b.water_bodies_restored - a.water_bodies_restored)
                  .map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { setSelectedState(s); setSelectedDistrict(null); }}
                      className="flex w-full items-center justify-between rounded-xl border border-[#643a15]/12 bg-[#fcfaf2] px-4 py-2.5 text-left transition hover:border-[#5d9c04] hover:bg-[#eaf3dc]/50"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5d9c04] font-mono text-[10px] font-bold text-white">
                          {s.code}
                        </span>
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
