import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Activity, LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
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
    `px-3.5 py-2 text-sm font-semibold transition-all rounded-lg ${
      isActive
        ? 'bg-white/[0.08] text-amber-400 border border-white/10'
        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07090E]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.4)]">
              <Ticket className="h-5 w-5" />
            </span>
            <span className="tracking-tight">Event<span className="text-amber-400">Hive</span></span>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            <NavLink to="/" end className={linkClass}>Discover</NavLink>
            <NavLink to="/bookings" className={linkClass}>My Passes</NavLink>
            {isAdmin && <NavLink to="/admin" className={linkClass}>Command Center</NavLink>}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono font-semibold text-emerald-400">
            <Activity className="h-3 w-3 animate-pulse" /> LIVE ENGINE
          </div>

          <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1.5 pr-3.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-extrabold text-slate-950">
              {initials}
            </span>
            <span className="text-sm font-semibold text-slate-200">{user?.name}</span>
            {isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <ShieldCheck className="h-3 w-3" /> Admin
              </span>
            )}
          </div>

          <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-400 hover:bg-white/[0.06] hover:text-white transition-colors">
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        <button type="button" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu" className="rounded-xl p-2 text-slate-300 hover:bg-white/10 md:hidden">
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0B0F19] px-4 py-4 space-y-2 md:hidden">
          <NavLink to="/" end onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold text-slate-200 hover:bg-white/5">Discover</NavLink>
          <NavLink to="/bookings" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold text-slate-200 hover:bg-white/5">My Passes</NavLink>
          {isAdmin && <NavLink to="/admin" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-semibold text-amber-400 hover:bg-white/5">Command Center</NavLink>}
          <div className="border-t border-white/10 pt-3 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">{user?.name}</span>
            <button type="button" onClick={handleLogout} className="text-sm font-semibold text-red-400">Sign out</button>
          </div>
        </div>
      )}
    </header>
  );
}
