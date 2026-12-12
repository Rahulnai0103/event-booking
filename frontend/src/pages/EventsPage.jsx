import { useEffect, useMemo, useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, CalendarX2, Flame, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { eventsApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useDebounce, useNow } from '../hooks/useHelpers';
import { CATEGORIES } from '../lib/categories';
import { formatDateTime, formatPrice } from '../lib/format';
import { EventCard } from '../components/events/EventCard';
import { BookModal } from '../components/events/BookModal';
import { Button, EmptyState, ErrorState, ImageCollage, SkeletonCard } from '../components/ui/Primitives';

export function EventsPage() {
  useEffect(() => { document.title = 'Discover · EventHive Live Box Office'; }, []);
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
    if (val !== '' && val !== null && val !== undefined) next.set(key, val);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next, { replace: true });
  };
  const clearFilters = () => setSearchParams({}, { replace: true });

  const hasFilters = Boolean(debouncedName || debouncedVenue || category || dateFrom || dateTo || minPrice !== '' || maxPrice !== '' || sort !== 'start_time');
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

  const firstName = (user?.name || 'Guest').split(' ')[0];
  const items = data?.items || [];
  const spotlightEvent = items.find((e) => e.seats_available > 0 && !e.has_started) || items[0];
  const collageUrls = items.map((e) => e.image_url).filter(Boolean).slice(0, 4);

  return (
    <div className="bg-[#07090E] min-h-screen">
      {/* Spatial Cyber-Grid Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.08] bg-spatial-grid">
        {/* Ambient Aurora Lights */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-amber-500/15 blur-[120px] animate-aurora" />
        <div className="pointer-events-none absolute right-0 top-10 h-[380px] w-[380px] rounded-full bg-indigo-600/20 blur-[120px] animate-aurora-delayed" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 font-mono text-xs font-semibold tracking-wider text-amber-300 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>REAL-TIME ATOMIC TICKETING · ZERO OVERSALE GUARANTEE</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
              Welcome, {firstName}. <br />
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                Experience Live.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-400">
              Instant seat locks, verified venues, and digital passes for India&apos;s flagship concerts, tech summits, and arena events.
            </p>

            {/* Luminous Search Input */}
            <div className="relative max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-amber-400" />
              <input
                type="text"
                aria-label="Search events by name"
                value={nameInput}
                onChange={(e) => updateParam('name', e.target.value)}
                placeholder="Search artists, tech summits, sports finals…"
                className="w-full rounded-2xl border border-white/15 bg-[#0F1422]/90 py-3.5 pl-12 pr-11 text-white shadow-[0_10px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl placeholder:text-slate-500 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
              />
              {nameInput && (
                <button type="button" onClick={() => updateParam('name', '')} className="absolute right-3.5 top-3.5 rounded-lg p-0.5 text-slate-400 hover:bg-white/10 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Quick Filter Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" onClick={clearFilters} className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${!hasFilters ? 'bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.35)]' : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'}`}>All Shows</button>
              <button type="button" onClick={() => { const n = new URLSearchParams(searchParams); n.set('min_price', '0'); n.set('max_price', '0'); n.set('page', '1'); setSearchParams(n); }} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10">Free Entry</button>
              <button type="button" onClick={() => { const n = new URLSearchParams(searchParams); n.set('min_price', '0'); n.set('max_price', '500'); n.set('page', '1'); setSearchParams(n); }} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10">Under ₹500</button>
              <button type="button" onClick={() => updateParam('category', 'concert')} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10">Concerts</button>
              <button type="button" onClick={() => updateParam('category', 'conference')} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10">Conferences</button>
            </div>
          </div>

          {/* Right Bento Stage: Collage + Featured Spotlight Card */}
          <div className="hidden lg:block lg:col-span-5 space-y-4">
            <ImageCollage urls={collageUrls} />
            {spotlightEvent && (
              <div className="flex items-center justify-between rounded-2xl border border-amber-400/25 bg-[#0F1422]/90 p-4 backdrop-blur-xl shadow-2xl">
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-400">
                    <Flame className="h-3.5 w-3.5 text-orange-400" /> Featured Headliner
                  </div>
                  <div className="mt-0.5 text-sm font-extrabold text-white">{spotlightEvent.name}</div>
                  <div className="text-xs text-slate-400">{spotlightEvent.venue} · {formatDateTime(spotlightEvent.start_time)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(spotlightEvent)}
                  className="flex items-center gap-1 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition"
                >
                  {formatPrice(spotlightEvent.ticket_price)} <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Floating Glass Filter Command Bar */}
      <div className="sticky top-16 z-30 border-b border-white/[0.08] bg-[#090D16]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-slate-500 mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" /> Filter:
            </span>
            <button type="button" onClick={() => updateParam('category', '')} className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${!category ? 'bg-amber-500 text-slate-950' : 'bg-white/[0.05] text-slate-300 hover:bg-white/10'}`}>All</button>
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => updateParam('category', category === c.value ? '' : c.value)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    category === c.value ? 'bg-amber-500 text-slate-950' : 'bg-white/[0.05] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {c.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <input type="text" value={venueInput} onChange={(e) => updateParam('venue', e.target.value)} placeholder="Venue or city…" className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:ring-amber-400/20" />
            <input type="date" value={dateFrom} onChange={(e) => updateParam('date_from', e.target.value)} className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-slate-200 focus:border-amber-400" />
            <input type="date" value={dateTo} onChange={(e) => updateParam('date_to', e.target.value)} className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-slate-200 focus:border-amber-400" />
            <input type="number" min="0" value={minPrice} onChange={(e) => updateParam('min_price', e.target.value)} placeholder="Min ₹" className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-white placeholder:text-slate-500 focus:border-amber-400" />
            <input type="number" min="0" value={maxPrice} onChange={(e) => updateParam('max_price', e.target.value)} placeholder="Max ₹" className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-white placeholder:text-slate-500 focus:border-amber-400" />
            <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="rounded-xl border-white/10 bg-[#0F1422] text-sm font-semibold text-slate-200 focus:border-amber-400">
              <option value="start_time">Sort: Upcoming Date</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name">Name: A–Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Event Grid */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, idx) => <SkeletonCard key={idx} />)}</div>
        ) : isError ? (
          <ErrorState message={error?.message || 'Could not load events.'} onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState icon={CalendarX2} title="No matching events" description="Clear your active filters to explore all scheduled events." action={hasFilters && <Button onClick={clearFilters}>Reset filters</Button>} />
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                LIVE INVENTORY · <strong className="text-amber-400">{data.total} EVENT(S)</strong> AVAILABLE
              </p>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className="text-xs font-bold text-amber-400 hover:underline">
                  Reset all filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((ev) => <EventCard key={ev.id} event={ev} nowMs={nowMs} onBook={setSelectedEvent} />)}
            </div>
          </>
        )}
      </main>
      <BookModal event={selectedEvent} open={Boolean(selectedEvent)} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
