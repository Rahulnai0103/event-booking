import { useState } from 'react';
import { Calendar, Clock, Flame, MapPin } from 'lucide-react';
import { getCategoryMeta } from '../../lib/categories';
import { formatCountdown, formatDateBadge, formatDateTime, formatPrice } from '../../lib/format';
import { Button, SpotlightCard } from '../ui/Primitives';

const CURATED_IMAGES = {
  concert: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=800&q=80',
  conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
  sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80',
  theatre: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80',
  workshop: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80',
  other: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80',
};

export function EventCard({ event, nowMs, onBook }) {
  const [imgError, setImgError] = useState(false);
  const cat = getCategoryMeta(event.category);
  const CatIcon = cat.icon;
  const badge = formatDateBadge(event.start_time);

  const started = event.has_started || new Date(event.start_time).getTime() <= nowMs;
  const soldOut = event.seats_available === 0;
  const pct = event.total_seats > 0 ? Math.round((event.seats_available / event.total_seats) * 100) : 0;
  const lowSeats = !soldOut && (event.seats_available <= 5 || pct <= 10);

  const displayUrl =
    event.image_url && !event.image_url.includes('picsum.photos')
      ? event.image_url
      : CURATED_IMAGES[event.category] || CURATED_IMAGES.other;

  const btnLabel = started ? 'Event Ended' : soldOut ? 'Sold Out' : 'Reserve Pass';

  return (
    <SpotlightCard tabIndex={0} className="group flex flex-col">
      {/* Media Banner */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-950">
        {!imgError ? (
          <img
            src={displayUrl}
            alt={event.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-110 ${
              soldOut || started ? 'grayscale opacity-50' : ''
            }`}
          />
        ) : (
          <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${cat.gradient} text-white`}>
            <CatIcon className="h-12 w-12 opacity-90" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E131F] via-[#0E131F]/25 to-transparent" />

        {/* Date Glass Badge */}
        <div className="absolute left-3.5 top-3.5 rounded-xl border border-white/15 bg-[#07090E]/80 px-2.5 py-1 text-center backdrop-blur-md">
          <div className="font-mono text-sm font-extrabold leading-tight text-white">{badge.day}</div>
          <div className="font-mono text-[10px] font-bold tracking-widest text-amber-400">{badge.month}</div>
        </div>

        {/* Category Pill */}
        <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#07090E]/80 px-3 py-1 text-xs font-semibold text-slate-200 backdrop-blur-md">
          <CatIcon className="h-3.5 w-3.5 text-amber-400" /> {cat.label}
        </span>

        {/* Bottom Code & Price */}
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between">
          <span className="rounded-md border border-white/10 bg-black/60 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-slate-300 backdrop-blur-md">
            #{event.event_code}
          </span>
          <span className="rounded-xl border border-amber-400/30 bg-[#07090E]/90 px-3 py-1 font-mono text-sm font-extrabold tabular-nums text-amber-400 shadow-lg backdrop-blur-md">
            {formatPrice(event.ticket_price)}
          </span>
        </div>

        {soldOut && !started && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px]">
            <span className="-rotate-6 rounded-xl border border-red-500/50 bg-red-950/90 px-4 py-1.5 font-mono text-xs font-black tracking-[0.25em] text-red-400 shadow-2xl">
              SOLD OUT
            </span>
          </div>
        )}
        {started && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/65">
            <span className="rounded-xl border border-white/15 bg-slate-900/95 px-4 py-1.5 font-mono text-xs font-bold tracking-[0.2em] text-slate-400">
              COMPLETED
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="line-clamp-2 text-lg font-extrabold leading-snug text-white group-hover:text-amber-300 transition-colors">
            {event.name}
          </h3>

          <div className="mt-3.5 space-y-2 text-xs font-medium text-slate-400">
            <p className="flex items-center gap-2 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
              <span className="truncate text-slate-300">{event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
              <span>{formatDateTime(event.start_time)}</span>
            </p>
            {!started && (
              <p className="flex items-center gap-2 font-mono text-[11px] font-semibold text-amber-400">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{formatCountdown(event.start_time, nowMs)}</span>
              </p>
            )}
          </div>
        </div>

        {/* Live Capacity Telemetry */}
        <div className="mt-5 pt-4 border-t border-white/[0.08]">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className={soldOut ? 'text-red-400 font-bold' : lowSeats ? 'text-amber-400 font-bold flex items-center gap-1' : 'text-slate-400 font-medium'}>
              {lowSeats && !soldOut && <Flame className="h-3.5 w-3.5 text-orange-400 animate-pulse" />}
              {soldOut ? 'Capacity reached' : lowSeats ? `Selling fast · ${event.seats_available} left` : `${event.seats_available} seats open`}
            </span>
            <span className="font-mono text-[11px] text-slate-500">{event.seats_available}/{event.total_seats}</span>
          </div>

          <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                soldOut ? 'bg-red-500' : lowSeats ? 'bg-gradient-to-r from-amber-400 to-orange-500' : 'bg-gradient-to-r from-amber-500 to-amber-300'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <Button
            variant={started || soldOut ? 'secondary' : 'gradient'}
            disabled={started || soldOut}
            onClick={() => onBook(event)}
            className="w-full"
          >
            {btnLabel}
          </Button>
        </div>
      </div>
    </SpotlightCard>
  );
}
