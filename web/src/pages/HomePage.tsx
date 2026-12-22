import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, Waves, Trash2, Bird, MapPin, Play, Youtube, X, BookOpen, Leaf, Megaphone,
} from 'lucide-react';
import { apiGet, BLOG_URL, mediaUrl } from '../lib/api';
import type { BeforeAfterSlide, GeoSummary, OverviewStats, Project, YoutubeStory } from '../types';
import { IndiaHydroMap } from '../components/IndiaHydroMap';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { EcoPledgeWall } from '../components/EcoPledgeWall';
import { TurnTheTideModal } from '../components/TurnTheTideModal';

// Real official EFI program badges downloaded from indiaenvironment.org
const efiOfficialPrograms = [
  { name: 'Lake Safari', img: '/media/efi-assets/prog-lake-safari.jpg', desc: 'An ecological tour to the lakes in our neighborhood — learn their history, geography, present day stories and more.' },
  { name: "E.F.I’s Wall-E", img: '/media/efi-assets/prog-save-water.jpg', desc: 'An awareness wall painting initiative to popularize India’s wildlife and natural habitats on public walls.' },
  { name: 'Hydrostan', img: '/media/efi-assets/prog-hydrostan.jpg', desc: 'Weekly infotainment videos with E.F.A sharing inspiring water stories from across India.' },
  { name: 'Science Badge', img: '/media/efi-assets/prog-science-badge.jpg', desc: 'School students are some of the most committed nation builders. We identify & groom young eco-leaders.' },
  { name: 'Schoolwaale', img: '/media/efi-assets/prog-schoolwale.jpg', desc: 'Introducing environment conservation to schools — rainwater harvesting, herbal gardens & leadership programs.' },
  { name: 'Cyclakes', img: '/media/efi-assets/prog-cyclakes.jpg', desc: 'Weekend cycle tours combining fitness with passion for lakes, canals & natural habitats.' },
  { name: 'ForesTree', img: '/media/efi-assets/prog-forestree.jpg', desc: 'It’s not just about planting that sapling — it’s about caring, nurturing, and watching it grow tall.' },
  { name: 'E.F.A Films', img: '/media/efi-assets/prog-documentaries.jpg', desc: 'Screening documentaries on lakes, ponds, rivers & wildlife to inspire everyday public action.' },
];

// Real field posters straight from indiaenvironment.org
const fieldPosters = [
  { img: '/media/efi-assets/poster-mumbai.jpg', caption: 'Mumbai · Mahim Causeway Beach', rot: '-rotate-2' },
  { img: '/media/efi-assets/poster-hyderabad.jpg', caption: 'Hyderabad · Lake Cleanup Drive', rot: 'rotate-1' },
  { img: '/media/efi-assets/poster-delhi.jpg', caption: 'Delhi · Yamuna Banks Action', rot: '-rotate-1' },
  { img: '/media/efi-assets/poster-chennai-7.jpg', caption: 'Chennai · Weekend Lake Care', rot: 'rotate-2' },
  { img: '/media/efi-assets/poster-pondy-4.jpg', caption: 'Puducherry · Coastal Restoration', rot: '-rotate-2' },
];

export function HomePage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [geo, setGeo] = useState<GeoSummary | null>(null);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [slides, setSlides] = useState<BeforeAfterSlide[]>([]);
  const [videos, setVideos] = useState<YoutubeStory[]>([]);
  const [activeVideo, setActiveVideo] = useState<YoutubeStory | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      apiGet<OverviewStats>('/stats/overview'),
      apiGet<GeoSummary>('/geo/summary'),
      apiGet<Project[]>('/projects/recent-with-blogs?limit=6'),
      apiGet<BeforeAfterSlide[]>('/before-after'),
      apiGet<YoutubeStory[]>('/videos?limit=6'),
    ])
      .then(([st, g, rp, sl, vd]) => {
        setStats(st);
        setGeo(g);
        setRecentProjects(rp);
        setSlides(sl);
        setVideos(vd);
      })
      .catch(console.error);
  }, []);

  return (
    <div className="paper-grain overflow-x-clip">
      {/* 1. JOYFUL, HUMAN-CRAFTED ASYMMETRIC HERO */}
      <section className="relative overflow-hidden bg-[#fcfaf2] pb-20 pt-10 sm:pt-14">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#5d9c04]/30 bg-[#eaf3dc] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#3a7839]">
              <Leaf className="h-3.5 w-3.5" /> Pan-India Volunteer Movement
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] text-[#2a2e23] sm:text-6xl">
              Volunteer for <span className="italic text-[#5d9c04]">India</span> &amp; her Environment.
            </h1>

            <p className="max-w-xl text-base leading-relaxed font-medium text-[#4a503f] sm:text-lg">
              Let’s get together over weekends to clean lakes, plant and nurture native saplings, cut down single-use plastic, and protect wildlife — young and old, side by side across India!
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link to="/rsvp" className="stamp-btn inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-extrabold uppercase tracking-wide">
                Come Volunteer — RSVP <ArrowRight className="h-4 w-4" />
              </Link>
              <button onClick={() => setReportOpen(true)} className="stamp-btn-bark inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold">
                <Megaphone className="h-4 w-4" /> Report a Water Body
              </button>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <span className="font-hand text-3xl font-bold text-[#643a15]">“Not to scare, it’s time to share!”</span>
            </div>
          </div>

          {/* Authentic REAL hero photograph from indiaenvironment.org */}
          <div className="relative lg:col-span-6">
            <div className="polaroid relative rotate-1 rounded-sm">
              <img
                src={mediaUrl('/media/efi-assets/our-projects.jpg')}
                alt="Students and young volunteers exploring a restored freshwater lake with EFI"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="mt-3 flex items-center justify-between px-1">
                <span className="font-hand text-2xl font-bold text-[#47280d]">Students discovering a revived lake!</span>
                <span className="font-mono text-[11px] font-semibold text-[#5d9c04]">#TurnTheTide</span>
              </div>
            </div>
            {/* Playful sticker badge */}
            <div className="absolute -bottom-5 -left-4 hidden -rotate-6 rounded-full border-2 border-[#643a15] bg-[#f8d775] px-5 py-3 text-center shadow-lg sm:block">
              <div className="font-display text-lg font-extrabold leading-none text-[#47280d]">Est. 2007</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#643a15]">Mud on boots!</div>
            </div>
          </div>
        </div>

        {/* Organic leaf-wave divider into green stats ribbon */}
        <div className="absolute bottom-0 left-0 right-0 leading-none">
          <svg viewBox="0 0 1440 42" preserveAspectRatio="none" className="block h-10 w-full fill-[#2e5e2a]">
            <path d="M0,18 C280,48 540,0 820,26 C1100,48 1280,4 1440,22 L1440,42 L0,42 Z" />
          </svg>
        </div>
      </section>

      {/* 2. CLEAN ECOLOGICAL IMPACT BAND (NO PRICES / NO HOURS VOLUNTEERED) */}
      <section className="bg-[#2e5e2a] py-12 text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 text-center sm:grid-cols-4 sm:px-6">
          <div>
            <div className="font-display text-5xl font-extrabold text-[#dff3be]">{stats?.waterBodiesRestored ?? 511}+</div>
            <div className="mt-1 text-xs font-bold uppercase tracking-widest text-white/90">Water Bodies Restored</div>
          </div>
          <div>
            <div className="font-display text-5xl font-extrabold text-[#dff3be]">{stats?.urbanForestsCreated ?? 113}+</div>
            <div className="mt-1 text-xs font-bold uppercase tracking-widest text-white/90">Urban Forests Created</div>
          </div>
          <div>
            <div className="font-display text-5xl font-extrabold text-[#a8dcff]">{stats?.statesCovered ?? 16}</div>
            <div className="mt-1 text-xs font-bold uppercase tracking-widest text-white/90">States &amp; UTs Active</div>
          </div>
          <div>
            <div className="font-display text-5xl font-extrabold text-[#f8d775]">{stats?.districtsCovered ?? 39}</div>
            <div className="mt-1 text-xs font-bold uppercase tracking-widest text-white/90">Districts Reached</div>
          </div>
        </div>
      </section>

      {/* 3. THE THREE W's POSTER TRIPTYCH — WATER, WASTE, WILDLIFE */}
      <section className="grid md:grid-cols-3">
        <div className="flex flex-col justify-between bg-[#dff0fa] p-10 lg:p-12">
          <div>
            <Waves className="h-10 w-10 text-[#0e5a82]" />
            <div className="mt-4 font-hand text-3xl font-bold text-[#0e5a82]">01 · Save Every Drop</div>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-[#0b354d]">Water</h2>
            <p className="mt-3 text-sm leading-relaxed font-medium text-[#1b4a66]">
              India’s lakes, ponds, kulams, and kere tanks are living sponges. We scientifically desilt, remove invasive weeds, rebuild bunds, and reconnect monsoon inlets so groundwater rises again.
            </p>
          </div>
          <Link to="/projects" className="mt-6 inline-flex w-fit items-center gap-1.5 font-bold text-[#0e5a82] hover:underline">
            See restored lakes <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-col justify-between bg-[#f8e7be] p-10 lg:p-12">
          <div>
            <Trash2 className="h-10 w-10 text-[#643a15]" />
            <div className="mt-4 font-hand text-3xl font-bold text-[#643a15]">02 · Less Plastic Daily</div>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-[#47280d]">Waste</h2>
            <p className="mt-3 text-sm leading-relaxed font-medium text-[#5c3917]">
              Clean beaches, rivers, and neighborhoods start with saying no to single-use plastic. From Samudra coastal sweeps to home waste segregation, every clean bag protects life downstream.
            </p>
          </div>
          <Link to="/programs" className="mt-6 inline-flex w-fit items-center gap-1.5 font-bold text-[#643a15] hover:underline">
            Join Samudra cleanups <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-col justify-between bg-[#dcefc5] p-10 lg:p-12">
          <div>
            <Bird className="h-10 w-10 text-[#2e5e2a]" />
            <div className="mt-4 font-hand text-3xl font-bold text-[#3a7839]">03 · Share the Earth</div>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-[#21451e]">Wildlife</h2>
            <p className="mt-3 text-sm leading-relaxed font-medium text-[#2f5a2c]">
              Every frog, painted stork, turtle, and native tree belongs beside us. We build ForesTree urban micro-forests and nesting islands so wild India thrives right next to our cities.
            </p>
          </div>
          <Link to="/rsvp" className="mt-6 inline-flex w-fit items-center gap-1.5 font-bold text-[#2e5e2a] hover:underline">
            Plant &amp; care with us <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 4. INTERACTIVE MINDSET-SHIFT ECO-PLEDGE WALL (EXCITES KIDS, STUDENTS & EVERYONE!) */}
      <EcoPledgeWall />

      {/* 5. REAL VOLUNTEER POLAROID WALL FROM INDIAENVIRONMENT.ORG */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-hand text-3xl font-bold text-[#5d9c04]">Real people. Real weekends. All across India!</span>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-[#2a2e23]">
              Snapshots from the Field
            </h2>
          </div>
          <Link to="/rsvp" className="stamp-btn rounded-full px-6 py-2.5 text-xs font-extrabold uppercase">
            Be in the Next Photo →
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {fieldPosters.map((p) => (
            <div key={p.caption} className={`polaroid ${p.rot}`}>
              <img src={mediaUrl(p.img)} alt={p.caption} className="aspect-[4/3] w-full object-cover" />
              <p className="mt-2.5 text-center font-hand text-lg font-bold text-[#47280d]">{p.caption}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. OFFICIAL E.F.I PROGRAMS WITH REAL BADGES */}
      <section className="bg-[#f3eee0] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-hand text-3xl font-bold text-[#643a15]">Something fun for every age!</span>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-[#2a2e23]">Our Initiatives</h2>
            <p className="mt-2 text-sm font-medium text-[#4f5745]">
              Cycling, wall painting, student badges, films, tree care, and lake safaris — pick your favorite way to help nature.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {efiOfficialPrograms.map((pg) => (
              <Link
                key={pg.name}
                to="/programs"
                className="poster-card poster-card-lift flex flex-col items-center rounded-2xl p-6 text-center"
              >
                <img
                  src={mediaUrl(pg.img)}
                  alt={pg.name}
                  className="h-24 w-24 rounded-full border-2 border-[#c7df9f] object-cover shadow-sm"
                />
                <h3 className="mt-4 font-display text-xl font-extrabold text-[#2a2e23]">{pg.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4f5745]">{pg.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. #TurnTheTide 2026 REAL BANNER */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border-2 border-[#0e5a82]/25 bg-white shadow-lg">
          <img
            src={mediaUrl('/media/efi-assets/efi-banner-2026.jpg')}
            alt="#TurnTheTide — Report a Water Body near you"
            className="w-full cursor-pointer object-cover"
            onClick={() => setReportOpen(true)}
          />
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#dff0fa] px-6 py-4">
            <p className="text-sm font-bold text-[#0b354d]">
              Know a neglected pond or lake in your neighborhood? Upload its details for our team to review!
            </p>
            <button onClick={() => setReportOpen(true)} className="rounded-full bg-[#0e5a82] px-6 py-2.5 text-xs font-extrabold uppercase text-white hover:bg-[#094362]">
              Report a Water Body →
            </button>
          </div>
        </div>
      </section>

      {/* 8. PAN-INDIA INTERACTIVE MAP (NATION → STATE → DISTRICT) */}
      <section id="india-map" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <span className="font-hand text-3xl font-bold text-[#5d9c04]">Not just one city — across the whole nation!</span>
          <h2 className="mt-1 font-display text-4xl font-extrabold text-[#2a2e23]">
            Explore India: State by State, District by District
          </h2>
        </div>
        {geo ? <IndiaHydroMap geo={geo} /> : <div className="poster-card h-80 animate-pulse rounded-3xl" />}
      </section>

      {/* 9. UPLOADABLE BEFORE & AFTER SLIDES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <BeforeAfterSlider slides={slides} />
      </section>

      {/* 10. RECENT PROJECTS HOSTING MULTIPLE LINKED BLOGS → EFI BLOG */}
      <section className="bg-[#eaf3dc]/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-hand text-3xl font-bold text-[#643a15]">Read the real stories from the lakebed</span>
              <h2 className="mt-1 font-display text-4xl font-extrabold text-[#2a2e23]">
                Recent Projects &amp; EFI Blog Stories
              </h2>
            </div>
            <a href={BLOG_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#0e5a82] px-5 py-2.5 text-xs font-extrabold uppercase text-white hover:bg-[#094362]">
              Visit efiblog.org <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {recentProjects.map((p) => (
              <div key={p.id} className="poster-card overflow-hidden rounded-3xl">
                <div className="grid sm:grid-cols-12">
                  <Link to={`/projects/${p.slug}`} className="relative h-48 overflow-hidden sm:col-span-5 sm:h-auto">
                    <img src={mediaUrl(p.image_url)} alt={p.title} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                    <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-[#3a7839] shadow">
                      {p.state}
                    </span>
                  </Link>
                  <div className="p-5 sm:col-span-7">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="font-mono text-[#5d9c04]">{p.chapter}</span>
                      <span className="rounded-full bg-[#eaf3dc] px-2 py-0.5 text-[#3a7839]">{p.status}</span>
                    </div>
                    <Link to={`/projects/${p.slug}`} className="mt-1.5 block font-display text-xl font-extrabold text-[#2a2e23] hover:text-[#5d9c04]">
                      {p.title}
                    </Link>
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#5d6352]">
                      <MapPin className="h-3.5 w-3.5 text-[#5d9c04]" /> {p.district || p.city}, {p.state}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs text-[#4a503f]">{p.summary}</p>
                  </div>
                </div>
                {p.stories && p.stories.length > 0 && (
                  <div className="border-t border-[#643a15]/10 bg-[#fcfaf2] px-5 py-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0e5a82]">
                      <BookOpen className="h-3.5 w-3.5" /> Read Stories on efiblog.org ({p.stories.length})
                    </div>
                    {p.stories.map((st) => (
                      <a
                        key={st.id}
                        href={`${BLOG_URL}/post/${st.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#2a2e23] ring-1 ring-[#643a15]/12 hover:bg-[#dff0fa]/50 hover:text-[#0e5a82]"
                      >
                        <span className="truncate">{st.title}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#0e5a82]" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. YOUTUBE RESTORATION STORIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-hand text-3xl font-bold text-[#643a15]">Lights, camera, conservation!</span>
            <h2 className="mt-1 flex items-center gap-2 font-display text-4xl font-extrabold text-[#2a2e23]">
              <Youtube className="h-8 w-8 text-rose-600" /> Restoration Stories on YouTube
            </h2>
          </div>
          <a href="https://www.youtube.com/@EFI" target="_blank" rel="noreferrer" className="rounded-full bg-rose-600 px-5 py-2.5 text-xs font-extrabold uppercase text-white hover:bg-rose-500">
            Subscribe @EFI ↗
          </a>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => (
            <div
              key={v.id}
              onClick={() => (v.youtube_id ? setActiveVideo(v) : window.open(v.youtube_url, '_blank', 'noopener,noreferrer'))}
              className="poster-card poster-card-lift group cursor-pointer overflow-hidden rounded-2xl"
            >
              <div className="relative aspect-video overflow-hidden">
                <img src={mediaUrl(v.thumbnail_url || '/media/images/hero-lake.jpg')} alt={v.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-rose-600 shadow-lg transition group-hover:scale-110">
                    <Play className="ml-0.5 h-6 w-6 fill-current" />
                  </div>
                </div>
                <span className="absolute bottom-2.5 right-2.5 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white">{v.duration_label}</span>
              </div>
              <div className="p-4">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">{v.state} · {v.category}</div>
                <h3 className="mt-1 font-display text-lg font-bold text-[#2a2e23]">{v.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-[#4f5745]">{v.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 12. MISSION & VISION MANIFESTO (EXACT WORDS FROM INDIAENVIRONMENT.ORG) */}
      <section className="bg-[#2e5e2a] pb-24 pt-16 text-center text-white">
        <div className="mx-auto max-w-4xl px-4">
          <div className="font-hand text-3xl text-[#c5df9e]">Our Mission &amp; Vision</div>
          <blockquote className="mt-3 font-display text-3xl font-bold italic leading-snug sm:text-4xl">
            “To motivate fellow Indians in understanding the need for conserving our natural habitats — through real-time, result-oriented volunteering.”
          </blockquote>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/rsvp" className="rounded-full bg-[#f8d775] px-8 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#3b2410] shadow-lg hover:bg-white">
              Join Us This Weekend!
            </Link>
          </div>
        </div>
      </section>

      <TurnTheTideModal open={reportOpen} onClose={() => setReportOpen(false)} />

      {activeVideo && activeVideo.youtube_id && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <div className="font-display font-bold text-[#2a2e23]">{activeVideo.title}</div>
              <button onClick={() => setActiveVideo(null)}><X className="h-5 w-5" /></button>
            </div>
            <div className="aspect-video bg-black">
              <iframe src={`https://www.youtube.com/embed/${activeVideo.youtube_id}?autoplay=1`} title={activeVideo.title} className="h-full w-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
