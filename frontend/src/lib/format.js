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
