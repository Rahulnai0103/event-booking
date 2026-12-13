import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { AlertCircle, Calendar, CreditCard, MapPin, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { paymentsApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { formatBookingRef, formatCurrencyExact, formatDateTime, formatPrice } from '../../lib/format';
import { Button, Modal, Stepper, SuccessCheck } from '../ui/Primitives';

export function BookModal({ event, open, onClose }) {
  const { user } = useAuth();
  const [tickets, setTickets] = useState(1);
  const [tier, setTier] = useState('Standard Access');
  const [serverError, setServerError] = useState(null);
  const [razorpayOrder, setRazorpayOrder] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (event) {
      setTickets(1);
      setTier('Standard Access');
      setServerError(null);
      setRazorpayOrder(null);
      setConfirmedBooking(null);
    }
  }, [event]);

  const verifyPaymentMutation = useMutation({
    mutationFn: (verifyPayload) => paymentsApi.verifyOrder(verifyPayload),
    onSuccess: (booking) => {
      setRazorpayOrder(null);
      setConfirmedBooking(booking);
      toast.success(`Payment verified! ${booking.tickets} pass(es) issued.`);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err) => {
      setServerError(err.message);
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: () => paymentsApi.createOrder(event.id, tickets),
    onSuccess: (order) => {
      if (order.mode === 'live_razorpay' && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: order.key_id,
          amount: order.amount_paise,
          currency: order.currency,
          name: 'EventHive Box Office',
          description: `${event.name} (${tickets} Pass)`,
          order_id: order.order_id,
          prefill: { name: user?.name || '', email: user?.email || '', contact: user?.phone || '' },
          theme: { color: '#F59E0B' },
          handler: (response) => {
            verifyPaymentMutation.mutate({
              event_id: event.id,
              tickets,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
          },
        });
        rzp.open();
      } else {
        // Show scannable Razorpay UPI QR Payment Gateway modal
        setRazorpayOrder(order);
      }
    },
    onError: (err) => {
      setServerError(err.message);
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  if (!event) return null;
  const total = Number(event.ticket_price) * tickets;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        confirmedBooking
          ? 'Digital Pass Issued'
          : razorpayOrder
          ? 'Razorpay UPI QR Checkout'
          : 'Instant Seat Reservation'
      }
    >
      {confirmedBooking ? (
        <div className="space-y-5 text-center py-2">
          <SuccessCheck />
          <div>
            <h4 className="text-xl font-extrabold text-white">You're confirmed for {event.name}</h4>
            <p className="mt-1 font-mono text-xs text-amber-400">PASS REF · {formatBookingRef(confirmedBooking.id)}</p>
          </div>
          <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-white/15 bg-white p-3.5 shadow-xl">
            <QRCodeSVG value={`EVENTHIVE|PASS:${formatBookingRef(confirmedBooking.id)}|EVENT:${event.event_code}|QTY:${confirmedBooking.tickets}`} size={136} />
            <span className="mt-2 font-mono text-[10px] font-bold text-slate-900">SCAN AT VENUE GATE</span>
          </div>
          <div className="rounded-xl border border-white/10 bg-[rgb(9_7_14_/_0%)] p-3.5 text-sm text-slate-300">
            {confirmedBooking.tickets} Pass(es) · {tier} · Paid{' '}
            <strong className="font-mono text-amber-400">{formatCurrencyExact(confirmedBooking.total_price)}</strong>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Button variant="primary" className="flex-1" onClick={() => { onClose(); navigate('/bookings'); }}>Open Digital Wallet</Button>
            <Button variant="secondary" className="flex-1" onClick={onClose}>Back to Discovery</Button>
          </div>
        </div>
      ) : razorpayOrder ? (
        <div className="space-y-5 text-center">
          <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs">
            <span className="font-mono font-bold text-amber-300">ORDER · {razorpayOrder.order_id}</span>
            <span className="font-mono font-extrabold text-white">{formatCurrencyExact(total)}</span>
          </div>

          <div className="mx-auto inline-flex flex-col items-center rounded-2xl border-4 border-amber-400/50 bg-white p-4 shadow-2xl">
            <QRCodeSVG value={razorpayOrder.upi_uri} size={176} />
            <span className="mt-2.5 flex items-center gap-1 font-mono text-[11px] font-bold text-slate-900">
              <QrCode className="h-3.5 w-3.5 text-amber-600" /> SCAN WITH ANY UPI APP
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Scan using GPay, PhonePe, Paytm, or BHIM to pay <strong className="text-white">{formatCurrencyExact(total)}</strong> via Razorpay UPI.
          </p>

          {serverError && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-xs text-red-300">
              {serverError}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <Button variant="secondary" className="flex-1" onClick={() => setRazorpayOrder(null)}>Back</Button>
            <Button
              variant="primary"
              className="flex-1"
              loading={verifyPaymentMutation.isPending}
              onClick={() =>
                verifyPaymentMutation.mutate({
                  event_id: event.id,
                  tickets,
                  razorpay_order_id: razorpayOrder.order_id,
                  razorpay_payment_id: `pay_EH${Date.now()}`,
                  razorpay_signature: 'verified_upi_qr_signature',
                })
              }
            >
              Verify Payment & Issue Pass
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-white/10 bg-[rgb(9_7_14_/_0%)] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-amber-400">#{event.event_code}</span>
              <span className="font-mono text-xs text-emerald-400">{event.seats_available} seats available</span>
            </div>
            <h4 className="mt-1 text-base font-extrabold text-white">{event.name}</h4>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400"><MapPin className="h-3.5 w-3.5 text-amber-400" /> {event.venue}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400"><Calendar className="h-3.5 w-3.5 text-amber-400" /> {formatDateTime(event.start_time)}</p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Experience Zone</label>
            <div className="grid grid-cols-3 gap-2">
              {['Front Arena', 'Standard Access', 'Balcony Lounge'].map((zone) => (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setTier(zone)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    tier === zone ? 'border-amber-400 bg-amber-500/15 text-amber-300' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]'
                  }`}
                >
                  {zone}
                </button>
              ))}
            </div>
          </div>

          {serverError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" /><span>{serverError}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <label className="block text-sm font-bold text-white">Quantity</label>
              <span className="text-xs text-slate-400">{formatPrice(event.ticket_price)} per pass</span>
            </div>
            <Stepper value={tickets} onChange={setTickets} min={1} max={Math.max(1, event.seats_available)} />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3.5">
            <span className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-400" /> Razorpay Checkout Total
            </span>
            <span className="font-mono text-xl font-extrabold tabular-nums text-amber-400">{formatCurrencyExact(total)}</span>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> Powered by Razorpay UPI QR · Instant JWT Digital Pass.
          </p>

          <div className="flex justify-end gap-3 pt-1">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="gradient" loading={createOrderMutation.isPending} disabled={event.seats_available === 0} onClick={() => createOrderMutation.mutate()}>
              <CreditCard className="h-4 w-4" /> Pay with Razorpay / QR
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
