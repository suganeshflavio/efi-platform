import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { AdminLayout } from './components/AdminLayout';
import { DashboardPage } from './pages/DashboardPage';
import { DistrictsAdminPage } from './pages/DistrictsAdminPage';
import { ProjectsAdminPage } from './pages/ProjectsAdminPage';
import { BeforeAfterAdminPage } from './pages/BeforeAfterAdminPage';
import { VideosAdminPage } from './pages/VideosAdminPage';
import { EventsAdminPage } from './pages/EventsAdminPage';
import { VolunteersAdminPage } from './pages/VolunteersAdminPage';
import { DonationsAdminPage } from './pages/DonationsAdminPage';
import { BlogAdminPage } from './pages/BlogAdminPage';
import { BadgesAdminPage } from './pages/BadgesAdminPage';
import { LedgerAdminPage } from './pages/LedgerAdminPage';
import { MessagesAdminPage } from './pages/MessagesAdminPage';
import { SettingsAdminPage } from './pages/SettingsAdminPage';

function Gate() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#f4f8f7] text-sm text-[#4e6b71]">Loading…</div>;
  if (!user) return <LoginPage />;

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/atlas" element={<DistrictsAdminPage />} />
        <Route path="/projects" element={<ProjectsAdminPage />} />
        <Route path="/before-after" element={<BeforeAfterAdminPage />} />
        <Route path="/videos" element={<VideosAdminPage />} />
        <Route path="/events" element={<EventsAdminPage />} />
        <Route path="/volunteers" element={<VolunteersAdminPage />} />
        <Route path="/donations" element={<DonationsAdminPage />} />
        <Route path="/blog" element={<BlogAdminPage />} />
        <Route path="/badges" element={<BadgesAdminPage />} />
        <Route path="/ledger" element={<LedgerAdminPage />} />
        <Route path="/messages" element={<MessagesAdminPage />} />
        <Route path="/settings" element={<SettingsAdminPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Gate />
      </BrowserRouter>
    </AuthProvider>
  );
}
