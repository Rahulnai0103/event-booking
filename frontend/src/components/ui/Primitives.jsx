import { Fragment, useRef, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { AlertCircle, CheckCircle2, Loader2, Minus, Plus, RefreshCw, X } from 'lucide-react';

export function Spinner({ className = 'h-4 w-4' }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}

/* Interactive Cursor-Tracking Spotlight Container */
export function SpotlightCard({ children, className = '', tabIndex }) {
  const divRef = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      tabIndex={tabIndex}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0E131F]/90 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-400/40 hover:shadow-[0_20px_50px_rgba(0,0,0,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, rgba(245, 158, 11, 0.14), transparent 45%)`,
        }}
      />
      {children}
    </div>
  );
}

export function Button({ children, variant = 'primary', loading = false, disabled = false, className = '', type = 'button', ...props }) {
  const base = 'relative inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07090E] disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]';
  const variants = {
    primary: 'bg-amber-500 text-slate-950 hover:bg-amber-400 active:scale-[0.98] shadow-[0_0_25px_rgba(245,158,11,0.28)]',
    gradient: 'bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 text-slate-950 hover:brightness-110 active:scale-[0.98] shadow-[0_0_25px_rgba(245,158,11,0.25)]',
    secondary: 'bg-white/[0.06] text-slate-200 border border-white/10 hover:bg-white/[0.12] hover:border-white/20',
    danger: 'bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500 hover:text-white active:scale-[0.98]',
    ghost: 'text-slate-400 hover:bg-white/[0.06] hover:text-white',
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
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md" />
        </Transition.Child>
        <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6">
          <div className="flex min-h-full items-end sm:items-center justify-center">
            <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0 scale-95 translate-y-3" enterTo="opacity-100 scale-100 translate-y-0" leave="ease-in duration-150" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
              <Dialog.Panel className={`w-full ${maxWidth} transform overflow-hidden rounded-2xl border border-white/15 bg-[#0F1422] p-6 text-left text-slate-100 shadow-[0_25px_70px_rgba(0,0,0,0.85)] transition-all`}>
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5 mb-5">
                  <Dialog.Title className="text-lg font-extrabold tracking-tight text-white">{title}</Dialog.Title>
                  <button type="button" onClick={onClose} aria-label="Close modal" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white">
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
    <div className="inline-flex items-center rounded-xl border border-white/15 bg-[rgb(9_7_14_/_0%)] p-1">
      <button type="button" aria-label="Decrease tickets" disabled={value <= min} onClick={() => onChange(clamp(value - 1))} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.07] text-white hover:bg-white/15 disabled:opacity-30">
        <Minus className="h-4 w-4" />
      </button>
      <input type="number" aria-label="Ticket quantity" min={min} max={max} value={value} onChange={(e) => onChange(clamp(parseInt(e.target.value, 10)))} className="w-16 border-0 bg-transparent text-center font-mono text-base font-bold text-amber-400 focus:ring-0" />
      <button type="button" aria-label="Increase tickets" disabled={value >= max} onClick={() => onChange(clamp(value + 1))} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.07] text-white hover:bg-white/15 disabled:opacity-30">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0E131F]">
      <div className="aspect-[16/10] bg-white/[0.05]" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-3/4 rounded bg-white/[0.08]" />
        <div className="h-4 w-1/2 rounded bg-white/[0.05]" />
        <div className="h-11 w-full rounded-xl bg-white/[0.08]" />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E131F]/80 px-6 py-16 text-center backdrop-blur-xl">
      {Icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/25"><Icon className="h-7 w-7" /></div>}
      <h3 className="text-xl font-extrabold text-white">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/30 bg-red-950/20 px-6 py-12 text-center">
      <AlertCircle className="mb-3 h-10 w-10 text-red-400" />
      <p className="font-semibold text-red-200">{message}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry} className="mt-4"><RefreshCw className="h-4 w-4" /> Retry</Button>}
    </div>
  );
}

export function ImageCollage({ urls = [] }) {
  const curated = [
    'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=600&q=80',
  ];
  const items = curated.map((fallback, idx) => {
    const u = urls[idx];
    return u && !u.includes('picsum.photos') ? u : fallback;
  });
  return (
    <div className="grid grid-cols-2 gap-4 p-2">
      {items.map((src, i) => (
        <div
          key={i}
          className={`group overflow-hidden rounded-2xl border border-white/15 bg-[#0F1422] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] transition-all duration-500 hover:scale-105 hover:border-amber-400/50 ${
            i % 2 === 0 ? '-rotate-2' : 'rotate-2 translate-y-4'
          }`}
        >
          <img src={src} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-xl object-cover brightness-95 group-hover:brightness-110 transition-all" />
        </div>
      ))}
    </div>
  );
}

export function SuccessCheck() {
  return (
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-[0_0_30px_rgba(16,185,129,0.25)]">
      <CheckCircle2 className="h-9 w-9" />
    </div>
  );
}
