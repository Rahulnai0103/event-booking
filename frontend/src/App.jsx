import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from "./components/layout/Navbar";
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { EventsPage } from './pages/EventsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { ProfilePage } from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (requireAdmin && user?.role !== 'admin') {
    return <Navigate to="/events" replace />;
  }
  return children;
}

function AppLayout() {
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = isMuted;
  }, [isMuted]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    const nextMuted = !isMuted;
    el.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && el.paused) {
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[rgb(9_7_14_/_0%)] text-slate-100 overflow-x-hidden">
      <video
        ref={videoRef}
        className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover opacity-90"
        src="/concert-bg.mp4"
        autoPlay
        loop
        muted
        playsInline
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-[rgb(9_7_14_/_0%)]"
        aria-hidden="true"
      />
      <div className="relative z-10 flex min-h-screen flex-col bg-[rgb(9_7_14_/_0%)]">
        <Navbar />
        <div className="flex-1 bg-[rgb(9_7_14_/_0%)]"><Outlet /></div>
        <footer className="border-t border-white/[0.08] bg-[#07090E]/75 backdrop-blur-md py-6 text-center font-mono text-xs text-slate-500">
          EVENTHIVE ENGINE · ATOMIC RESERVATION ARCHITECTURE
        </footer>
      </div>

      <div
        className="fixed bottom-4 right-4 z-30 flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0E131F]/90 px-2.5 py-1.5 backdrop-blur-md shadow-xl"
        role="group"
        aria-label="Ambient background video controls"
      >
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[11px] text-slate-200 hover:bg-white/10 transition-colors"
          title={isPlaying ? 'Pause background video' : 'Play background video'}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5 text-amber-400" /> : <Play className="h-3.5 w-3.5 text-emerald-400" />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>
        <span className="h-3.5 w-px bg-white/10" aria-hidden="true" />
        <button
          type="button"
          onClick={toggleMute}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[11px] text-slate-200 hover:bg-white/10 transition-colors"
          title={isMuted ? 'Unmute background audio' : 'Mute background audio'}
        >
          {isMuted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-amber-400" />}
          <span>{isMuted ? 'Muted' : 'Audio'}</span>
        </button>
      </div>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
      <p className="font-mono text-xs uppercase tracking-widest text-amber-400">404 · Route Not Found</p>
      <h1 className="text-3xl font-extrabold text-white">Signal Lost</h1>
      <p className="text-sm text-slate-400">The requested route does not exist in EventHive.</p>
      <a href="/events" className="inline-block rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400">
        Return to Events
      </a>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#0E131F',
                color: '#F8FAFC',
                border: '1px solid rgba(255,255,255,0.12)',
              },
            }}
          />
          <Routes>
            <Route path="/" element={<Navigate to="/events" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/events" element={<EventsPage />} />
              <Route path="/bookings" element={<MyBookingsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}