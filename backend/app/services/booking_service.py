from decimal import Decimal
from sqlalchemy.orm import Session
from app.core.clock import Clock
from app.core.exceptions import (
    AlreadyCancelled,
    BookingNotFound,
    EventNotFound,
    EventStarted,
    InsufficientSeats,
    NotBookingOwner,
    SoldOut,
)
from app.models.booking import Booking
from app.models.enums import BookingStatus, CancelReason
from app.models.user import User
from app.repositories.booking_repository import SqlAlchemyBookingRepository
from app.repositories.event_repository import SqlAlchemyEventRepository


class BookingService:
    def __init__(self, session: Session, events: SqlAlchemyEventRepository, bookings: SqlAlchemyBookingRepository, clock: Clock) -> None:
        self._session = session
        self._events = events
        self._bookings = bookings
        self._clock = clock

    def book(self, user: User, event_id: int, tickets: int) -> Booking:
        event = self._events.get(event_id)
        if event is None:
            raise EventNotFound(f"Event {event_id} was not found.")
        now = self._clock.now()
        unit_price = Decimal(str(event.ticket_price)).quantize(Decimal("0.01"))
        if not self._events.decrement_seats_if_available(event_id, tickets, now):
            self._session.rollback()
            fresh = self._events.get(event_id)
            if fresh is None:
                raise EventNotFound(f"Event {event_id} was not found.")
            if fresh.start_time <= now:
                raise EventStarted("This event has already started and cannot be booked.")
            if fresh.seats_available == 0:
                raise SoldOut("This event is sold out.")
            raise InsufficientSeats(f"Only {fresh.seats_available} seat(s) available.")

        total_price = (unit_price * tickets).quantize(Decimal("0.01"))
        booking = Booking(
            user_id=user.id,
            event_id=event_id,
            tickets=tickets,
            unit_price=unit_price,
            total_price=total_price,
            status=BookingStatus.CONFIRMED,
            booked_at=now,
        )
        self._bookings.add(booking)
        self._session.commit()
        created = self._bookings.get(booking.id)
        assert created is not None
        return created

    def list_mine(self, user: User, status: BookingStatus | None = None) -> list[Booking]:
        return self._bookings.list_for_user(user.id, status=status)

    def cancel(self, user: User, booking_id: int) -> Booking:
        booking = self._bookings.get(booking_id)
        if booking is None:
            raise BookingNotFound(f"Booking {booking_id} was not found.")
        if booking.user_id != user.id:
            raise NotBookingOwner("You are not the owner of this booking.")
        if booking.status == BookingStatus.CANCELLED:
            raise AlreadyCancelled("This booking has already been cancelled.")
        now = self._clock.now()
        if now >= booking.event.start_time:
            raise EventStarted("Cannot cancel a booking after the event has started.")
        if not self._bookings.mark_cancelled_if_confirmed(booking_id, now, CancelReason.USER):
            self._session.rollback()
            raise AlreadyCancelled("This booking has already been cancelled.")
        self._events.increment_seats(booking.event_id, booking.tickets, now)
        self._session.commit()
        self._session.expire_all()
        refreshed = self._bookings.get(booking_id)
        assert refreshed is not None
        return refreshed
