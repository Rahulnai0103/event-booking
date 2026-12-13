import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Activity, Download, Pencil, Plus, QrCode, Trash2, Users } from 'lucide-react';
import { bookingsApi, eventsApi } from '../api/endpoints';
import { CATEGORIES } from '../lib/categories';
import { formatCurrencyExact, formatDateTime } from '../lib/format';
import { Button, EmptyState, ErrorState, Modal, SkeletonCard } from '../components/ui/Primitives';

function escapeCsvField(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadEventsCsv(events) {
  const headers = [
    'Event Code',
    'Name',
    'Category',
    'Venue',
    'Start Time',
    'Ticket Price (INR)',
    'Total Seats',
    'Seats Available',
    'Seats Sold',
    'Est. Gross Revenue (INR)',
  ];

  const rows = events.map((ev) => {
    const sold = Math.max(0, Number(ev.total_seats || 0) - Number(ev.seats_available || 0));
    const revenue = sold * Number(ev.ticket_price || 0);
    return [
      ev.event_code,
      ev.name,
      ev.category,
      ev.venue,
      ev.start_time,
      Number(ev.ticket_price || 0).toFixed(2),
      ev.total_seats,
      ev.seats_available,
      sold,
      revenue.toFixed(2),
    ].map(escapeCsvField).join(',');
  });

  const csvContent = [headers.map(escapeCsvField).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `eventhive-box-office-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success('Box office CSV report downloaded.');
}

export default function AdminPage() {
  useEffect(() => { document.title = 'Command Center · EventHive'; }, []);
  const queryClient = useQueryClient();
  const [formTarget, setFormTarget] = useState(null);
  const [seatsTarget, setSeatsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [stressTarget, setStressTarget] = useState(null);
  const [checkInOpen, setCheckInOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events', 'admin'],
    queryFn: () => eventsApi.list({ page: 1, page_size: 100 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => eventsApi.remove(id),
    onSuccess: () => {
      toast.success('Event removed and active passes cancelled.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => toast.error(err?.message || 'Failed to remove event.'),
  });

  const events = data?.items || [];
  const totalCapacity = events.reduce((s, e) => s + Number(e.total_seats || 0), 0);
  const totalSold = events.reduce((s, e) => s + Math.max(0, Number(e.total_seats || 0) - Number(e.seats_available || 0)), 0);
  const grossRevenue = events.reduce((s, e) => {
    const sold = Math.max(0, Number(e.total_seats || 0) - Number(e.seats_available || 0));
    return s + sold * Number(e.ticket_price || 0);
  }, 0);
  const sellThroughPct = totalCapacity > 0 ? ((totalSold / totalCapacity) * 100).toFixed(1) : '0.0';

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0E131F]/90 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Box Office Command Center</h1>
          <p className="mt-1 font-mono text-xs text-slate-400">
            {events.length} ACTIVE EVENTS · {totalSold}/{totalCapacity} SEATS ALLOCATED
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" onClick={() => setCheckInOpen(true)}>
            <QrCode className="h-4 w-4 text-emerald-400" /> Gate Check-In
          </Button>
          <Button variant="secondary" disabled={events.length === 0} onClick={() => downloadEventsCsv(events)}>
            <Download className="h-4 w-4 text-amber-400" /> Export CSV
          </Button>
          <Button variant="primary" onClick={() => setFormTarget('create')}>
            <Plus className="h-4 w-4" /> Launch Event
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#0E131F]/90 p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">Est. Gross Revenue</p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-amber-400">{formatCurrencyExact(grossRevenue)}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0E131F]/90 p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">Sell-Through Rate</p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-emerald-400">{sellThroughPct}%</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0E131F]/90 p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">Passes Allocated</p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-white">{totalSold}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0E131F]/90 p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">Total Capacity</p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-200">{totalCapacity}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : isError ? (
        <ErrorState message={error?.message || 'Failed to load events.'} onRetry={refetch} />
      ) : events.length === 0 ? (
        <EmptyState title="No active events" description="Launch your first event to open ticket reservations." action={<Button onClick={() => setFormTarget('create')}>Launch Event</Button>} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0E131F]/90 shadow-2xl">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-white/[0.03] font-mono text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Venue</th>
                <th className="px-4 py-3.5">Schedule</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Inventory</th>
                <th className="px-4 py-3.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="px-4 py-3.5 font-mono text-xs font-bold text-amber-400">{ev.event_code}</td>
                  <td className="px-4 py-3.5 font-bold text-white">{ev.name}</td>
                  <td className="px-4 py-3.5 text-slate-400">{ev.venue}</td>
                  <td className="px-4 py-3.5 text-slate-400">{formatDateTime(ev.start_time)}</td>
                  <td className="px-4 py-3.5 font-mono font-semibold text-slate-200">{formatCurrencyExact(ev.ticket_price)}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-emerald-400">{ev.seats_available} / {ev.total_seats}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setFormTarget(ev)} className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                      <button type="button" onClick={() => setSeatsTarget(ev)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"><Users className="h-3.5 w-3.5" /> +Seats</button>
                      <button type="button" onClick={() => setStressTarget(ev)} className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20" title="Simulate parallel booking requests"><Activity className="h-3.5 w-3.5" /> Stress Test</button>
                      <button type="button" onClick={() => setDeleteTarget(ev)} className="inline-flex items-center rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500 hover:text-white"><Trash2 className="h-3.5 w-3.5" /></button>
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
      <ConcurrencyTestModal event={stressTarget} onClose={() => setStressTarget(null)} />
      <GateCheckInModal open={checkInOpen} onClose={() => setCheckInOpen(false)} />

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Terminate Event?">
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-300">Removing <strong className="text-white">{deleteTarget.name}</strong> will hide it from discovery and <span className="font-semibold text-red-400">auto-cancel all confirmed passes</span>.</p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Abort</Button>
              <Button variant="danger" loading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(deleteTarget.id)}>Confirm Delete</Button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}

function GateCheckInModal({ open, onClose }) {
  const [rawInput, setRawInput] = useState('');
  const [result, setResult] = useState(null);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (open) {
      setRawInput('');
      setResult(null);
      setErrMsg('');
    }
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => bookingsApi.checkIn(rawInput.trim()),
    onSuccess: (data) => {
      setErrMsg('');
      setResult(data);
      toast.success(
        data.already_checked_in
          ? `${data.booking_ref} was already checked in.`
          : `Admitted ${data.booking_ref} (${data.tickets} pass(es)).`
      );
    },
    onError: (err) => {
      setResult(null);
      setErrMsg(err?.message || 'Unable to verify pass.');
    },
  });

  return (
    <Modal open={open} onClose={onClose} title="Gate QR & Pass Check-In" maxWidth="max-w-lg">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!rawInput.trim()) return;
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">
            QR Payload, Pass Ref (EH-0001), or Booking ID
          </label>
          <input
            type="text"
            required
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="EVENTHIVE|PASS:EH-0001|... or EH-0001"
            className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] font-mono text-xs text-white"
          />
        </div>

        {errMsg && (
          <div className="rounded-xl border border-red-500/35 bg-red-950/30 p-3 font-mono text-xs text-red-300">
            {errMsg}
          </div>
        )}

        {result && (
          <div className="rounded-xl border border-emerald-500/35 bg-[#090C14] p-4 space-y-1.5 font-mono text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-amber-300">{result.booking_ref}</strong>
              <span className={result.already_checked_in ? 'text-amber-400' : 'text-emerald-400'}>
                {result.already_checked_in ? 'ALREADY CHECKED IN' : 'ADMITTED'}
              </span>
            </div>
            <p className="text-white">{result.event_name} ({result.event_code})</p>
            <p className="text-slate-400">Passes: {result.tickets} · Timestamp: {result.checked_in_at}</p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button type="submit" variant="primary" loading={mutation.isPending}>Verify & Check In</Button>
        </div>
      </form>
    </Modal>
  );
}

function EventFormModal({ target, onClose }) {
  const isEdit = Boolean(target && target !== 'create');
  const queryClient = useQueryClient();
  const toLocalInput = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const defaultFutureLocal = () => toLocalInput(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());

  const [form, setForm] = useState({ event_code: '', name: '', description: '', venue: '', category: 'conference', start_time: '', ticket_price: '499', total_seats: '100', image_url: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');

  useEffect(() => {
    setFieldErrors({});
    setGeneralError('');
    if (isEdit) {
      setForm({ event_code: target.event_code, name: target.name, description: target.description || '', venue: target.venue, category: target.category, start_time: toLocalInput(target.start_time), ticket_price: String(target.ticket_price), total_seats: String(target.total_seats), image_url: target.image_url || '' });
    } else if (target === 'create') {
      setForm({ event_code: '', name: '', description: '', venue: '', category: 'conference', start_time: defaultFutureLocal(), ticket_price: '499', total_seats: '100', image_url: '' });
    }
  }, [target, isEdit]);

  const mutation = useMutation({
    mutationFn: () => {
      setGeneralError('');
      setFieldErrors({});
      const parsedDate = new Date(form.start_time);
      if (!form.start_time || Number.isNaN(parsedDate.getTime())) {
        const err = new Error('Please choose a valid future start date and time.');
        err.fieldErrors = { start_time: 'Valid start date & time is required.' };
        throw err;
      }
      const isoStart = parsedDate.toISOString();
      const capacity = Number.parseInt(form.total_seats, 10);
      if (!Number.isInteger(capacity) || capacity < 1) {
        const err = new Error('Total capacity must be at least 1 seat.');
        err.fieldErrors = { total_seats: 'Enter a whole number of 1 or more.' };
        throw err;
      }
      const priceNum = Number(form.ticket_price);
      if (Number.isNaN(priceNum) || priceNum < 0) {
        const err = new Error('Ticket price must be 0 or greater.');
        err.fieldErrors = { ticket_price: 'Enter a valid non-negative price.' };
        throw err;
      }

      if (!isEdit) {
        return eventsApi.create({
          event_code: form.event_code.trim().toUpperCase(),
          name: form.name.trim(),
          description: form.description.trim() || null,
          venue: form.venue.trim(),
          category: form.category,
          start_time: isoStart,
          ticket_price: priceNum,
          total_seats: capacity,
          image_url: form.image_url.trim() || null,
        });
      }

      const patch = {};
      if (form.event_code.trim().toUpperCase() !== target.event_code) patch.event_code = form.event_code.trim().toUpperCase();
      if (form.name.trim() !== target.name) patch.name = form.name.trim();
      if ((form.description.trim() || null) !== (target.description || null)) patch.description = form.description.trim() || null;
      if (form.venue.trim() !== target.venue) patch.venue = form.venue.trim();
      if (form.category !== target.category) patch.category = form.category;
      if (toLocalInput(target.start_time) !== form.start_time) patch.start_time = isoStart;
      if (priceNum !== Number(target.ticket_price)) patch.ticket_price = priceNum;
      if ((form.image_url.trim() || null) !== (target.image_url || null)) patch.image_url = form.image_url.trim() || null;
      return eventsApi.update(target.id, patch);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Event updated!' : 'Event launched!');
      queryClient.invalidateQueries({ queryKey: ['events'] });
      onClose();
    },
    onError: (err) => {
      const next = { ...(err?.fieldErrors || {}) };
      if (err?.code === 'EVENT_CODE_EXISTS') next.event_code = err.message;
      setFieldErrors(next);
      const msg = err?.message || 'Unable to save event. Check your inputs and admin permissions.';
      setGeneralError(msg);
      toast.error(msg);
    },
  });

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={isEdit ? 'Modify Event' : 'Launch New Event'} maxWidth="max-w-2xl">
      <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {generalError && (
          <div className="sm:col-span-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {generalError}
          </div>
        )}
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Event Code</label>
          <input required value={form.event_code} onChange={(e) => setForm({ ...form, event_code: e.target.value.toUpperCase() })} placeholder="CONF-2026" className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] font-mono uppercase text-white" />
          {fieldErrors.event_code && <p className="mt-1 text-xs text-red-400">{fieldErrors.event_code}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Category</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#0E131F] text-white">
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Event Title</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] text-white" />
          {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Venue</label>
          <input required value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] text-white" />
          {fieldErrors.venue && <p className="mt-1 text-xs text-red-400">{fieldErrors.venue}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Start Date & Time</label>
          <input type="datetime-local" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] text-white" />
          {fieldErrors.start_time && <p className="mt-1 text-xs text-red-400">{fieldErrors.start_time}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Ticket Price (₹)</label>
          <input type="number" step="0.01" min="0" required value={form.ticket_price} onChange={(e) => setForm({ ...form, ticket_price: e.target.value })} className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] text-white" />
          {fieldErrors.ticket_price && <p className="mt-1 text-xs text-red-400">{fieldErrors.ticket_price}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Total Capacity</label>
          <input type="number" min="1" disabled={isEdit} required value={form.total_seats} onChange={(e) => setForm({ ...form, total_seats: e.target.value })} className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] text-white disabled:opacity-40" />
          {fieldErrors.total_seats && <p className="mt-1 text-xs text-red-400">{fieldErrors.total_seats}</p>}
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Banner Image URL (optional)</label>
          <input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] text-white" />
          {fieldErrors.image_url && <p className="mt-1 text-xs text-red-400">{fieldErrors.image_url}</p>}
        </div>
        <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={mutation.isPending}>{isEdit ? 'Save Changes' : 'Launch Event'}</Button>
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
    onSuccess: (updated) => { toast.success(`Capacity expanded to ${updated.total_seats} seats!`); queryClient.invalidateQueries({ queryKey: ['events'] }); onClose(); },
    onError: (err) => toast.error(err?.message || 'Unable to expand capacity.'),
  });
  if (!event) return null;
  return (
    <Modal open={Boolean(event)} onClose={onClose} title={`Expand Capacity · ${event.name}`}>
      <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-1">Additional seats (1–100,000)</label>
          <input type="number" min="1" max="100000" step="1" required value={seats} onChange={(e) => setSeats(parseInt(e.target.value, 10) || 1)} className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] font-mono text-white" />
          <p className="mt-1.5 font-mono text-xs text-slate-400">New Capacity: {event.total_seats} → <strong className="text-amber-400">{event.total_seats + (Number(seats) || 0)}</strong></p>
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={mutation.isPending}>Confirm Expansion</Button>
        </div>
      </form>
    </Modal>
  );
}

function ConcurrencyTestModal({ event, onClose }) {
  const [requestsCount, setRequestsCount] = useState(12);
  const [ticketsPerReq, setTicketsPerReq] = useState(1);
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setSummary(null);
  }, [event?.id]);

  if (!event) return null;

  const runStressTest = async (e) => {
    e.preventDefault();
    const totalReqs = Math.max(1, Math.min(50, Number.parseInt(requestsCount, 10) || 1));
    const perReq = Math.max(1, Math.min(10, Number.parseInt(ticketsPerReq, 10) || 1));
    setRunning(true);
    setSummary(null);
    const startedAt = performance.now();

    try {
      const outcomes = await Promise.allSettled(
        Array.from({ length: totalReqs }, () => eventsApi.book(event.id, perReq))
      );
      const elapsedMs = Math.round(performance.now() - startedAt);
      const succeeded = outcomes.filter((o) => o.status === 'fulfilled').length;
      const rejected = outcomes.filter((o) => o.status === 'rejected');
      const sampleReason = rejected[0]?.reason?.message || 'Insufficient seats or capacity guard';

      setSummary({
        totalReqs,
        perReq,
        succeeded,
        failed: rejected.length,
        elapsedMs,
        sampleReason,
      });

      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success(`Stress test finished: ${succeeded}/${totalReqs} succeeded in ${elapsedMs}ms.`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <Modal open={Boolean(event)} onClose={onClose} title={`Concurrency Stress Test · ${event.event_code}`} maxWidth="max-w-lg">
      <form onSubmit={runStressTest} className="space-y-4">
        <p className="text-xs text-slate-400">
          Fires parallel <code className="text-amber-300">POST /events/{event.id}/book</code> requests to verify atomic seat protection (current available: <strong className="text-emerald-400">{event.seats_available}</strong>).
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Parallel Requests (1–50)</label>
            <input
              type="number"
              min="1"
              max="50"
              required
              value={requestsCount}
              onChange={(e) => setRequestsCount(e.target.value)}
              className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] font-mono text-white"
            />
          </div>
          <div>
            <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Passes / Req (1–10)</label>
            <input
              type="number"
              min="1"
              max="10"
              required
              value={ticketsPerReq}
              onChange={(e) => setTicketsPerReq(e.target.value)}
              className="w-full rounded-xl border-white/15 bg-[rgb(9_7_14_/_0%)] font-mono text-white"
            />
          </div>
        </div>

        {summary && (
          <div className="rounded-xl border border-white/15 bg-[#090C14] p-4 space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">CONFIRMED BOOKINGS:</span>
              <strong className="text-emerald-400">{summary.succeeded}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">GUARD REJECTIONS:</span>
              <strong className="text-amber-400">{summary.failed}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">ROUND-TRIP DURATION:</span>
              <strong className="text-white">{summary.elapsedMs} ms</strong>
            </div>
            {summary.failed > 0 && (
              <p className="pt-1 text-[11px] text-slate-400">Sample guard response: {summary.sampleReason}</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button type="submit" variant="primary" loading={running}>Run Parallel Burst</Button>
        </div>
      </form>
    </Modal>
  );
}