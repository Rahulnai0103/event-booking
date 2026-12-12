from pathlib import Path
import textwrap

FILES = {
    "frontend/package.json": """\
        {
          "name": "eventhive-frontend",
          "private": true,
          "version": "0.1.0",
          "type": "module",
          "scripts": {
            "dev": "vite",
            "build": "vite build",
            "test": "vitest"
          },
          "dependencies": {
            "@headlessui/react": "^2.1.0",
            "@tanstack/react-query": "^5.50.0",
            "axios": "^1.7.2",
            "lucide-react": "^0.400.0",
            "react": "^18.3.1",
            "react-dom": "^18.3.1",
            "react-hot-toast": "^2.4.1",
            "react-router-dom": "^6.24.0"
          },
          "devDependencies": {
            "@tailwindcss/forms": "^0.5.7",
            "@testing-library/jest-dom": "^6.4.6",
            "@testing-library/react": "^16.0.0",
            "@vitejs/plugin-react": "^4.3.1",
            "autoprefixer": "^10.4.19",
            "jsdom": "^24.1.0",
            "postcss": "^8.4.38",
            "tailwindcss": "3.4.4",
            "vite": "^5.3.1",
            "vitest": "^1.6.0"
          }
        }
    """,
    "frontend/vite.config.js": """\
        import { defineConfig } from 'vite';
        import react from '@vitejs/plugin-react';

        export default defineConfig({
          plugins: [react()],
          server: {
            port: 5173,
            proxy: {
              '/api': { target: 'http://localhost:8000', changeOrigin: true },
            },
          },
          test: {
            environment: 'jsdom',
            globals: true,
            setupFiles: './src/test/setup.js',
          },
        });
    """,
    "frontend/postcss.config.js": """\
        export default {
          plugins: { tailwindcss: {}, autoprefixer: {} },
        };
    """,
    "frontend/tailwind.config.js": """\
        import forms from '@tailwindcss/forms';

        export default {
          content: ['./index.html', './src/**/*.{js,jsx}'],
          theme: {
            extend: {
              fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
              },
              colors: {
                primary: { 50: '#EEF2FF', 100: '#E0E7FF', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA' },
                accent: { 400: '#FBBF24', 500: '#F59E0B' },
                success: { 50: '#ECFDF5', 500: '#10B981' },
                danger: { 50: '#FEF2F2', 500: '#EF4444' },
              },
            },
          },
          plugins: [forms],
        };
    """,
    "frontend/index.html": """\
        <!doctype html>
        <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <meta name="theme-color" content="#4F46E5" />
            <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎟️</text></svg>" />
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
            <title>EventHive</title>
          </head>
          <body class="bg-slate-50 text-slate-900 antialiased selection:bg-primary-100 selection:text-primary-700">
            <div id="root"></div>
            <script type="module" src="/src/main.jsx"></script>
          </body>
        </html>
    """,
    "frontend/src/index.css": """\
        @tailwind base;
        @tailwind components;
        @tailwind utilities;

        @layer base {
          html { scroll-behavior: smooth; }
          h1, h2, h3, h4 { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
        }
    """,
    "frontend/src/lib/format.js": """\
        const inrFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
        const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

        export function formatPrice(amount) {
          const num = Number(amount);
          return num === 0 ? 'Free' : inrFormatter.format(num);
        }
        export function formatCurrencyExact(amount) {
          return inrFormatter.format(Number(amount));
        }
        export function formatDateTime(iso) {
          return iso ? dateTimeFormatter.format(new Date(iso)) : '';
        }
        export function formatDateBadge(iso) {
          const d = new Date(iso);
          return { day: d.toLocaleDateString('en-IN', { day: '2-digit' }), month: d.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase() };
        }
        export function formatCountdown(iso, nowMs = Date.now()) {
          const diff = new Date(iso).getTime() - nowMs;
          if (diff <= 0) return 'Started';
          const mins = Math.floor(diff / 60000);
          if (mins < 60) return 'Starting soon';
          const hours = Math.floor(mins / 60);
          if (hours < 24) return `Starts in ${hours}h ${mins % 60}m`;
          return `Starts in ${Math.floor(hours / 24)}d ${hours % 24}h`;
        }
        export function formatBookingRef(id) {
          return `EH-${String(id).padStart(6, '0')}`;
        }
    """,
    "frontend/src/lib/categories.js": """\
        import { Music, Presentation, Trophy, Drama, Wrench, Ticket } from 'lucide-react';

        export const CATEGORIES = [
          { value: 'concert', label: 'Concert', badge: 'bg-pink-100 text-pink-800', gradient: 'from-pink-500 to-violet-500', icon: Music },
          { value: 'conference', label: 'Conference', badge: 'bg-sky-100 text-sky-800', gradient: 'from-sky-500 to-indigo-600', icon: Presentation },
          { value: 'sports', label: 'Sports', badge: 'bg-emerald-100 text-emerald-800', gradient: 'from-emerald-500 to-sky-500', icon: Trophy },
          { value: 'theatre', label: 'Theatre', badge: 'bg-violet-100 text-violet-800', gradient: 'from-violet-500 to-pink-600', icon: Drama },
          { value: 'workshop', label: 'Workshop', badge: 'bg-amber-100 text-amber-800', gradient: 'from-amber-500 to-red-500', icon: Wrench },
          { value: 'other', label: 'Other', badge: 'bg-slate-200 text-slate-700', gradient: 'from-slate-500 to-slate-700', icon: Ticket },
        ];

        export function getCategoryMeta(value) {
          return CATEGORIES.find((c) => c.value === value) || CATEGORIES[CATEGORIES.length - 1];
        }
    """,
    "frontend/src/lib/errors.js": """\
        const FRIENDLY_MESSAGES = {
          INVALID_CREDENTIALS: "That email or password doesn't look right. Please try again.",
          EMAIL_TAKEN: 'An account with this email already exists. Try signing in instead.',
          EVENT_CODE_EXISTS: 'This event code is already in use. Please choose a different one.',
          SOLD_OUT: 'Sorry, this event just sold out.',
          EVENT_STARTED: "This event has already started, so this action isn't available.",
          ALREADY_CANCELLED: 'This booking was already cancelled.',
          NOT_BOOKING_OWNER: "You don't have permission to do that.",
          FORBIDDEN: "You don't have permission to do that.",
          EVENT_NOT_FOUND: 'This event is no longer available.',
          UNAUTHENTICATED: 'Your session expired. Please sign in again.',
          INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
        };

        export function normalizeApiError(err) {
          if (!err?.response) {
            return { status: 0, code: 'NETWORK_ERROR', message: "Can't reach the server. Check your connection and retry.", fieldErrors: {} };
          }
          const { status, data } = err.response;
          const code = data?.error?.code || 'UNKNOWN_ERROR';
          const serverMsg = data?.error?.message || 'An unexpected error occurred.';
          const fieldErrors = {};
          for (const item of data?.error?.details || []) {
            if (item.field) fieldErrors[item.field] = item.message;
          }
          const message = code === 'INSUFFICIENT_SEATS' ? serverMsg : (FRIENDLY_MESSAGES[code] || serverMsg);
          return { status, code, message, fieldErrors };
        }
    """,
    "frontend/src/api/client.js": """\
        import axios from 'axios';
        import { normalizeApiError } from '../lib/errors';

        export const AUTH_STORAGE_KEY = 'eventhive.auth';

        export function readStoredAuth() {
          try {
            const raw = localStorage.getItem(AUTH_STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed?.token) return null;
            const payload = JSON.parse(atob(parsed.token.split('.')[1]));
            if (payload?.exp && Date.now() >= payload.exp * 1000) {
              localStorage.removeItem(AUTH_STORAGE_KEY);
              return null;
            }
            return parsed;
          } catch {
            localStorage.removeItem(AUTH_STORAGE_KEY);
            return null;
          }
        }

        export const apiClient = axios.create({
          baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
          headers: { 'Content-Type': 'application/json' },
        });

        apiClient.interceptors.request.use((config) => {
          const auth = readStoredAuth();
          if (auth?.token) config.headers.Authorization = `Bearer ${auth.token}`;
          return config;
        });

        apiClient.interceptors.response.use(
          (res) => res,
          (error) => {
            const url = error?.config?.url || '';
            const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');
            if (error?.response?.status === 401 && !isAuthEndpoint) {
              localStorage.removeItem(AUTH_STORAGE_KEY);
              window.dispatchEvent(new Event('eventhive:unauthorized'));
            }
            return Promise.reject(normalizeApiError(error));
          }
        );
    """,
    "frontend/src/api/endpoints.js": """\
        import { apiClient } from './client';

        export const authApi = {
          login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
          register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
        };

        export const eventsApi = {
          list: (params) => apiClient.get('/events', { params }).then((r) => r.data),
          search: (params) => apiClient.get('/events/search', { params }).then((r) => r.data),
          create: (payload) => apiClient.post('/events', payload).then((r) => r.data),
          update: (id, payload) => apiClient.put(`/events/${id}`, payload).then((r) => r.data),
          remove: (id) => apiClient.delete(`/events/${id}`),
          addSeats: (id, seats) => apiClient.post(`/events/${id}/add-seats`, { seats }).then((r) => r.data),
          book: (id, tickets) => apiClient.post(`/events/${id}/book`, { tickets }).then((r) => r.data),
        };

        export const bookingsApi = {
          mine: (status) => apiClient.get('/bookings/me', { params: status ? { status } : {} }).then((r) => r.data),
          cancel: (id) => apiClient.post(`/bookings/${id}/cancel`).then((r) => r.data),
        };
    """,
    "frontend/src/context/AuthContext.jsx": """\
        import { createContext, useCallback, useContext, useEffect, useState } from 'react';
        import { useQueryClient } from '@tanstack/react-query';
        import toast from 'react-hot-toast';
        import { AUTH_STORAGE_KEY, readStoredAuth } from '../api/client';

        const AuthContext = createContext(null);

        export function AuthProvider({ children }) {
          const [auth, setAuth] = useState(() => readStoredAuth());
          const queryClient = useQueryClient();

          const saveSession = useCallback((authOut) => {
            const next = { token: authOut.access_token, user: authOut.user };
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
            setAuth(next);
          }, []);

          const logout = useCallback((expired = false) => {
            localStorage.removeItem(AUTH_STORAGE_KEY);
            setAuth(null);
            queryClient.clear();
            if (expired) toast.error('Your session expired. Please sign in again.');
          }, [queryClient]);

          useEffect(() => {
            const onUnauth = () => logout(true);
            window.addEventListener('eventhive:unauthorized', onUnauth);
            return () => window.removeEventListener('eventhive:unauthorized', onUnauth);
          }, [logout]);

          return (
            <AuthContext.Provider value={{
              user: auth?.user || null,
              token: auth?.token || null,
              isAuthenticated: Boolean(auth?.token),
              isAdmin: auth?.user?.role === 'admin',
              saveSession,
              logout,
            }}>
              {children}
            </AuthContext.Provider>
          );
        }

        export function useAuth() {
          const ctx = useContext(AuthContext);
          if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
          return ctx;
        }
    """,
    "frontend/src/hooks/useHelpers.js": """\
        import { useEffect, useState } from 'react';

        export function useDebounce(value, delayMs = 350) {
          const [debounced, setDebounced] = useState(value);
          useEffect(() => {
            const id = setTimeout(() => setDebounced(value), delayMs);
            return () => clearTimeout(id);
          }, [value, delayMs]);
          return debounced;
        }

        export function useNow(intervalMs = 30000) {
          const [now, setNow] = useState(() => Date.now());
          useEffect(() => {
            const id = setInterval(() => setNow(Date.now()), intervalMs);
            return () => clearInterval(id);
          }, [intervalMs]);
          return now;
        }
    """,
    "frontend/src/routes/Guards.jsx": """\
        import { useEffect } from 'react';
        import { Navigate } from 'react-router-dom';
        import toast from 'react-hot-toast';
        import { useAuth } from '../context/AuthContext';

        export function ProtectedRoute({ children }) {
          const { isAuthenticated } = useAuth();
          return isAuthenticated ? children : <Navigate to="/login" replace />;
        }

        export function PublicOnlyRoute({ children }) {
          const { isAuthenticated, isAdmin } = useAuth();
          return isAuthenticated ? <Navigate to={isAdmin ? '/admin' : '/'} replace /> : children;
        }

        export function AdminRoute({ children }) {
          const { isAuthenticated, isAdmin } = useAuth();
          useEffect(() => {
            if (isAuthenticated && !isAdmin) toast.error('Admins only');
          }, [isAuthenticated, isAdmin]);
          if (!isAuthenticated) return <Navigate to="/login" replace />;
          return isAdmin ? children : <Navigate to="/" replace />;
        }
    """,
    "frontend/src/components/ui/Primitives.jsx": """\
        import { Fragment } from 'react';
        import { Dialog, Transition } from '@headlessui/react';
        import { AlertCircle, CheckCircle2, Loader2, Minus, Plus, RefreshCw, X } from 'lucide-react';

        export function Spinner({ className = 'h-4 w-4' }) {
          return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
        }

        export function Button({ children, variant = 'primary', loading = false, disabled = false, className = '', type = 'button', ...props }) {
          const base = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]';
          const variants = {
            primary: 'bg-primary-600 text-white hover:bg-primary-700 active:scale-[0.98] shadow-sm',
            gradient: 'bg-gradient-to-r from-primary-600 to-violet-600 text-white hover:from-primary-700 hover:to-violet-700 active:scale-[0.98] shadow-sm',
            secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50',
            danger: 'bg-danger-500 text-white hover:bg-red-600 active:scale-[0.98]',
            ghost: 'text-slate-600 hover:bg-slate-100',
          };
          return (
            <button type={type} disabled={disabled || loading} aria-disabled={disabled || loading} className={`${base} ${variants[variant]} ${className}`} {...props}>
              {loading && <Spinner />}
              {children}
            </button>
          );
        }

        export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
          return (
            <Transition appear show={open} as={Fragment}>
              <Dialog as="div" className="relative z-50" onClose={onClose}>
                <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0">
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" />
                </Transition.Child>
                <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6">
                  <div className="flex min-h-full items-end sm:items-center justify-center">
                    <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0 scale-95 translate-y-2" enterTo="opacity-100 scale-100 translate-y-0" leave="ease-in duration-150" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
                      <Dialog.Panel className={`w-full ${maxWidth} transform overflow-hidden rounded-2xl bg-white p-6 text-left shadow-2xl transition-all`}>
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                          <Dialog.Title className="text-lg font-bold text-slate-900">{title}</Dialog.Title>
                          <button type="button" onClick={onClose} aria-label="Close modal" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                        {children}
                      </Dialog.Panel>
                    </Transition.Child>
                  </div>
                </div>
              </Dialog>
            </Transition>
          );
        }

        export function Stepper({ value, onChange, min = 1, max = 10 }) {
          const clamp = (n) => Math.max(min, Math.min(max, Number.isFinite(n) ? Math.floor(n) : min));
          return (
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button type="button" aria-label="Decrease tickets" disabled={value <= min} onClick={() => onChange(clamp(value - 1))} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700 shadow-xs hover:bg-slate-100 disabled:opacity-40">
                <Minus className="h-4 w-4" />
              </button>
              <input type="number" aria-label="Ticket quantity" min={min} max={max} value={value} onChange={(e) => onChange(clamp(parseInt(e.target.value, 10)))} className="w-16 border-0 bg-transparent text-center font-semibold text-slate-900 focus:ring-0" />
              <button type="button" aria-label="Increase tickets" disabled={value >= max} onClick={() => onChange(clamp(value + 1))} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700 shadow-xs hover:bg-slate-100 disabled:opacity-40">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          );
        }

        export function SkeletonCard() {
          return (
            <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="aspect-[16/10] bg-slate-200" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-1/2 rounded bg-slate-100" />
                <div className="h-11 w-full rounded-xl bg-slate-200" />
              </div>
            </div>
          );
        }

        export function EmptyState({ icon: Icon, title, description, action }) {
          return (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              {Icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600"><Icon className="h-7 w-7" /></div>}
              <h3 className="text-lg font-bold text-slate-900">{title}</h3>
              {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
              {action && <div className="mt-5">{action}</div>}
            </div>
          );
        }

        export function ErrorState({ message, onRetry }) {
          return (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-danger-50 px-6 py-12 text-center">
              <AlertCircle className="mb-3 h-10 w-10 text-danger-500" />
              <p className="font-semibold text-slate-900">{message}</p>
              {onRetry && <Button variant="secondary" onClick={onRetry} className="mt-4"><RefreshCw className="h-4 w-4" /> Retry</Button>}
            </div>
          );
        }

        export function ImageCollage({ urls = [] }) {
          const seeds = ['eh-1', 'eh-2', 'eh-3', 'eh-4'];
          const items = seeds.map((s, idx) => urls[idx] || `https://picsum.photos/seed/${s}/500/350`);
          return (
            <div className="grid grid-cols-2 gap-4 p-2">
              {items.map((src, i) => (
                <div key={i} className={`overflow-hidden rounded-2xl border-4 border-white/90 shadow-xl transition-transform duration-300 hover:scale-105 ${i % 2 === 0 ? '-rotate-2' : 'rotate-2 translate-y-3'}`}>
                  <img src={src} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
                </div>
              ))}
            </div>
          );
        }

        export function SuccessCheck() {
          return (
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-50 text-success-500">
              <CheckCircle2 className="h-10 w-10" />
            </div>
          );
        }
    """,
    "frontend/src/components/layout/Navbar.jsx": """\
        import { useState } from 'react';
        import { Link, NavLink, useNavigate } from 'react-router-dom';
        import { LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
        import { useAuth } from '../../context/AuthContext';

        export function Navbar() {
          const { user, isAdmin, logout } = useAuth();
          const navigate = useNavigate();
          const [mobileOpen, setMobileOpen] = useState(false);

          const handleLogout = () => {
            logout(false);
            navigate('/login');
          };

          const initials = (user?.name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
          const linkClass = ({ isActive }) =>
            `px-3 py-2 text-sm font-semibold transition-colors border-b-2 ${isActive ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-600 hover:text-slate-900'}`;

          return (
            <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
              <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <div className="flex items-center gap-8">
                  <Link to="/" className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-violet-600 text-white shadow-sm">
                      <Ticket className="h-5 w-5" />
                    </span>
                    <span>EventHive</span>
                  </Link>
                  <nav className="hidden md:flex items-center gap-2">
                    <NavLink to="/" end className={linkClass}>Events</NavLink>
                    <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>
                    {isAdmin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
                  </nav>
                </div>

                <div className="hidden md:flex items-center gap-3">
                  <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary-600 to-violet-600 text-xs font-bold text-white">{initials}</span>
                    <span className="text-sm font-medium text-slate-800">{user?.name}</span>
                    {isAdmin && <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700"><ShieldCheck className="h-3 w-3" /> Admin</span>}
                  </div>
                  <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>

                <button type="button" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle navigation menu" className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden">
                  {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
              </div>

              {mobileOpen && (
                <div className="border-t border-slate-100 bg-white px-4 py-4 space-y-2 md:hidden">
                  <NavLink to="/" end onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">Events</NavLink>
                  <NavLink to="/bookings" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">My Bookings</NavLink>
                  {isAdmin && <NavLink to="/admin" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold text-violet-700 hover:bg-violet-50">Admin Panel</NavLink>}
                  <div className="border-t border-slate-100 pt-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">{user?.name}</span>
                    <button type="button" onClick={handleLogout} className="text-sm font-semibold text-danger-500">Logout</button>
                  </div>
                </div>
              )}
            </header>
          );
        }
    """,
    "frontend/src/components/events/EventCard.jsx": """\
        import { useState } from 'react';
        import { Calendar, Clock, MapPin } from 'lucide-react';
        import { getCategoryMeta } from '../../lib/categories';
        import { formatCountdown, formatDateBadge, formatDateTime, formatPrice } from '../../lib/format';
        import { Button } from '../ui/Primitives';

        export function EventCard({ event, nowMs, onBook }) {
          const [imgError, setImgError] = useState(false);
          const cat = getCategoryMeta(event.category);
          const CatIcon = cat.icon;
          const badge = formatDateBadge(event.start_time);

          const started = event.has_started || new Date(event.start_time).getTime() <= nowMs;
          const soldOut = event.seats_available === 0;
          const pct = event.total_seats > 0 ? Math.round((event.seats_available / event.total_seats) * 100) : 0;
          const lowSeats = !soldOut && (event.seats_available <= 5 || pct <= 10);

          const btnLabel = started ? 'Event started' : soldOut ? 'Sold out' : 'Book';

          return (
            <article tabIndex={0} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                {event.image_url && !imgError ? (
                  <img src={event.image_url} alt={event.name} loading="lazy" onError={() => setImgError(true)} className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${soldOut || started ? 'grayscale' : ''}`} />
                ) : (
                  <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${cat.gradient} text-white`}><CatIcon className="h-12 w-12 opacity-90" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                <div className="absolute left-3 top-3 rounded-xl bg-white/95 px-2.5 py-1 text-center shadow-sm">
                  <div className="text-sm font-extrabold leading-tight text-slate-900">{badge.day}</div>
                  <div className="text-[10px] font-bold tracking-wider text-primary-600">{badge.month}</div>
                </div>
                <span className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${cat.badge}`}>
                  <CatIcon className="h-3.5 w-3.5" /> {cat.label}
                </span>
                {soldOut && !started && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/45">
                    <span className="rounded-full bg-danger-500 px-4 py-1 text-xs font-extrabold tracking-widest text-white shadow-lg">SOLD OUT</span>
                  </div>
                )}
                {started && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/45">
                    <span className="rounded-full bg-slate-800 px-4 py-1 text-xs font-extrabold tracking-widest text-white shadow-lg">ENDED / LIVE NOW</span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-lg font-bold text-slate-900">{event.name}</h3>
                    <span className="shrink-0 font-semibold tabular-nums text-amber-600">{formatPrice(event.ticket_price)}</span>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-sm text-slate-600">
                    <p className="flex items-center gap-1.5 truncate"><MapPin className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{event.venue}</span></p>
                    <p className="flex items-center gap-1.5"><Calendar className="h-4 w-4 shrink-0 text-slate-400" /><span>{formatDateTime(event.start_time)}</span></p>
                    {!started && <p className="flex items-center gap-1.5 text-xs font-semibold text-primary-600"><Clock className="h-3.5 w-3.5" /><span>{formatCountdown(event.start_time, nowMs)}</span></p>}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                    <span className={soldOut ? 'text-danger-500 font-semibold' : lowSeats ? 'text-amber-600 font-semibold' : 'text-slate-500'}>
                      {soldOut ? 'Sold out' : lowSeats ? `Only ${event.seats_available} left!` : `${event.seats_available} seats left`}
                    </span>
                    <span className="text-slate-400">{event.seats_available}/{event.total_seats}</span>
                  </div>
                  <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full transition-all ${soldOut ? 'bg-danger-500' : lowSeats ? 'bg-accent-500' : 'bg-primary-600'}`} style={{ width: `${pct}%` }} />
                  </div>
                  <Button variant={started || soldOut ? 'secondary' : 'gradient'} disabled={started || soldOut} onClick={() => onBook(event)} className="w-full">{btnLabel}</Button>
                </div>
              </div>
            </article>
          );
        }
    """,
    "frontend/src/components/events/BookModal.jsx": """\
        import { useEffect, useState } from 'react';
        import { useMutation, useQueryClient } from '@tanstack/react-query';
        import { useNavigate } from 'react-router-dom';
        import toast from 'react-hot-toast';
        import { AlertCircle, Calendar, MapPin } from 'lucide-react';
        import { eventsApi } from '../../api/endpoints';
        import { formatBookingRef, formatCurrencyExact, formatDateTime, formatPrice } from '../../lib/format';
        import { Button, Modal, Stepper, SuccessCheck } from '../ui/Primitives';

        export function BookModal({ event, open, onClose }) {
          const [tickets, setTickets] = useState(1);
          const [serverError, setServerError] = useState(null);
          const [confirmedBooking, setConfirmedBooking] = useState(null);
          const queryClient = useQueryClient();
          const navigate = useNavigate();

          useEffect(() => {
            if (event) { setTickets(1); setServerError(null); setConfirmedBooking(null); }
          }, [event]);

          const mutation = useMutation({
            mutationFn: () => eventsApi.book(event.id, tickets),
            onSuccess: (booking) => {
              setConfirmedBooking(booking);
              toast.success(`Booked ${booking.tickets} ticket(s) for ${event.name}`);
              queryClient.invalidateQueries({ queryKey: ['events'] });
              queryClient.invalidateQueries({ queryKey: ['bookings'] });
            },
            onError: (err) => {
              setServerError(err.message);
              queryClient.invalidateQueries({ queryKey: ['events'] });
            },
          });

          if (!event) return null;
          const total = Number(event.ticket_price) * tickets;

          return (
            <Modal open={open} onClose={onClose} title={confirmedBooking ? 'Booking Confirmed' : 'Book Tickets'}>
              {confirmedBooking ? (
                <div className="space-y-4 text-center py-2">
                  <SuccessCheck />
                  <h4 className="text-xl font-extrabold text-slate-900">You&apos;re going to {event.name}! 🎉</h4>
                  <p className="text-sm text-slate-500">Booking Reference: <span className="font-mono font-bold text-primary-600">{formatBookingRef(confirmedBooking.id)}</span></p>
                  <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    {confirmedBooking.tickets} ticket(s) · Total paid <span className="font-bold">{formatCurrencyExact(confirmedBooking.total_price)}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <Button variant="primary" className="flex-1" onClick={() => { onClose(); navigate('/bookings'); }}>View my bookings</Button>
                    <Button variant="secondary" className="flex-1" onClick={onClose}>Keep browsing</Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <h4 className="font-bold text-slate-900">{event.name}</h4>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600"><MapPin className="h-3.5 w-3.5" /> {event.venue}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600"><Calendar className="h-3.5 w-3.5" /> {formatDateTime(event.start_time)}</p>
                    <p className="mt-2 text-xs font-semibold text-primary-600">Unit price: {formatPrice(event.ticket_price)} · {event.seats_available} seat(s) left</p>
                  </div>
                  {serverError && (
                    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-50 p-3 text-sm text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /><span>{serverError}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-sm font-semibold text-slate-800">Number of tickets</label>
                      <span className="text-xs text-slate-500">Max {event.seats_available} available</span>
                    </div>
                    <Stepper value={tickets} onChange={setTickets} min={1} max={Math.max(1, event.seats_available)} />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-primary-100 bg-primary-50/70 px-4 py-3">
                    <span className="text-sm font-semibold text-slate-700">Total payable</span>
                    <span className="text-xl font-extrabold tabular-nums text-primary-700">{formatCurrencyExact(total)}</span>
                  </div>
                  <div className="flex justify-end gap-3 pt-1">
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button variant="gradient" loading={mutation.isPending} disabled={event.seats_available === 0} onClick={() => mutation.mutate()}>Confirm booking</Button>
                  </div>
                </div>
              )}
            </Modal>
          );
        }
    """,
    "frontend/src/pages/AuthPages.jsx": """\
        import { useEffect, useState } from 'react';
        import { Link, useNavigate } from 'react-router-dom';
        import { useQueryClient } from '@tanstack/react-query';
        import { Eye, EyeOff, Lock, Mail, Ticket, User } from 'lucide-react';
        import toast from 'react-hot-toast';
        import { authApi, eventsApi } from '../api/endpoints';
        import { useAuth } from '../context/AuthContext';
        import { Button, ImageCollage } from '../components/ui/Primitives';

        function AuthShell({ title, subtitle, children }) {
          return (
            <div className="min-h-screen grid lg:grid-cols-2">
              <div className="hidden lg:flex flex-col justify-between p-12 text-white" style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 55%, #DB2777 100%)' }}>
                <div className="flex items-center gap-2.5 text-2xl font-extrabold"><Ticket className="h-7 w-7" /> EventHive</div>
                <div className="my-auto max-w-lg space-y-6">
                  <h1 className="text-4xl font-extrabold leading-tight">Your next unforgettable night starts here</h1>
                  <p className="text-white/85">Discover concerts, conferences, sports, and theatre across India with instant seat confirmation.</p>
                  <ImageCollage />
                </div>
                <p className="text-xs text-white/70">© 2026 EventHive Ticketing</p>
              </div>
              <div className="flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-8">
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                  <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
                  <div className="mt-6">{children}</div>
                </div>
              </div>
            </div>
          );
        }

        export function LoginPage() {
          useEffect(() => { document.title = 'Sign in · EventHive'; }, []);
          const [email, setEmail] = useState('');
          const [password, setPassword] = useState('');
          const [showPw, setShowPw] = useState(false);
          const [error, setError] = useState('');
          const [pending, setPending] = useState(false);
          const { saveSession } = useAuth();
          const navigate = useNavigate();
          const queryClient = useQueryClient();

          const handleSubmit = async (e) => {
            e.preventDefault();
            setError('');
            setPending(true);
            try {
              const data = await authApi.login({ email, password });
              saveSession(data);
              queryClient.prefetchQuery({ queryKey: ['events', 'list', { page: 1, page_size: 12 }], queryFn: () => eventsApi.list({ page: 1, page_size: 12 }) });
              navigate(data.user.role === 'admin' ? '/admin' : '/', { replace: true });
            } catch (err) {
              setError(err.message);
            } finally {
              setPending(false);
            }
          };

          return (
            <AuthShell title="Welcome back 👋" subtitle="Sign in to book and manage your event tickets">
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <div role="alert" className="rounded-xl border border-red-200 bg-danger-50 p-3 text-sm text-red-700">{error}</div>}
                <div>
                  <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700 mb-1">Email address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input id="login-email" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-xl border-slate-300 pl-10" />
                  </div>
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input id="login-password" type={showPw ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full rounded-xl border-slate-300 pl-10 pr-10" />
                    <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-3 text-slate-400 hover:text-slate-600">{showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  </div>
                </div>
                <Button type="submit" variant="primary" loading={pending} className="w-full">{pending ? 'Signing in…' : 'Sign in'}</Button>
                <p className="text-center text-sm text-slate-600">New here? <Link to="/register" className="font-semibold text-primary-600 hover:underline">Create an account</Link></p>
              </form>
            </AuthShell>
          );
        }

        export function RegisterPage() {
          useEffect(() => { document.title = 'Create account · EventHive'; }, []);
          const [name, setName] = useState('');
          const [email, setEmail] = useState('');
          const [password, setPassword] = useState('');
          const [confirm, setConfirm] = useState('');
          const [fieldErrors, setFieldErrors] = useState({});
          const [pending, setPending] = useState(false);
          const { saveSession } = useAuth();
          const navigate = useNavigate();

          const hasLen = password.length >= 8;
          const hasLetter = /[A-Za-z]/.test(password);
          const hasDigit = /\\d/.test(password);

          const handleSubmit = async (e) => {
            e.preventDefault();
            const errs = {};
            if (name.trim().length < 2) errs.name = 'Enter at least 2 characters.';
            if (!hasLen || !hasLetter || !hasDigit) errs.password = 'Password must be 8+ characters with a letter and a digit.';
            if (password !== confirm) errs.confirm = 'Passwords do not match.';
            setFieldErrors(errs);
            if (Object.keys(errs).length > 0) return;

            setPending(true);
            try {
              const data = await authApi.register({ name: name.trim(), email, password });
              saveSession(data);
              toast.success(`Welcome, ${data.user.name}!`);
              navigate('/', { replace: true });
            } catch (err) {
              setFieldErrors({ ...err.fieldErrors, email: err.code === 'EMAIL_TAKEN' ? err.message : err.fieldErrors?.email });
            } finally {
              setPending(false);
            }
          };

          return (
            <AuthShell title="Create your account" subtitle="Join EventHive in seconds and start booking">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-700 mb-1">Full name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input id="reg-name" type="text" required autoFocus value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border-slate-300 pl-10" />
                  </div>
                  {fieldErrors.name && <p className="mt-1 text-xs text-danger-500">{fieldErrors.name}</p>}
                </div>
                <div>
                  <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-700 mb-1">Email address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input id="reg-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border-slate-300 pl-10" />
                  </div>
                  {fieldErrors.email && <p className="mt-1 text-xs text-danger-500">{fieldErrors.email}</p>}
                </div>
                <div>
                  <label htmlFor="reg-password" className="block text-sm font-semibold text-slate-700 mb-1">Password</label>
                  <input id="reg-password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border-slate-300" />
                  <p className="mt-1 text-xs text-slate-500">8+ chars {hasLen ? '✓' : '✗'} · letter {hasLetter ? '✓' : '✗'} · number {hasDigit ? '✓' : '✗'}</p>
                  {fieldErrors.password && <p className="mt-1 text-xs text-danger-500">{fieldErrors.password}</p>}
                </div>
                <div>
                  <label htmlFor="reg-confirm" className="block text-sm font-semibold text-slate-700 mb-1">Confirm password</label>
                  <input id="reg-confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full rounded-xl border-slate-300" />
                  {fieldErrors.confirm && <p className="mt-1 text-xs text-danger-500">{fieldErrors.confirm}</p>}
                </div>
                <Button type="submit" variant="primary" loading={pending} className="w-full">{pending ? 'Creating account…' : 'Create account'}</Button>
                <p className="text-center text-sm text-slate-600">Already have an account? <Link to="/login" className="font-semibold text-primary-600 hover:underline">Sign in</Link></p>
              </form>
            </AuthShell>
          );
        }
    """,
    "frontend/src/pages/EventsPage.jsx": """\
        import { useEffect, useMemo, useState } from 'react';
        import { useQuery, keepPreviousData } from '@tanstack/react-query';
        import { useSearchParams } from 'react-router-dom';
        import { CalendarX2, Search, X } from 'lucide-react';
        import { eventsApi } from '../api/endpoints';
        import { useAuth } from '../context/AuthContext';
        import { useDebounce, useNow } from '../hooks/useHelpers';
        import { CATEGORIES } from '../lib/categories';
        import { EventCard } from '../components/events/EventCard';
        import { BookModal } from '../components/events/BookModal';
        import { Button, EmptyState, ErrorState, ImageCollage, SkeletonCard } from '../components/ui/Primitives';

        export function EventsPage() {
          useEffect(() => { document.title = 'Events · EventHive'; }, []);
          const { user } = useAuth();
          const nowMs = useNow(30000);
          const [searchParams, setSearchParams] = useSearchParams();
          const [selectedEvent, setSelectedEvent] = useState(null);

          const nameInput = searchParams.get('name') || '';
          const venueInput = searchParams.get('venue') || '';
          const category = searchParams.get('category') || '';
          const dateFrom = searchParams.get('date_from') || '';
          const dateTo = searchParams.get('date_to') || '';
          const minPrice = searchParams.get('min_price') || '';
          const maxPrice = searchParams.get('max_price') || '';
          const sort = searchParams.get('sort') || 'start_time';
          const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

          const debouncedName = useDebounce(nameInput, 350);
          const debouncedVenue = useDebounce(venueInput, 350);

          const updateParam = (key, val) => {
            const next = new URLSearchParams(searchParams);
            if (val) next.set(key, val);
            else next.delete(key);
            if (key !== 'page') next.set('page', '1');
            setSearchParams(next, { replace: true });
          };
          const clearFilters = () => setSearchParams({}, { replace: true });

          const hasFilters = Boolean(debouncedName || debouncedVenue || category || dateFrom || dateTo || minPrice || maxPrice || sort !== 'start_time');
          const queryParams = useMemo(() => {
            if (!hasFilters) return { page, page_size: 12 };
            const p = { page, page_size: 12, sort };
            if (debouncedName) p.name = debouncedName;
            if (debouncedVenue) p.venue = debouncedVenue;
            if (category) p.category = category;
            if (dateFrom) p.date_from = new Date(`${dateFrom}T00:00:00`).toISOString();
            if (dateTo) p.date_to = new Date(`${dateTo}T23:59:59.999`).toISOString();
            if (minPrice !== '') p.min_price = minPrice;
            if (maxPrice !== '') p.max_price = maxPrice;
            return p;
          }, [hasFilters, page, sort, debouncedName, debouncedVenue, category, dateFrom, dateTo, minPrice, maxPrice]);

          const { data, isLoading, isError, error, refetch } = useQuery({
            queryKey: ['events', hasFilters ? 'search' : 'list', queryParams],
            queryFn: () => (hasFilters ? eventsApi.search(queryParams) : eventsApi.list(queryParams)),
            placeholderData: keepPreviousData,
            staleTime: 30_000,
          });

          const firstName = (user?.name || 'there').split(' ')[0];
          const collageUrls = (data?.items || []).map((e) => e.image_url).filter(Boolean).slice(0, 4);

          return (
            <div>
              <section className="text-white" style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 55%, #DB2777 100%)' }}>
                <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
                  <div className="space-y-4 lg:col-span-7">
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hi {firstName} 👋 Find your next event</h1>
                    <p className="text-white/85">Browse upcoming live shows, tech summits, workshops, and matches.</p>
                    <div className="relative max-w-xl">
                      <Search className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                      <input type="text" aria-label="Search events by name" value={nameInput} onChange={(e) => updateParam('name', e.target.value)} placeholder="Search events by name…" className="w-full rounded-2xl border-0 bg-white py-3 pl-12 pr-10 text-slate-900 shadow-lg placeholder:text-slate-400" />
                      {nameInput && <button type="button" onClick={() => updateParam('name', '')} className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button type="button" onClick={clearFilters} className={`rounded-full px-3.5 py-1 text-xs font-semibold ${!hasFilters ? 'bg-white text-primary-700' : 'bg-white/15 text-white hover:bg-white/25'}`}>All</button>
                      <button type="button" onClick={() => { updateParam('min_price', '0'); updateParam('max_price', '0'); }} className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-white hover:bg-white/25">Free</button>
                      <button type="button" onClick={() => { updateParam('min_price', '0'); updateParam('max_price', '500'); }} className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-white hover:bg-white/25">Under ₹500</button>
                    </div>
                  </div>
                  <div className="hidden lg:block lg:col-span-5"><ImageCollage urls={collageUrls} /></div>
                </div>
              </section>

              <div className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6 lg:px-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => updateParam('category', '')} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${!category ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>All Categories</button>
                    {CATEGORIES.map((c) => (
                      <button key={c.value} type="button" onClick={() => updateParam('category', category === c.value ? '' : c.value)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${category === c.value ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{c.label}</button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                    <input type="text" value={venueInput} onChange={(e) => updateParam('venue', e.target.value)} placeholder="Venue…" className="rounded-xl border-slate-300 text-sm" />
                    <input type="date" value={dateFrom} onChange={(e) => updateParam('date_from', e.target.value)} className="rounded-xl border-slate-300 text-sm" />
                    <input type="date" value={dateTo} onChange={(e) => updateParam('date_to', e.target.value)} className="rounded-xl border-slate-300 text-sm" />
                    <input type="number" min="0" value={minPrice} onChange={(e) => updateParam('min_price', e.target.value)} placeholder="Min ₹" className="rounded-xl border-slate-300 text-sm" />
                    <input type="number" min="0" value={maxPrice} onChange={(e) => updateParam('max_price', e.target.value)} placeholder="Max ₹" className="rounded-xl border-slate-300 text-sm" />
                    <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="rounded-xl border-slate-300 text-sm">
                      <option value="start_time">Sort: Soonest</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="name">Name: A–Z</option>
                    </select>
                  </div>
                </div>
              </div>

              <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                {isLoading ? (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, idx) => <SkeletonCard key={idx} />)}</div>
                ) : isError ? (
                  <ErrorState message={error?.message || 'Could not load events.'} onRetry={refetch} />
                ) : data?.items?.length === 0 ? (
                  <EmptyState icon={CalendarX2} title="No events match your filters" description="Try clearing or broadening your search filters." action={hasFilters && <Button onClick={clearFilters}>Clear filters</Button>} />
                ) : (
                  <>
                    <div className="mb-5 flex items-center justify-between">
                      <p className="text-sm text-slate-600"><strong className="text-slate-900">{data.total} event(s)</strong> found</p>
                      {hasFilters && <button type="button" onClick={clearFilters} className="text-sm font-semibold text-primary-600 hover:underline">Clear filters</button>}
                    </div>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {data.items.map((ev) => <EventCard key={ev.id} event={ev} nowMs={nowMs} onBook={setSelectedEvent} />)}
                    </div>
                  </>
                )}
              </main>
              <BookModal event={selectedEvent} open={Boolean(selectedEvent)} onClose={() => setSelectedEvent(null)} />
            </div>
          );
        }
    """,
    "frontend/src/pages/MyBookingsPage.jsx": """\
        import { useEffect, useState } from 'react';
        import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
        import { Link } from 'react-router-dom';
        import toast from 'react-hot-toast';
        import { Calendar, MapPin, Ticket } from 'lucide-react';
        import { bookingsApi } from '../api/endpoints';
        import { formatBookingRef, formatCurrencyExact, formatDateTime } from '../lib/format';
        import { Button, EmptyState, ErrorState, Modal, SkeletonCard } from '../components/ui/Primitives';

        export function MyBookingsPage() {
          useEffect(() => { document.title = 'My Bookings · EventHive'; }, []);
          const [statusFilter, setStatusFilter] = useState('');
          const [cancelTarget, setCancelTarget] = useState(null);
          const queryClient = useQueryClient();

          const { data, isLoading, isError, error, refetch } = useQuery({
            queryKey: ['bookings', statusFilter],
            queryFn: () => bookingsApi.mine(statusFilter || undefined),
          });

          const cancelMutation = useMutation({
            mutationFn: (id) => bookingsApi.cancel(id),
            onSuccess: () => {
              toast.success('Booking cancelled and seats returned.');
              setCancelTarget(null);
              queryClient.invalidateQueries({ queryKey: ['bookings'] });
              queryClient.invalidateQueries({ queryKey: ['events'] });
            },
            onError: (err) => { toast.error(err.message); setCancelTarget(null); },
          });

          const items = data?.items || [];
          const confirmedItems = items.filter((b) => b.status === 'confirmed');
          const totalSpent = confirmedItems.reduce((sum, b) => sum + Number(b.total_price), 0);

          return (
            <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900">My Bookings</h1>
                  <p className="text-sm text-slate-500">{confirmedItems.length} confirmed · {formatCurrencyExact(totalSpent)} active total</p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                  {[{ label: 'All', val: '' }, { label: 'Confirmed', val: 'confirmed' }, { label: 'Cancelled', val: 'cancelled' }].map((tab) => (
                    <button key={tab.label} type="button" onClick={() => setStatusFilter(tab.val)} className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${statusFilter === tab.val ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>{tab.label}</button>
                  ))}
                </div>
              </div>

              {isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
              ) : isError ? (
                <ErrorState message={error?.message || 'Failed to load bookings.'} onRetry={refetch} />
              ) : items.length === 0 ? (
                <EmptyState icon={Ticket} title="No bookings yet" description="Explore upcoming events and grab your tickets." action={<Link to="/"><Button>Browse events</Button></Link>} />
              ) : (
                <div className="space-y-4">
                  {items.map((b) => {
                    const cancelled = b.status === 'cancelled';
                    return (
                      <div key={b.id} className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-xs sm:flex-row sm:items-center ${cancelled ? 'border-slate-200 opacity-75' : 'border-slate-200'}`}>
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary-600">{formatBookingRef(b.id)}</span>
                            <span className="text-xs text-slate-400">#{b.event.event_code}</span>
                            {cancelled ? (
                              <span className="rounded-full bg-danger-50 px-2.5 py-0.5 text-xs font-semibold text-danger-500">{b.cancel_reason === 'event_deleted' ? 'Cancelled – event deleted' : 'Cancelled'}</span>
                            ) : (
                              <span className="rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-semibold text-success-500">Confirmed</span>
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-slate-900">{b.event.name}</h3>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {b.event.venue}</span>
                            <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {formatDateTime(b.event.start_time)}</span>
                          </div>
                          <p className="text-sm font-medium text-slate-800">🎟️ {b.tickets} × {formatCurrencyExact(b.unit_price)} = <span className="font-bold">{formatCurrencyExact(b.total_price)}</span></p>
                        </div>
                        {b.can_cancel && <Button variant="danger" onClick={() => setCancelTarget(b)}>Cancel booking</Button>}
                      </div>
                    );
                  })}
                </div>
              )}

              <Modal open={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} title="Cancel this booking?">
                {cancelTarget && (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-600">{cancelTarget.tickets} ticket(s) for <strong>{cancelTarget.event.name}</strong> will be released back to available seats.</p>
                    <div className="flex justify-end gap-3">
                      <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep booking</Button>
                      <Button variant="danger" loading={cancelMutation.isPending} onClick={() => cancelMutation.mutate(cancelTarget.id)}>Confirm cancel</Button>
                    </div>
                  </div>
                )}
              </Modal>
            </main>
          );
        }
    """,
    "frontend/src/pages/AdminPage.jsx": """\
        import { useEffect, useState } from 'react';
        import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
        import toast from 'react-hot-toast';
        import { Pencil, Plus, Trash2, Users } from 'lucide-react';
        import { eventsApi } from '../api/endpoints';
        import { CATEGORIES } from '../lib/categories';
        import { formatCurrencyExact, formatDateTime } from '../lib/format';
        import { Button, EmptyState, ErrorState, Modal, SkeletonCard } from '../components/ui/Primitives';

        export default function AdminPage() {
          useEffect(() => { document.title = 'Admin · EventHive'; }, []);
          const queryClient = useQueryClient();
          const [formTarget, setFormTarget] = useState(null);
          const [seatsTarget, setSeatsTarget] = useState(null);
          const [deleteTarget, setDeleteTarget] = useState(null);

          const { data, isLoading, isError, error, refetch } = useQuery({
            queryKey: ['events', 'admin'],
            queryFn: () => eventsApi.list({ page: 1, page_size: 100 }),
          });

          const deleteMutation = useMutation({
            mutationFn: (id) => eventsApi.remove(id),
            onSuccess: () => {
              toast.success('Event deleted and confirmed bookings cancelled.');
              setDeleteTarget(null);
              queryClient.invalidateQueries({ queryKey: ['events'] });
            },
            onError: (err) => toast.error(err.message),
          });

          const events = data?.items || [];

          return (
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-900">Admin · Manage events</h1>
                  <p className="text-sm text-slate-500">Create, edit, expand seat capacity, or cancel events.</p>
                </div>
                <Button variant="primary" onClick={() => setFormTarget('create')}><Plus className="h-4 w-4" /> New event</Button>
              </div>

              {isLoading ? (
                <div className="grid gap-4 sm:grid-cols-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
              ) : isError ? (
                <ErrorState message={error?.message || 'Failed to load events.'} onRetry={refetch} />
              ) : events.length === 0 ? (
                <EmptyState title="No upcoming events" description="Create your first event to start selling tickets." action={<Button onClick={() => setFormTarget('create')}>Create event</Button>} />
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3.5">Code</th>
                        <th className="px-4 py-3.5">Event</th>
                        <th className="px-4 py-3.5">Venue</th>
                        <th className="px-4 py-3.5">Start Time</th>
                        <th className="px-4 py-3.5">Price</th>
                        <th className="px-4 py-3.5">Seats</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {events.map((ev) => (
                        <tr key={ev.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-primary-600">{ev.event_code}</td>
                          <td className="px-4 py-3.5 font-semibold text-slate-900">{ev.name}</td>
                          <td className="px-4 py-3.5 text-slate-600">{ev.venue}</td>
                          <td className="px-4 py-3.5 text-slate-600">{formatDateTime(ev.start_time)}</td>
                          <td className="px-4 py-3.5 font-semibold tabular-nums">{formatCurrencyExact(ev.ticket_price)}</td>
                          <td className="px-4 py-3.5 font-medium">{ev.seats_available} / {ev.total_seats}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex justify-end gap-2">
                              <button type="button" onClick={() => setFormTarget(ev)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                              <button type="button" onClick={() => setSeatsTarget(ev)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-primary-600 hover:bg-primary-50"><Users className="h-3.5 w-3.5" /> +Seats</button>
                              <button type="button" onClick={() => setDeleteTarget(ev)} className="inline-flex items-center rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-danger-500 hover:bg-danger-50"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <EventFormModal target={formTarget} onClose={() => setFormTarget(null)} />
              <AddSeatsModal event={seatsTarget} onClose={() => setSeatsTarget(null)} />

              <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete event?">
                {deleteTarget && (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-600">Deleting <strong>{deleteTarget.name}</strong> will remove it from listings and <span className="font-semibold text-danger-500">auto-cancel all confirmed bookings</span>.</p>
                    <div className="flex justify-end gap-3">
                      <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
                      <Button variant="danger" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(deleteTarget.id)}>Delete event</Button>
                    </div>
                  </div>
                )}
              </Modal>
            </main>
          );
        }

        function EventFormModal({ target, onClose }) {
          const isEdit = Boolean(target && target !== 'create');
          const queryClient = useQueryClient();
          const toLocalInput = (iso) => {
            if (!iso) return '';
            const d = new Date(iso);
            const pad = (n) => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
          };

          const [form, setForm] = useState({ event_code: '', name: '', description: '', venue: '', category: 'conference', start_time: '', ticket_price: '0', total_seats: '100', image_url: '' });
          const [fieldErrors, setFieldErrors] = useState({});

          useEffect(() => {
            setFieldErrors({});
            if (isEdit) {
              setForm({ event_code: target.event_code, name: target.name, description: target.description || '', venue: target.venue, category: target.category, start_time: toLocalInput(target.start_time), ticket_price: String(target.ticket_price), total_seats: String(target.total_seats), image_url: target.image_url || '' });
            } else if (target === 'create') {
              setForm({ event_code: '', name: '', description: '', venue: '', category: 'conference', start_time: '', ticket_price: '499', total_seats: '100', image_url: '' });
            }
          }, [target, isEdit]);

          const mutation = useMutation({
            mutationFn: () => {
              const isoStart = new Date(form.start_time).toISOString();
              if (!isEdit) {
                return eventsApi.create({ event_code: form.event_code.trim().toUpperCase(), name: form.name.trim(), description: form.description.trim() || null, venue: form.venue.trim(), category: form.category, start_time: isoStart, ticket_price: Number(form.ticket_price), total_seats: parseInt(form.total_seats, 10), image_url: form.image_url.trim() || null });
              }
              const patch = {};
              if (form.event_code.trim().toUpperCase() !== target.event_code) patch.event_code = form.event_code.trim().toUpperCase();
              if (form.name.trim() !== target.name) patch.name = form.name.trim();
              if ((form.description.trim() || null) !== (target.description || null)) patch.description = form.description.trim() || null;
              if (form.venue.trim() !== target.venue) patch.venue = form.venue.trim();
              if (form.category !== target.category) patch.category = form.category;
              if (toLocalInput(target.start_time) !== form.start_time) patch.start_time = isoStart;
              if (Number(form.ticket_price) !== Number(target.ticket_price)) patch.ticket_price = Number(form.ticket_price);
              if ((form.image_url.trim() || null) !== (target.image_url || null)) patch.image_url = form.image_url.trim() || null;
              return eventsApi.update(target.id, patch);
            },
            onSuccess: () => { toast.success(isEdit ? 'Event updated!' : 'Event created!'); queryClient.invalidateQueries({ queryKey: ['events'] }); onClose(); },
            onError: (err) => { const next = { ...err.fieldErrors }; if (err.code === 'EVENT_CODE_EXISTS') next.event_code = err.message; setFieldErrors(next); },
          });

          return (
            <Modal open={Boolean(target)} onClose={onClose} title={isEdit ? 'Edit Event' : 'Create Event'} maxWidth="max-w-2xl">
              <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Event Code</label>
                  <input required value={form.event_code} onChange={(e) => setForm({ ...form, event_code: e.target.value.toUpperCase() })} placeholder="CONF-2026" className="w-full rounded-xl border-slate-300 font-mono uppercase" />
                  {fieldErrors.event_code && <p className="mt-1 text-xs text-danger-500">{fieldErrors.event_code}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border-slate-300">
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Event Name</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-slate-300" />
                  {fieldErrors.name && <p className="mt-1 text-xs text-danger-500">{fieldErrors.name}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Venue</label>
                  <input required value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full rounded-xl border-slate-300" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Start Date & Time</label>
                  <input type="datetime-local" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full rounded-xl border-slate-300" />
                  {fieldErrors.start_time && <p className="mt-1 text-xs text-danger-500">{fieldErrors.start_time}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Ticket Price (₹)</label>
                  <input type="number" step="0.01" min="0" required value={form.ticket_price} onChange={(e) => setForm({ ...form, ticket_price: e.target.value })} className="w-full rounded-xl border-slate-300" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Total Seats</label>
                  <input type="number" min="1" disabled={isEdit} required value={form.total_seats} onChange={(e) => setForm({ ...form, total_seats: e.target.value })} className="w-full rounded-xl border-slate-300 disabled:bg-slate-100" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Image URL (optional)</label>
                  <input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://picsum.photos/seed/CONF-2026/800/500" className="w-full rounded-xl border-slate-300" />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                  <Button variant="secondary" onClick={onClose}>Cancel</Button>
                  <Button type="submit" variant="primary" loading={mutation.isPending}>{isEdit ? 'Save changes' : 'Create event'}</Button>
                </div>
              </form>
            </Modal>
          );
        }

        function AddSeatsModal({ event, onClose }) {
          const [seats, setSeats] = useState(25);
          const queryClient = useQueryClient();
          const mutation = useMutation({
            mutationFn: () => eventsApi.addSeats(event.id, Number(seats)),
            onSuccess: (updated) => { toast.success(`Added seats! Total capacity is now ${updated.total_seats}.`); queryClient.invalidateQueries({ queryKey: ['events'] }); onClose(); },
            onError: (err) => toast.error(err.message),
          });
          if (!event) return null;
          return (
            <Modal open={Boolean(event)} onClose={onClose} title={`Add Seats · ${event.name}`}>
              <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Seats to add (1–100,000)</label>
                  <input type="number" min="1" max="100000" step="1" required value={seats} onChange={(e) => setSeats(parseInt(e.target.value, 10) || 1)} className="w-full rounded-xl border-slate-300" />
                  <p className="mt-1.5 text-xs text-slate-500">Preview: {event.total_seats} → <strong>{event.total_seats + (Number(seats) || 0)}</strong> total seats</p>
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="secondary" onClick={onClose}>Cancel</Button>
                  <Button type="submit" variant="primary" loading={mutation.isPending}>Add seats</Button>
                </div>
              </form>
            </Modal>
          );
        }
    """,
    "frontend/src/App.jsx": """\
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
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <div className="flex-1"><Outlet /></div>
              <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">EventHive · Fast, atomic event ticket booking</footer>
            </div>
          );
        }

        function NotFoundPage() {
          return (
            <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
              <h1 className="text-5xl font-extrabold text-primary-600">404</h1>
              <p className="mt-2 text-lg font-bold text-slate-900">Page not found</p>
              <Link to="/" className="mt-5"><Button>Back to events</Button></Link>
            </div>
          );
        }

        export default function App() {
          return (
            <QueryClientProvider client={queryClient}>
              <AuthProvider>
                <BrowserRouter>
                  <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
                  <Routes>
                    <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
                    <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
                    <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                      <Route path="/" element={<EventsPage />} />
                      <Route path="/bookings" element={<MyBookingsPage />} />
                      <Route path="/admin" element={<AdminRoute><Suspense fallback={<div className="flex justify-center p-16"><Spinner className="h-8 w-8 text-primary-600" /></div>}><AdminPage /></Suspense></AdminRoute>} />
                    </Route>
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </BrowserRouter>
              </AuthProvider>
            </QueryClientProvider>
          );
        }
    """,
    "frontend/src/main.jsx": """\
        import React from 'react';
        import ReactDOM from 'react-dom/client';
        import App from './App';
        import './index.css';

        ReactDOM.createRoot(document.getElementById('root')).render(
          <React.StrictMode>
            <App />
          </React.StrictMode>
        );
    """,
    "frontend/src/test/setup.js": "import '@testing-library/jest-dom';\n",
    "frontend/src/test/app.test.jsx": """\
        import { render, screen, fireEvent } from '@testing-library/react';
        import { describe, it, expect } from 'vitest';
        import { EventCard } from '../components/events/EventCard';
        import { Stepper } from '../components/ui/Primitives';

        describe('EventHive UI components', () => {
          it('F-05: disables Book button when sold out', () => {
            const ev = { id: 1, event_code: 'SOLD-1', name: 'Sold Out Show', venue: 'Mumbai', category: 'concert', start_time: new Date(Date.now() + 86400_000).toISOString(), ticket_price: 999, total_seats: 100, seats_available: 0, has_started: false };
            render(<EventCard event={ev} nowMs={Date.now()} onBook={() => {}} />);
            expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
          });

          it('F-06: Stepper clamps between 1 and max', () => {
            let val = 2;
            render(<Stepper value={val} max={4} onChange={(next) => { val = next; }} />);
            fireEvent.click(screen.getByLabelText(/increase tickets/i));
            expect(val).toBe(3);
          });
        });
    """,
}

for rel, content in FILES.items():
    p = Path(rel)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(textwrap.dedent(content), encoding="utf-8")

print("STEP 6 COMPLETE: Complete React + Tailwind frontend created!")	