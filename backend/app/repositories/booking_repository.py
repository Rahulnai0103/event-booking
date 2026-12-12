from datetime import datetime
from sqlalchemy import desc, select, update
from sqlalchemy.orm import Session, joinedload
from app.models.booking import Booking
from app.models.enums import BookingStatus, CancelReason


class SqlAlchemyBookingRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, booking: Booking) -> Booking:
        self._session.add(booking)
        self._session.flush()
        return booking

    def get(self, booking_id: int) -> Booking | None:
        stmt = select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking_id)
        return self._session.scalar(stmt)

    def list_for_user(self, user_id: int, status: BookingStatus | None = None) -> list[Booking]:
        stmt = select(Booking).options(joinedload(Booking.event)).where(Booking.user_id == user_id)
        if status is not None:
            stmt = stmt.where(Booking.status == status)
        stmt = stmt.order_by(desc(Booking.booked_at), desc(Booking.id))
        return list(self._session.scalars(stmt).unique().all())

    def mark_cancelled_if_confirmed(self, booking_id: int, now: datetime, reason: CancelReason) -> bool:
        stmt = (
            update(Booking)
            .where(Booking.id == booking_id, Booking.status == BookingStatus.CONFIRMED)
            .values(status=BookingStatus.CANCELLED, cancelled_at=now, cancel_reason=reason)
        )
        result = self._session.execute(stmt)
        return (result.rowcount or 0) == 1

    def cancel_all_confirmed_for_event(self, event_id: int, now: datetime) -> int:
        stmt = (
            update(Booking)
            .where(Booking.event_id == event_id, Booking.status == BookingStatus.CONFIRMED)
            .values(status=BookingStatus.CANCELLED, cancelled_at=now, cancel_reason=CancelReason.EVENT_DELETED)
        )
        result = self._session.execute(stmt)
        return int(result.rowcount or 0)
