import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Droplets, MapPin, ShieldCheck, Trees, Waves, Youtube } from 'lucide-react';
import { apiGet, BLOG_URL, formatLitres, mediaUrl } from '../lib/api';
import type { Project } from '../types';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    if (!slug) return;
    apiGet<Project>(`/projects/${slug}`).then(setProject).catch(console.error);
  }, [slug]);

  if (!project) return <div className="mx-auto max-w-5xl px-4 py-24 text-[#4e6b71]">Loading site details…</div>;

  return (
    <div className="hydro-bg min-h-screen px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>

        <div className="relative overflow-hidden rounded-[2rem] border border-teal-900/10 shadow-xl">
          <img src={mediaUrl(project.image_url)} alt={project.title} className="h-[340px] w-full object-cover sm:h-[420px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#062026]/85 via-[#062026]/25 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 text-white">
            <span className="rounded-full bg-white/95 px-3 py-1 font-mono text-xs font-bold text-teal-800">{project.chapter}</span>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-5xl">{project.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-teal-50">
              <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {project.district || project.city}, {project.state}</span>
              <span>· {project.partner}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: 'Basin Area', val: `${project.area_acres} ac`, icon: Waves },
            { label: 'Storage Capacity', val: formatLitres(project.capacity_liters), icon: Droplets },
            { label: 'Native Trees', val: project.trees_planted.toLocaleString('en-IN'), icon: Trees },
            { label: 'Biodiversity Score', val: `${project.biodiversity_index} / 10`, icon: ShieldCheck },
          ].map((m) => (
            <div key={m.label} className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-xs text-[#4e6b71]"><m.icon className="h-4 w-4 text-teal-700" /> {m.label}</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#0c2329]">{m.val}</div>
            </div>
          ))}
        </div>

        {project.slides && project.slides.length > 0 && <BeforeAfterSlider slides={project.slides} />}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card rounded-3xl p-7 lg:col-span-7 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0c2329]">Restoration Summary</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#39555b]">{project.summary}</p>
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0c2329]">Scientific Approach</h3>
              <div className="mt-2 space-y-2 text-sm text-[#2c4a50]">
                {project.scientific_method.split('\n').map((l, i) => (
                  <p key={i} className="rounded-xl bg-[#f1f8f6] px-4 py-2.5">{l}</p>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="glass-card rounded-3xl p-6">
              <h3 className="text-base font-bold text-[#0c2329]">Field Stories on efiblog.org</h3>
              <div className="mt-3 space-y-2.5">
                {project.relatedStories && project.relatedStories.length > 0 ? project.relatedStories.map((st) => (
                  <a key={st.id} href={`${BLOG_URL}/post/${st.slug}`} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 rounded-xl bg-[#f3f9fb] p-3.5 text-xs font-semibold text-[#0c2329] ring-1 ring-sky-200 hover:bg-sky-50">
                    <span>{st.title}</span><ArrowUpRight className="h-4 w-4 shrink-0 text-sky-700" />
                  </a>
                )) : <p className="text-xs text-[#5d7a80]">No linked stories yet. Add one via Admin → Blog CMS.</p>}
              </div>
            </div>

            {project.relatedVideos && project.relatedVideos.length > 0 && (
              <div className="glass-card rounded-3xl p-6">
                <h3 className="flex items-center gap-1.5 text-base font-bold text-[#0c2329]">
                  <Youtube className="h-4 w-4 text-rose-600" /> Video Stories
                </h3>
                <div className="mt-3 space-y-2">
                  {project.relatedVideos.map((v) => (
                    <a key={v.id} href={v.youtube_url} target="_blank" rel="noreferrer" className="block rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900 hover:bg-rose-100">
                      {v.title} ↗
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
