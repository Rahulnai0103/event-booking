import { useEffect, useMemo, useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowUpRight, Calendar, CalendarX2, Check, ChevronLeft, ChevronRight, Clock, ExternalLink, Flame, Info, MapPin, Search, Share2, ShieldCheck, SlidersHorizontal, Sparkles, Ticket, X } from 'lucide-react';
import { eventsApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useDebounce, useNow } from '../hooks/useHelpers';
import { CATEGORIES } from '../lib/categories';
import { formatDateTime, formatPrice } from '../lib/format';
import { EventCard } from '../components/events/EventCard';
import { BookModal } from '../components/events/BookModal';
import { Button, EmptyState, ErrorState, ImageCollage, Modal, SkeletonCard } from '../components/ui/Primitives';

const CURATED_BANNERS = {
  concert: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1000&q=80',
  conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80',
  sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=80',
  theatre: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1000&q=80',
  workshop: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1000&q=80',
  other: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
};

function formatCountdown(targetIso, nowMs) {
  const diffMs = new Date(targetIso).getTime() - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Starting / Live';
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

export function EventsPage() {
  useEffect(() => { document.title = 'Discover · EventHive Live Box Office'; }, []);
  const { user } = useAuth();
  const nowMs = useNow(1000);
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [detailEvent, setDetailEvent] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const nameInput = searchParams.get('name') || '';
  const venueInput = searchParams.get('venue') || '';
  const category = searchParams.get('category') || '';
  const dateFrom = searchParams.get('date_from') || '';
  const dateTo = searchParams.get('date_to') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const sort = searchParams.get('sort') || 'start_time';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const deepLinkedEventId = searchParams.get('event') || '';

  const debouncedName = useDebounce(nameInput, 350);
  const debouncedVenue = useDebounce(venueInput, 350);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val !== '' && val !== null && val !== undefined) next.set(key, String(val));
      else next.delete(key);
    });
    if (!('page' in updates) && !('event' in updates)) next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  const updateParam = (key, val) => updateParams({ [key]: val });
  const clearFilters = () => setSearchParams({}, { replace: true });

  const openEventDetails = (ev) => {
    setCopiedLink(false);
    setDetailEvent(ev);
    updateParam('event', ev.id);
  };

  const closeEventDetails = () => {
    setDetailEvent(null);
    if (searchParams.has('event')) {
      updateParam('event', '');
    }
  };

  const handleShareEvent = async (ev) => {
    const shareUrl = `${window.location.origin}/events?event=${ev.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast.success(`Shareable link copied for ${ev.name}.`);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Unable to copy link to clipboard.');
    }
  };

  const isFreeActive = minPrice === '0' && maxPrice === '0';
  const isUnder500Active = minPrice === '0' && maxPrice === '500';
  const isConcertActive = category === 'concert';
  const isConferenceActive = category === 'conference';

  const togglePricePreset = (min, max) => {
    if (minPrice === min && maxPrice === max) {
      updateParams({ min_price: '', max_price: '' });
    } else {
      updateParams({ min_price: min, max_price: max });
    }
  };

  const hasFilters = Boolean(
    debouncedName || debouncedVenue || category || dateFrom || dateTo || minPrice !== '' || maxPrice !== '' || sort !== 'start_time'
  );
  const hasAnyUrlFilter = Boolean(
    nameInput || venueInput || category || dateFrom || dateTo || minPrice !== '' || maxPrice !== '' || sort !== 'start_time'
  );

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (nameInput) chips.push({ key: 'name', label: `Query: "${nameInput}"`, onRemove: () => updateParam('name', '') });
    if (venueInput) chips.push({ key: 'venue', label: `Venue: ${venueInput}`, onRemove: () => updateParam('venue', '') });
    if (category) {
      const catLabel = CATEGORIES.find((c) => c.value === category)?.label || category;
      chips.push({ key: 'category', label: `Category: ${catLabel}`, onRemove: () => updateParam('category', '') });
    }
    if (isFreeActive) {
      chips.push({ key: 'price', label: 'Price: Free Entry', onRemove: () => updateParams({ min_price: '', max_price: '' }) });
    } else if (isUnder500Active) {
      chips.push({ key: 'price', label: 'Price: Under ₹500', onRemove: () => updateParams({ min_price: '', max_price: '' }) });
    } else if (minPrice !== '' || maxPrice !== '') {
      const rangeLabel = minPrice !== '' && maxPrice !== '' ? `₹${minPrice}–₹${maxPrice}` : minPrice !== '' ? `Min ₹${minPrice}` : `Max ₹${maxPrice}`;
      chips.push({ key: 'price', label: `Price: ${rangeLabel}`, onRemove: () => updateParams({ min_price: '', max_price: '' }) });
    }
    if (dateFrom) chips.push({ key: 'date_from', label: `From: ${dateFrom}`, onRemove: () => updateParam('date_from', '') });
    if (dateTo) chips.push({ key: 'date_to', label: `To: ${dateTo}`, onRemove: () => updateParam('date_to', '') });
    if (sort !== 'start_time') chips.push({ key: 'sort', label: `Sort: ${sort}`, onRemove: () => updateParam('sort', 'start_time') });
    return chips;
  }, [nameInput, venueInput, category, isFreeActive, isUnder500Active, minPrice, maxPrice, dateFrom, dateTo, sort]);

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
  const totalPages = data?.pages || 1;
  const spotlightEvent = items.find((e) => e.seats_available > 0 && !e.has_started) || items[0];
  const collageUrls = items.map((e) => e.image_url).filter(Boolean).slice(0, 4);

  useEffect(() => {
    if (!deepLinkedEventId || items.length === 0) return;
    const targetId = Number.parseInt(deepLinkedEventId, 10);
    if (!Number.isInteger(targetId)) return;
    const found = items.find((ev) => ev.id === targetId);
    if (found && detailEvent?.id !== found.id) {
      setDetailEvent(found);
    }
  }, [deepLinkedEventId, items]);

  const urgentCount = items.filter((e) => {
    if (!e.total_seats || e.seats_available <= 0) return false;
    return e.seats_available / e.total_seats <= 0.25 || e.seats_available <= 15;
  }).length;

  const nextUpcoming = useMemo(() => {
    const future = items
      .filter((e) => new Date(e.start_time).getTime() > nowMs && e.seats_available > 0)
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    return future[0] || null;
  }, [items, nowMs]);

  const chipClass = (active) =>
    `rounded-xl px-4 py-1.5 text-xs font-bold transition ${
      active
        ? 'bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.35)]'
        : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
    }`;

  const detailBanner =
    detailEvent?.image_url && !detailEvent.image_url.includes('picsum.photos')
      ? detailEvent.image_url
      : CURATED_BANNERS[detailEvent?.category] || CURATED_BANNERS.other;

  const detailSoldPct =
    detailEvent && detailEvent.total_seats > 0
      ? Math.min(100, Math.round(((detailEvent.total_seats - detailEvent.seats_available) / detailEvent.total_seats) * 100))
      : 0;

  return (
    <div className="bg-[rgb(9_7_14_/_0%)] min-h-screen">
      <section className="relative overflow-hidden border-b border-white/[0.08]">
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

            <div className="relative max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-amber-400" />
              <input
                type="text"
                aria-label="Search events by name"
                value={nameInput}
                onChange={(e) => updateParam('name', e.target.value)}
                placeholder="Search artists, tech summits, sports finals..."
                className="w-full rounded-2xl border border-white/15 bg-[#0F1422]/90 py-3.5 pl-12 pr-11 text-white shadow-[0_10px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl placeholder:text-slate-500 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
              />
              {nameInput && (
                <button type="button" onClick={() => updateParam('name', '')} className="absolute right-3.5 top-3.5 rounded-lg p-0.5 text-slate-400 hover:bg-white/10 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" onClick={clearFilters} className={chipClass(!hasAnyUrlFilter)}>All Shows</button>
              <button type="button" onClick={() => togglePricePreset('0', '0')} className={chipClass(isFreeActive)}>Free Entry</button>
              <button type="button" onClick={() => togglePricePreset('0', '500')} className={chipClass(isUnder500Active)}>Under ₹500</button>
              <button type="button" onClick={() => updateParam('category', isConcertActive ? '' : 'concert')} className={chipClass(isConcertActive)}>Concerts</button>
              <button type="button" onClick={() => updateParam('category', isConferenceActive ? '' : 'conference')} className={chipClass(isConferenceActive)}>Conferences</button>
            </div>
          </div>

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
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEventDetails(spotlightEvent)}
                    className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 transition"
                    title="Inspect details & share link"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(spotlightEvent)}
                    className="flex items-center gap-1 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition"
                  >
                    {formatPrice(spotlightEvent.ticket_price)} <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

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
            <input type="text" value={venueInput} onChange={(e) => updateParam('venue', e.target.value)} placeholder="Venue or city..." className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:ring-amber-400/20" />
            <input type="date" value={dateFrom} onChange={(e) => updateParam('date_from', e.target.value)} className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-slate-200 focus:border-amber-400" />
            <input type="date" value={dateTo} onChange={(e) => updateParam('date_to', e.target.value)} className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-slate-200 focus:border-amber-400" />
            <input type="number" min="0" value={minPrice} onChange={(e) => updateParam('min_price', e.target.value)} placeholder="Min ₹" className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-white placeholder:text-slate-500 focus:border-amber-400" />
            <input type="number" min="0" value={maxPrice} onChange={(e) => updateParam('max_price', e.target.value)} placeholder="Max ₹" className="rounded-xl border-white/10 bg-[#0F1422] text-sm text-white placeholder:text-slate-500 focus:border-amber-400" />
            <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="rounded-xl border-white/10 bg-[#0F1422] text-sm font-semibold text-slate-200 focus:border-amber-400">
              <option value="start_time">Sort: Upcoming Date</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name">Name: A-Z</option>
            </select>
          </div>

          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">Active:</span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20 transition"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3 text-amber-400" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="ml-1 font-mono text-[11px] font-bold text-slate-400 hover:text-amber-300 transition"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, idx) => <SkeletonCard key={idx} />)}</div>
        ) : isError ? (
          <ErrorState message={error?.message || 'Could not load events.'} onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState icon={CalendarX2} title="No matching events" description="Clear your active filters to explore all scheduled events." action={hasAnyUrlFilter && <Button onClick={clearFilters}>Reset filters</Button>} />
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0E131F]/85 px-4 py-3 backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-wider text-slate-400">
                <span>
                  LIVE INVENTORY · <strong className="text-amber-400">{data.total} EVENT(S)</strong> AVAILABLE
                </span>
                {urgentCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-bold text-orange-300">
                    <Flame className="h-3 w-3 text-orange-400" /> {urgentCount} Filling Fast
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4">
                {nextUpcoming && (
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    <span className="text-slate-400">Next Doors:</span>
                    <strong className="text-amber-300">{formatCountdown(nextUpcoming.start_time, nowMs)}</strong>
                  </div>
                )}
                {hasAnyUrlFilter && (
                  <button type="button" onClick={clearFilters} className="text-xs font-bold text-amber-400 hover:underline">
                    Reset all filters
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((ev) => (
                <div key={ev.id} className="flex flex-col gap-2">
                  <EventCard event={ev} nowMs={nowMs} onBook={setSelectedEvent} />
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0E131F]/80 px-3 py-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => openEventDetails(ev)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-300 hover:text-amber-300 transition"
                    >
                      <Info className="h-3.5 w-3.5 text-amber-400" /> View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareEvent(ev)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-400 hover:text-white transition"
                      title="Copy deep link to this event"
                    >
                      <Share2 className="h-3.5 w-3.5 text-amber-400" /> Share
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => updateParam('page', page - 1)}
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <span className="rounded-xl border border-white/10 bg-[#0E131F]/85 px-4 py-2 font-mono text-xs text-slate-300">
                  Page <strong className="text-amber-400">{page}</strong> of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => updateParam('page', page + 1)}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      <Modal
        open={Boolean(detailEvent)}
        onClose={closeEventDetails}
        title={detailEvent ? `${detailEvent.name} · #${detailEvent.event_code}` : 'Event Details'}
        maxWidth="max-w-2xl"
      >
        {detailEvent && (
          <div className="space-y-5">
            <div className="relative h-52 w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
              <img src={detailBanner} alt={detailEvent.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090C14] via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold uppercase text-amber-300 backdrop-blur-md">
                  {detailEvent.category}
                </span>
                <span className="rounded-full border border-white/15 bg-[#090C14]/85 px-3 py-1 font-mono text-xs font-bold text-white backdrop-blur-md">
                  {formatPrice(detailEvent.ticket_price)} / pass
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-white/10 bg-[#090C14]/85 p-4 text-xs">
              <div className="flex items-start gap-2 text-slate-300">
                <Calendar className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <p className="font-mono text-[10px] uppercase text-slate-500">Schedule & Countdown</p>
                  <p className="font-semibold text-white">{formatDateTime(detailEvent.start_time)}</p>
                  <p className="font-mono text-[11px] text-amber-300 mt-0.5">{formatCountdown(detailEvent.start_time, nowMs)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-slate-300">
                <MapPin className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <p className="font-mono text-[10px] uppercase text-slate-500">Venue</p>
                  <p className="font-semibold text-white">{detailEvent.venue}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(detailEvent.venue)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-amber-300 hover:underline"
                  >
                    Open in Maps <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-mono text-xs uppercase tracking-wider text-slate-400">Event Brief</h4>
              <p className="text-sm leading-relaxed text-slate-300">
                {detailEvent.description || `Live ${detailEvent.category} experience hosted at ${detailEvent.venue}. Instant QR gate passes issued upon reservation with atomic zero-oversell seat protection.`}
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-[#090C14]/85 p-4">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-slate-400">LIVE INVENTORY</span>
                <span className="font-bold text-emerald-400">
                  {detailEvent.seats_available} / {detailEvent.total_seats} SEATS REMAINING ({detailSoldPct}% BOOKED)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all" style={{ width: `${detailSoldPct}%` }} />
              </div>
              <p className="flex items-center gap-1.5 pt-1 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Free self-service cancellation before event start time with instant seat pool release.
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <Button variant="secondary" onClick={() => handleShareEvent(detailEvent)}>
                {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4 text-amber-400" />}
                {copiedLink ? 'Link Copied' : 'Copy Share Link'}
              </Button>
              <Button variant="secondary" onClick={closeEventDetails}>Close</Button>
              <Button
                variant="gradient"
                disabled={detailEvent.seats_available === 0}
                onClick={() => {
                  const target = detailEvent;
                  closeEventDetails();
                  setSelectedEvent(target);
                }}
              >
                <Ticket className="h-4 w-4" /> Reserve Passes
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <BookModal event={selectedEvent} open={Boolean(selectedEvent)} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}