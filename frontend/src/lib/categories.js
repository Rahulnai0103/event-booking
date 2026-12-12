import { Music, Presentation, Trophy, Drama, Wrench, Ticket } from 'lucide-react';

export const CATEGORIES = [
  { value: 'concert', label: 'Concert', badge: 'bg-pink-100 text-pink-800', gradient: 'from-pink-500 to-violet-500', icon: Music },
  { value: 'conference', label: 'Conference', badge: 'bg-sky-100 text-sky-800', gradient: 'from-sky-500 to-indigo-600', icon: Presentation },
  { value: 'sports', label: 'Sports', badge: 'bg-emerald-100 text-emerald-800', gradient: 'from-emerald-500 to-sky-500', icon: Trophy },
  { value: 'theatre', label: 'Theatre', badge: 'bg-violet-100 text-violet-800', gradient: 'from-violet-500 to-pink-600', icon: Drama },
  { value: 'workshop', label: 'Workshop', badge: 'bg-amber-100 text-amber-800', gradient: 'from-amber-500 to-red-500', icon: Wrench },
  { value: 'other', label: 'Other', badge: 'bg-slate-200 text-slate-700', gradient: 'from-slate-500 to-slate-700', icon: Ticket },
];

export function getCategoryMeta(value) {
  return CATEGORIES.find((c) => c.value === value) || CATEGORIES[CATEGORIES.length - 1];
}
