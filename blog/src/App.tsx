import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Masthead } from './components/Masthead';
import { HomePage } from './pages/HomePage';
import { PostDetailPage } from './pages/PostDetailPage';
import { RegionsPage } from './pages/RegionsPage';
import { HydrostanPage } from './pages/HydrostanPage';
import { ADMIN_URL, WEB_URL } from './lib/api';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('efi_blog_theme_v2');
    return saved ? saved === 'dark' : false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('efi_blog_theme_v2', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col">
        <Masthead dark={dark} onToggleTheme={() => setDark((v) => !v)} />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/post/:slug" element={<PostDetailPage />} />
            <Route path="/regions" element={<RegionsPage />} />
            <Route path="/hydrostan" element={<HydrostanPage />} />
          </Routes>
        </main>
        <footer className="mt-16 border-t py-10 text-center text-xs" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
            <span>© {new Date().getFullYear()} Search for Water! — Environmentalist Foundation of India (efiblog.org)</span>
            <div className="flex gap-5">
              <a href={WEB_URL} target="_blank" rel="noreferrer" className="hover:underline">Main Hub</a>
              <a href={ADMIN_URL} target="_blank" rel="noreferrer" className="hover:underline">Editorial Admin</a>
            </div>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}
