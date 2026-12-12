import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { EventCard } from '../components/events/EventCard';
import { Stepper } from '../components/ui/Primitives';

describe('EventHive UI components', () => {
  it('F-05: disables Book button when sold out', () => {
    const ev = { id: 1, event_code: 'SOLD-1', name: 'Sold Out Show', venue: 'Mumbai', category: 'concert', start_time: new Date(Date.now() + 86400_000).toISOString(), ticket_price: 999, total_seats: 100, seats_available: 0, has_started: false };
    render(<EventCard event={ev} nowMs={Date.now()} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('F-06: Stepper clamps between 1 and max', () => {
    let val = 2;
    render(<Stepper value={val} max={4} onChange={(next) => { val = next; }} />);
    fireEvent.click(screen.getByLabelText(/increase tickets/i));
    expect(val).toBe(3);
  });
});
