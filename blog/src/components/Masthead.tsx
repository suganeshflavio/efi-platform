import { Link, NavLink } from 'react-router-dom';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { WEB_URL } from '../lib/api';

interface Props {
  dark: boolean;
  onToggleTheme: () => void;
}

export function Masthead({ dark, onToggleTheme }: Props) {
  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-xl"
      style={{
        backgroundColor: dark ? 'rgba(4, 9, 14, 0.85)' : 'rgba(248, 246, 240, 0.88)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img src="/efi-logo.png" alt="EFI Logo" className="h-10 w-10 object-contain" />
          <div className="leading-none">
            <div className="font-serif text-2xl tracking-tight" style={{ fontFamily: 'var(--font-serif-display)' }}>
              Search for Water<span style={{ color: 'var(--accent)' }}>!</span>
            </div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              EFI Field Journal · efiblog.org
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'underline underline-offset-8' : 'opacity-75 hover:opacity-100')}
            style={({ isActive }) => ({ color: isActive ? 'var(--accent)' : 'var(--text)' })}
          >
            Dispatches
          </NavLink>
          <NavLink
            to="/regions"
            className={({ isActive }) => (isActive ? 'underline underline-offset-8' : 'opacity-75 hover:opacity-100')}
            style={({ isActive }) => ({ color: isActive ? 'var(--accent)' : 'var(--text)' })}
          >
            #BlueGreen Regions
          </NavLink>
          <NavLink
            to="/hydrostan"
            className={({ isActive }) => (isActive ? 'underline underline-offset-8' : 'opacity-75 hover:opacity-100')}
            style={({ isActive }) => ({ color: isActive ? 'var(--accent)' : 'var(--text)' })}
          >
            Hydrostan Films
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border transition hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            title={dark ? 'Switch to Archival Paper mode' : 'Switch to Hydro Obsidian mode'}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <a
            href={WEB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
            style={{ background: 'var(--accent)', color: dark ? '#031016' : '#ffffff' }}
          >
            EFI Main <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
