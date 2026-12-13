import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, CalendarPlus, Check, Copy, MapPin, Printer, QrCode, Ticket, WifiOff } from 'lucide-react';
import { bookingsApi } from '../api/endpoints';
import { formatBookingRef, formatCurrencyExact, formatDateTime } from '../lib/format';
import { Button, EmptyState, ErrorState, Modal, SkeletonCard } from '../components/ui/Primitives';

const CURATED_IMAGES = {
  concert: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=600&q=80',
  conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80',
  sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=600&q=80',
  theatre: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=600&q=80',
  workshop: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80',
  other: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=600&q=80',
};

const PASS_CACHE_KEY = 'eventhive_cached_passes_v1';

function toIcsUtc(iso) {
  const d = new Date(iso);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function downloadBookingIcs(booking) {
  const refCode = formatBookingRef(booking.id);
  const start = new Date(booking.event.start_time);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventHive//Digital Gate Pass//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${refCode}-${booking.event.event_code}@eventhive.local`,
    `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
    `DTSTART:${toIcsUtc(start.toISOString())}`,
    `DTEND:${toIcsUtc(end.toISOString())}`,
    `SUMMARY:${escapeIcsText(`${booking.event.name} (${refCode})`)}`,
    `LOCATION:${escapeIcsText(booking.event.venue)}`,
    `DESCRIPTION:${escapeIcsText(`EventHive Gate Pass ${refCode} | Event Code: ${booking.event.event_code} | Passes: ${booking.tickets} | Total Paid: ${formatCurrencyExact(booking.total_price)}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${refCode}-${booking.event.event_code}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success(`Calendar invite downloaded for ${refCode}.`);
}

export function MyBookingsPage() {
  useEffect(() => { document.title = 'My Digital Passes · EventHive'; }, []);
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [passTarget, setPassTarget] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [cachedItems, setCachedItems] = useState(() => {
    try {
      const raw = localStorage.getItem(PASS_CACHE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bookings', statusFilter],
    queryFn: () => bookingsApi.mine(statusFilter || undefined),
  });

  useEffect(() => {
    if (data?.items && !statusFilter) {
      setCachedItems(data.items);
      try {
        localStorage.setItem(PASS_CACHE_KEY, JSON.stringify(data.items));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [data, statusFilter]);

  const cancelMutation = useMutation({
    mutationFn: (id) => bookingsApi.cancel(id),
    onSuccess: () => {
      toast.success('Pass cancelled and seats returned to live pool.');
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => { toast.error(err?.message || 'Unable to cancel pass.'); setCancelTarget(null); },
  });

  const handleCopyPass = async (booking) => {
    const refCode = formatBookingRef(booking.id);
    const payload = `EVENTHIVE PASS | ${refCode} | ${booking.event.name} (${booking.event.event_code}) | ${booking.tickets} PASS(ES)`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedRef(true);
      toast.success(`Copied ${refCode} to clipboard.`);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  const usingOfflineCache = isError && cachedItems.length > 0;
  const items = usingOfflineCache
    ? cachedItems.filter((b) => !statusFilter || b.status === statusFilter)
    : data?.items || [];
  const confirmedItems = items.filter((b) => b.status === 'confirmed');
  const totalSpent = confirmedItems.reduce((sum, b) => sum + Number(b.total_price), 0);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {usingOfflineCache && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <span className="inline-flex items-center gap-2 font-mono">
            <WifiOff className="h-4 w-4 text-amber-400" />
            OFFLINE PASS WALLET ACTIVE · Showing locally cached gate passes
          </span>
          <button type="button" onClick={() => refetch()} className="font-bold text-amber-300 hover:underline">
            Retry Sync
          </button>
        </div>
      )}

      <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0E131F]/90 p-7 shadow-2xl sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Digital Pass Wallet</h1>
          <p className="mt-1 text-sm text-slate-400">
            {confirmedItems.length} active pass(es) · Total settled{' '}
            <strong className="font-mono text-amber-400">{formatCurrencyExact(totalSpent)}</strong>
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-white/10 bg-[rgb(9_7_14_/_0%)] p-1">
          {[{ label: 'All', val: '' }, { label: 'Confirmed', val: 'confirmed' }, { label: 'Cancelled', val: 'cancelled' }].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setStatusFilter(tab.val)}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                statusFilter === tab.val ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && !usingOfflineCache ? (
        <div className="grid gap-4 sm:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
      ) : isError && !usingOfflineCache ? (
        <ErrorState message={error?.message || 'Failed to load bookings.'} onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState icon={Ticket} title="No passes in your wallet" description="Discover upcoming live events and lock your seats." action={<Link to="/"><Button variant="gradient">Explore Events</Button></Link>} />
      ) : (
        <div className="space-y-5">
          {items.map((b) => {
            const cancelled = b.status === 'cancelled';
            const imgSrc =
              b.event.image_url && !b.event.image_url.includes('picsum.photos')
                ? b.event.image_url
                : CURATED_IMAGES[b.event.category] || CURATED_IMAGES.other;

            return (
              <div
                key={b.id}
                className={`relative flex flex-col overflow-hidden rounded-2xl border bg-[#0E131F]/90 shadow-xl transition md:flex-row ${
                  cancelled ? 'border-white/[0.06] opacity-60 grayscale' : 'border-white/15 ticket-shimmer'
                }`}
              >
                <div className="relative h-40 w-full shrink-0 md:h-auto md:w-52 bg-slate-950">
                  <img src={imgSrc} alt={b.event.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E131F] via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3.5 font-mono text-xs font-bold text-amber-400">
                    #{b.event.event_code}
                  </span>
                </div>

                <div className="relative hidden md:flex flex-col items-center justify-between border-r-2 border-dashed border-white/15 py-2">
                  <div className="-mt-5 h-6 w-6 rounded-full bg-[rgb(9_7_14_/_0%)] border border-white/15" />
                  <div className="-mb-5 h-6 w-6 rounded-full bg-[rgb(9_7_14_/_0%)] border border-white/15" />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                        {formatBookingRef(b.id)}
                      </span>
                      {cancelled ? (
                        <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-xs font-bold text-red-400">
                          {b.cancel_reason === 'event_deleted' ? 'Cancelled · Event Removed' : 'Cancelled'}
                        </span>
                      ) : (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                          ● Active Pass
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl font-extrabold text-white">{b.event.name}</h3>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-slate-400">
                      <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-amber-400" /> {b.event.venue}</span>
                      <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-amber-400" /> {formatDateTime(b.event.start_time)}</span>
                    </div>

                    <div className="pt-1 font-mono text-xs text-slate-300">
                      {b.tickets} PASS(ES) × {formatCurrencyExact(b.unit_price)} ={' '}
                      <span className="text-sm font-extrabold text-amber-400">{formatCurrencyExact(b.total_price)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!cancelled && (
                      <>
                        <button
                          type="button"
                          onClick={() => { setCopiedRef(false); setPassTarget(b); }}
                          className="group flex flex-col items-center rounded-xl bg-white p-2 shadow-md hover:ring-2 hover:ring-amber-400 transition"
                          title="Open full Digital Pass & QR Ticket"
                        >
                          <QRCodeSVG value={`EVENTHIVE|PASS:${formatBookingRef(b.id)}|EVENT:${b.event.event_code}|QTY:${b.tickets}`} size={68} />
                          <span className="mt-1 inline-flex items-center gap-0.5 font-mono text-[8px] font-bold text-slate-900">
                            <QrCode className="h-2.5 w-2.5" /> VIEW PASS
                          </span>
                        </button>
                        <Button variant="secondary" onClick={() => { setCopiedRef(false); setPassTarget(b); }}>
                          Ticket Details
                        </Button>
                      </>
                    )}
                    {b.can_cancel && !usingOfflineCache && (
                      <Button variant="danger" onClick={() => setCancelTarget(b)}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(passTarget)}
        onClose={() => setPassTarget(null)}
        title={passTarget ? `Digital Gate Pass · ${formatBookingRef(passTarget.id)}` : 'Digital Gate Pass'}
        maxWidth="max-w-lg"
      >
        {passTarget && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-amber-500/25 bg-[#090C14] p-5 text-center space-y-4">
              <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                <span>#{passTarget.event.event_code}</span>
                <span className="uppercase text-emerald-400">{passTarget.status}</span>
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-white">{passTarget.event.name}</h4>
                <p className="mt-1 text-xs text-slate-400">
                  {passTarget.event.venue} · {formatDateTime(passTarget.event.start_time)}
                </p>
              </div>
              <div className="mx-auto inline-flex flex-col items-center rounded-2xl bg-white p-3.5 shadow-lg">
                <QRCodeSVG
                  value={`EVENTHIVE|PASS:${formatBookingRef(passTarget.id)}|EVENT:${passTarget.event.event_code}|QTY:${passTarget.tickets}|TOTAL:${passTarget.total_price}`}
                  size={156}
                />
                <span className="mt-1.5 font-mono text-[10px] font-extrabold tracking-wider text-slate-900">
                  {formatBookingRef(passTarget.id)} · {passTarget.tickets} PASS(ES)
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs text-slate-300">
                <span>ADMIT: {passTarget.tickets} SEAT(S)</span>
                <span className="font-bold text-amber-400">TOTAL: {formatCurrencyExact(passTarget.total_price)}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5">
              <Button variant="secondary" onClick={() => downloadBookingIcs(passTarget)}>
                <CalendarPlus className="h-4 w-4 text-amber-400" /> Add to Calendar (.ics)
              </Button>
              <Button variant="secondary" onClick={() => handleCopyPass(passTarget)}>
                {copiedRef ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                {copiedRef ? 'Copied' : 'Copy Pass Info'}
              </Button>
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Pass
              </Button>
              <Button variant="primary" onClick={() => setPassTarget(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} title="Release Reservation?">
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-300">
              Releasing <strong className="text-white">{cancelTarget.tickets} pass(es)</strong> for <strong className="text-white">{cancelTarget.event.name}</strong> will return those seats to public inventory immediately.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep Pass</Button>
              <Button variant="danger" loading={cancelMutation.isPending} onClick={() => cancelMutation.mutate(cancelTarget.id)}>Confirm Release</Button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}