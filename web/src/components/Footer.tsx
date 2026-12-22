import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone, Youtube, CheckCircle2 } from 'lucide-react';
import { ADMIN_URL, BLOG_URL, apiPost } from '../lib/api';

export function Footer() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const subscribe = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/subscribe', { email, source: 'web' });
      setDone(true);
      setEmail('');
    } catch {
      // ignore
    }
  };

  return (
    <footer className="relative bg-[#3b2410] text-[#f5efe0]">
      {/* Organic wave top edge */}
      <div className="absolute -top-9 left-0 right-0 overflow-hidden leading-none">
        <svg viewBox="0 0 1440 48" preserveAspectRatio="none" className="block h-10 w-full fill-[#3b2410]">
          <path d="M0,24 C240,52 480,0 720,26 C960,52 1200,4 1440,22 L1440,48 L0,48 Z" />
        </svg>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-12 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-[#fcfaf2] p-1.5">
                <img src="/efi-logo.png" alt="EFI Logo" className="h-14 w-14 object-contain" />
              </div>
              <div>
                <div className="font-display text-xl font-extrabold text-white">Environmentalist Foundation of India</div>
                <div className="font-hand text-xl text-[#c5df9e]">Whatever to water, forever.</div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#e5d9c3]">
              A non-profit, non-political trust working across India on Water, Waste, and Wildlife through real-time, result-oriented volunteering since 2007.
            </p>
            <a
              href="https://www.youtube.com/@EFI"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#5d9c04] px-4 py-2 text-xs font-bold text-white hover:bg-[#6aaf08]"
            >
              <Youtube className="h-4 w-4" /> Watch @EFI on YouTube
            </a>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#c5df9e]">Get Involved</h4>
            <ul className="space-y-2 text-sm text-[#efe6d5]">
              <li><Link to="/rsvp" className="hover:text-[#c5df9e]">Volunteer RSVP</Link></li>
              <li><Link to="/projects" className="hover:text-[#c5df9e]">Our Projects</Link></li>
              <li><Link to="/programs" className="hover:text-[#c5df9e]">Programs</Link></li>
              <li><Link to="/donate" className="hover:text-[#c5df9e]">Support E.F.I</Link></li>
              <li><Link to="/about" className="hover:text-[#c5df9e]">About Us</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#c5df9e]">EFI Network</h4>
            <ul className="space-y-2 text-sm text-[#efe6d5]">
              <li><a href={BLOG_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[#a8dcff]">EFI Blog <ArrowUpRight className="h-3.5 w-3.5" /></a></li>
              <li><a href={ADMIN_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[#c5df9e]">Admin Portal <ArrowUpRight className="h-3.5 w-3.5" /></a></li>
              <li><Link to="/impact" className="hover:text-[#c5df9e]">Impact Log</Link></li>
              <li><Link to="/contact" className="hover:text-[#c5df9e]">Contact HQ</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#c5df9e]">Join Our Weekend Alerts</h4>
            {done ? (
              <p className="flex items-center gap-2 text-sm text-[#c5df9e]"><CheckCircle2 className="h-4 w-4" /> Awesome! See you at a lake drive soon.</p>
            ) : (
              <form onSubmit={subscribe} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="flex-1 rounded-full bg-white/12 px-4 py-2.5 text-sm text-white placeholder-[#d5c5ab] outline-none ring-1 ring-white/25 focus:ring-[#c5df9e]"
                />
                <button type="submit" className="rounded-full bg-[#c5df9e] px-5 py-2.5 text-sm font-extrabold text-[#2a2e23] hover:bg-white">
                  Join In
                </button>
              </form>
            )}
            <div className="space-y-1.5 pt-2 text-xs text-[#e5d9c3]">
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c5df9e]" /> 21/11, Arundale Beach Rd, Besant Nagar, Chennai – 600090</p>
              <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-[#c5df9e]" /> +91 99402 03871 / +91 73580 61118</p>
              <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-[#c5df9e]" /> arun@indiaenvironment.org</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/15 pt-5 text-xs text-[#cbb89b] sm:flex-row">
          <span>© {new Date().getFullYear()} Environmentalist Foundation of India (indiaenvironment.org) · 12A & 80G Registered Trust</span>
          <span>Water · Waste · Wildlife</span>
        </div>
      </div>
    </footer>
  );
}
