import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { AdminRoute, ProtectedRoute, PublicOnlyRoute } from './routes/Guards';
import { Navbar } from './components/layout/Navbar';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { EventsPage } from './pages/EventsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { Button, Spinner } from './components/ui/Primitives';

const AdminPage = lazy(() => import('./pages/AdminPage'));
const queryClient = new QueryClient();

function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#07090E] text-slate-100">
      <Navbar />
      <div className="flex-1"><Outlet /></div>
      <footer className="border-t border-white/[0.08] bg-[#07090E] py-6 text-center font-mono text-xs text-slate-500">
        EVENTHIVE ENGINE · ATOMIC RESERVATION ARCHITECTURE
      </footer>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="font-mono text-6xl font-extrabold text-amber-400">404</h1>
      <p className="mt-2 text-lg font-bold text-white">Route not found</p>
      <Link to="/" className="mt-5"><Button>Return to Live Box Office</Button></Link>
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
              duration: 4000,
              style: { background: '#0F1422', color: '#F8FAFC', border: '1px solid rgba(255,255,255,0.12)' },
            }}
          />
          <Routes>
            <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
            <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/" element={<EventsPage />} />
              <Route path="/bookings" element={<MyBookingsPage />} />
              <Route path="/admin" element={<AdminRoute><Suspense fallback={<div className="flex justify-center p-16"><Spinner className="h-8 w-8 text-amber-400" /></div>}><AdminPage /></Suspense></AdminRoute>} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
