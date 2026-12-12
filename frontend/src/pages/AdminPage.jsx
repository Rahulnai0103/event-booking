import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { eventsApi } from '../api/endpoints';
import { CATEGORIES } from '../lib/categories';
import { formatCurrencyExact, formatDateTime } from '../lib/format';
import { Button, EmptyState, ErrorState, Modal, SkeletonCard } from '../components/ui/Primitives';

export default function AdminPage() {
  useEffect(() => { document.title = 'Command Center · EventHive'; }, []);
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
      toast.success('Event removed and active passes cancelled.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => toast.error(err.message),
  });

  const events = data?.items || [];
  const totalCapacity = events.reduce((s, e) => s + e.total_seats, 0);
  const totalSold = events.reduce((s, e) => s + (e.total_seats - e.seats_available), 0);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Executive Telemetry Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0E131F] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Box Office Command Center</h1>
          <p className="mt-1 font-mono text-xs text-slate-400">
            {events.length} ACTIVE EVENTS · {totalSold}/{totalCapacity} SEATS ALLOCATED
          </p>
        </div>
        <Button variant="primary" onClick={() => setFormTarget('create')}><Plus className="h-4 w-4" /> Launch Event</Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : isError ? (
        <ErrorState message={error?.message || 'Failed to load events.'} onRetry={refetch} />
      ) : events.length === 0 ? (
        <EmptyState title="No active events" description="Launch your first event to open ticket reservations." action={<Button onClick={() => setFormTarget('create')}>Launch Event</Button>} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0E131F] shadow-2xl">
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
    onSuccess: () => { toast.success(isEdit ? 'Event updated!' : 'Event launched!'); queryClient.invalidateQueries({ queryKey: ['events'] }); onClose(); },
    onError: (err) => { const next = { ...err.fieldErrors }; if (err.code === 'EVENT_CODE_EXISTS') next.event_code = err.message; setFieldErrors(next); },
  });

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={isEdit ? 'Modify Event' : 'Launch New Event'} maxWidth="max-w-2xl">
      <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Event Code</label>
          <input required value={form.event_code} onChange={(e) => setForm({ ...form, event_code: e.target.value.toUpperCase() })} placeholder="CONF-2026" className="w-full rounded-xl border-white/15 bg-[#07090E] font-mono uppercase text-white" />
          {fieldErrors.event_code && <p className="mt-1 text-xs text-red-400">{fieldErrors.event_code}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Category</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white">
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Event Title</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white" />
          {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Venue</label>
          <input required value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white" />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Start Date & Time</label>
          <input type="datetime-local" required value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white" />
          {fieldErrors.start_time && <p className="mt-1 text-xs text-red-400">{fieldErrors.start_time}</p>}
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Ticket Price (₹)</label>
          <input type="number" step="0.01" min="0" required value={form.ticket_price} onChange={(e) => setForm({ ...form, ticket_price: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white" />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Total Capacity</label>
          <input type="number" min="1" disabled={isEdit} required value={form.total_seats} onChange={(e) => setForm({ ...form, total_seats: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white disabled:opacity-40" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-xs uppercase text-slate-400 mb-1">Banner Image URL (optional)</label>
          <input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full rounded-xl border-white/15 bg-[#07090E] text-white" />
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
    onError: (err) => toast.error(err.message),
  });
  if (!event) return null;
  return (
    <Modal open={Boolean(event)} onClose={onClose} title={`Expand Capacity · ${event.name}`}>
      <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-1">Additional seats (1–100,000)</label>
          <input type="number" min="1" max="100000" step="1" required value={seats} onChange={(e) => setSeats(parseInt(e.target.value, 10) || 1)} className="w-full rounded-xl border-white/15 bg-[#07090E] font-mono text-white" />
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
