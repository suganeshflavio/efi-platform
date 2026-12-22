import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Map, Waves, Images, Youtube, Calendar, Users,
  Newspaper, Award, Blocks, Inbox, Settings, LogOut, ArrowUpRight, Menu, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BLOG_URL, WEB_URL } from '../lib/api';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/atlas', label: 'India Map & Districts', icon: Map },
  { to: '/projects', label: 'Projects', icon: Waves },
  { to: '/before-after', label: 'Before & After Slides', icon: Images },
  { to: '/videos', label: 'YouTube Stories', icon: Youtube },
  { to: '/blog', label: 'Blog CMS', icon: Newspaper },
  { to: '/events', label: 'RSVP Drives', icon: Calendar },
  { to: '/volunteers', label: 'Volunteers', icon: Users },
  { to: '/badges', label: 'Eco-Badges', icon: Award },
  { to: '/ledger', label: 'Proof Ledger', icon: Blocks },
  { to: '/messages', label: 'Inbox & Subs', icon: Inbox },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center gap-2.5 px-2 pb-5 pt-1">
          <img src="/efi-logo.png" alt="EFI Logo" className="h-10 w-10 object-contain rounded-full bg-white p-0.5" />
          <div className="leading-tight">
            <div className="font-display text-sm font-extrabold text-[#0c2329]">EFI Command</div>
            <div className="font-mono text-[10px] font-semibold text-teal-700">PAN-INDIA OPS</div>
          </div>
        </div>
        <nav className="space-y-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-[#3c595f] hover:bg-teal-50 hover:text-teal-900'
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-1.5 border-t border-teal-900/10 pt-3">
        <a href={WEB_URL} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-[#39555b] hover:bg-teal-50">
          <span>Web App</span><ArrowUpRight className="h-3.5 w-3.5" />
        </a>
        <a href={BLOG_URL} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50">
          <span>EFI Blog</span><ArrowUpRight className="h-3.5 w-3.5" />
        </a>
        <div className="mt-2 rounded-xl border border-teal-900/10 bg-[#f4f9f7] p-3">
          <div className="truncate text-xs font-bold text-[#0c2329]">{user?.name}</div>
          <div className="mt-0.5 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold text-teal-700">{user?.role}</span>
            <button onClick={logout} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-rose-600">
              <LogOut className="h-3 w-3" /> Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f8f7]">
      <aside className="hidden w-64 shrink-0 border-r border-teal-900/10 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 overflow-y-auto bg-white shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setOpen(false)} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-teal-900/10 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen((v) => !v)} className="rounded-lg border border-teal-900/15 p-1.5 lg:hidden">
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <span className="font-mono text-xs font-semibold text-[#4e6b71]">
              {user?.chapter} · <span className="text-emerald-700">● Live Pan-India DB</span>
            </span>
          </div>
          <span className="hidden rounded-full bg-teal-50 px-3 py-0.5 font-mono text-[10px] font-semibold text-teal-800 ring-1 ring-teal-200 sm:inline">
            {user?.email}
          </span>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
