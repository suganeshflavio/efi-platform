import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { Waves, Trees, MapPin, Newspaper, Images, Youtube, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';

interface DashboardData {
  geo: { wb: number; uf: number; ongoing: number; trees: number; districts: number; states: number };
  projects: { total: number; completed: number; ongoing: number };
  byCategory: Array<{ name: string; value: number }>;
  byState: Array<{ name: string; water_bodies: number; urban_forests: number }>;
  blog: { published: number; drafts: number; total_views: number };
  slidesCount: number;
  videosCount: number;
  volunteers: { total: number; verified: number };
  ledgerIntegrity: { valid: boolean; totalBlocks: number };
}

const PIE_COLORS = ['#0d7c66', '#0284c7', '#15803d', '#d97706', '#6366f1'];

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  useEffect(() => { api.get<DashboardData>('/admin/analytics/dashboard').then(setData).catch(console.error); }, []);

  if (!data) return <div className="text-sm text-[#4e6b71]">Loading pan-India overview…</div>;

  const kpis = [
    { label: 'Water Bodies Restored', value: data.geo.wb, sub: `${data.geo.states} states · ${data.geo.districts} districts`, icon: Waves, col: 'text-sky-700 bg-sky-100' },
    { label: 'Urban Forests Created', value: data.geo.uf, sub: `${data.geo.trees.toLocaleString('en-IN')} native trees`, icon: Trees, col: 'text-emerald-700 bg-emerald-100' },
    { label: 'Tracked Case Studies', value: data.projects.total, sub: `${data.projects.completed} completed · ${data.projects.ongoing} ongoing`, icon: MapPin, col: 'text-teal-700 bg-teal-100' },
    { label: 'Blog Stories', value: data.blog.published, sub: `${data.blog.total_views.toLocaleString('en-IN')} views`, icon: Newspaper, col: 'text-indigo-700 bg-indigo-100' },
    { label: 'Before/After Slides', value: data.slidesCount, sub: 'Uploadable same-angle pairs', icon: Images, col: 'text-amber-700 bg-amber-100' },
    { label: 'YouTube Stories', value: data.videosCount, sub: `${data.volunteers.total} RSVP signups`, icon: Youtube, col: 'text-rose-700 bg-rose-100' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#0c2329] sm:text-3xl">Pan-India Command Overview</h1>
        <p className="text-xs text-[#4e6b71]">District numbers dynamically drive the National India Map totals.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="panel rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4e6b71]">{k.label}</span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${k.col}`}><k.icon className="h-4 w-4" /></span>
            </div>
            <div className="mt-2 font-display text-3xl font-extrabold text-[#0c2329]">{k.value}</div>
            <div className="mt-1 text-[11px] text-[#5d7a80]">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="panel rounded-2xl p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0c2329]">Top States — Water Bodies & Urban Forests</h3>
            <Link to="/atlas" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline">Manage districts <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byState}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                <XAxis dataKey="name" stroke="#527076" fontSize={10} />
                <YAxis stroke="#527076" fontSize={11} />
                <Tooltip />
                <Bar dataKey="water_bodies" fill="#0d7c66" radius={[6, 6, 0, 0]} name="Water Bodies" />
                <Bar dataKey="urban_forests" fill="#16a34a" radius={[6, 6, 0, 0]} name="Urban Forests" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel rounded-2xl p-5 lg:col-span-4">
          <h3 className="mb-3 font-display text-base font-bold text-[#0c2329]">Projects by Category</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.byCategory} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {data.byCategory.map((_entry, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-medium text-[#39555b]">
            {data.byCategory.map((c, idx) => (
              <span key={c.name} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                {c.name} ({c.value})
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
