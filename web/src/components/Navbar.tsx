import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowUpRight, Leaf } from 'lucide-react';
import { BLOG_URL } from '../lib/api';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'Our Projects' },
  { to: '/programs', label: 'Programs' },
  { to: '/rsvp', label: 'RSVP' },
  { to: '/impact', label: 'Impact Log' },
  { to: '/about', label: 'About E.F.I' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#643a15]/12 bg-[#fcfaf2]/95 backdrop-blur-md">
      {/* Slim earthy motto strip */}
      <div className="bg-[#2e5e2a] px-4 py-1.5 text-center text-[11px] font-semibold tracking-wide text-[#eef6e1]">
        “Environment conservation is No Choice, No Compulsion — It’s Common Sense.”
        <Link to="/rsvp" className="ml-2 underline decoration-[#b8d6a0] underline-offset-2 hover:text-white">
          Join a weekend drive →
        </Link>
      </div>

      <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* REAL EFI LOGO */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/efi-logo.png"
            alt="Environmentalist Foundation of India logo"
            className="h-12 w-12 shrink-0 object-contain"
          />
          <div className="leading-tight">
            <div className="font-display text-base font-extrabold tracking-tight text-[#47280d] xl:text-lg">
              E.F.I India
            </div>
            <div className="hidden text-[10px] font-bold uppercase tracking-[0.12em] text-[#5d9c04] xl:block">
              Since 2007
            </div>
          </div>
        </Link>

        {/* Clean Human Nav */}
        <nav className="hidden items-center gap-4 lg:flex xl:gap-6">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative whitespace-nowrap py-1 text-[13px] font-bold transition xl:text-sm ${
                  isActive
                    ? 'text-[#5d9c04] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:rounded-full after:bg-[#5d9c04]'
                    : 'text-[#3a3f30] hover:text-[#5d9c04]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <a
            href={BLOG_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[13px] font-bold text-[#0e5a82] hover:underline xl:text-sm"
          >
            Blog <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </nav>

        {/* Exciting Primary Volunteer CTA */}
        <div className="flex items-center gap-2.5">
          <Link
            to="/rsvp"
            className="stamp-btn hidden items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-wide sm:inline-flex"
          >
            <Leaf className="h-3.5 w-3.5" /> Volunteer RSVP
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-xl border border-[#643a15]/20 bg-white p-2 text-[#47280d] lg:hidden"
            aria-label="Toggle Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-[#643a15]/10 bg-[#fcfaf2] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-sm font-bold ${isActive ? 'bg-[#eaf3dc] text-[#3a7839]' : 'text-[#3a3f30]'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <a href={BLOG_URL} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-bold text-[#0e5a82]">
              EFI Blog (efiblog.org) <ArrowUpRight className="h-4 w-4" />
            </a>
            <Link to="/rsvp" onClick={() => setOpen(false)} className="stamp-btn mt-2 rounded-full py-2.5 text-center text-sm font-bold">
              Volunteer RSVP
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
