import math
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.core.clock import Clock
from app.core.exceptions import EventCodeExists, EventNotFound
from app.models.event import Event
from app.repositories.booking_repository import SqlAlchemyBookingRepository
from app.repositories.event_repository import SqlAlchemyEventRepository
from app.schemas.event import EventCreate, EventFilters, EventUpdate


def _raise_field_validation(field: str, msg: str) -> None:
    raise RequestValidationError([{"loc": ("body", field), "msg": msg, "type": "value_error"}])


class EventService:
    def __init__(self, session: Session, events: SqlAlchemyEventRepository, bookings: SqlAlchemyBookingRepository, clock: Clock) -> None:
        self._session = session
        self._events = events
        self._bookings = bookings
        self._clock = clock

    def create(self, payload: EventCreate) -> Event:
        now = self._clock.now()
        if payload.start_time <= now:
            _raise_field_validation("start_time", "Event start_time must be in the future.")
        if self._events.get_by_code(payload.event_code) is not None:
            raise EventCodeExists(f"An event with code '{payload.event_code}' already exists.")
        event = Event(
            event_code=payload.event_code,
            name=payload.name,
            description=payload.description,
            venue=payload.venue,
            category=payload.category,
            start_time=payload.start_time,
            ticket_price=payload.ticket_price,
            total_seats=payload.total_seats,
            seats_available=payload.total_seats,
            image_url=str(payload.image_url) if payload.image_url else None,
            created_at=now,
            updated_at=now,
        )
        try:
            self._events.add(event)
            self._session.commit()
            self._session.refresh(event)
        except IntegrityError as exc:
            self._session.rollback()
            raise EventCodeExists(f"An event with code '{payload.event_code}' already exists.") from exc
        return event

    def list_upcoming(self, page: int, page_size: int) -> tuple[list[Event], int, int]:
        items, total = self._events.list_upcoming(self._clock.now(), page, page_size)
        return items, total, math.ceil(total / page_size) if total > 0 else 0

    def search(self, filters: EventFilters, page: int, page_size: int) -> tuple[list[Event], int, int]:
        items, total = self._events.search(filters, self._clock.now(), page, page_size)
        return items, total, math.ceil(total / page_size) if total > 0 else 0

    def update(self, event_id: int, payload: EventUpdate) -> Event:
        event = self._events.get(event_id)
        if event is None:
            raise EventNotFound(f"Event {event_id} was not found.")
        now = self._clock.now()
        changes = payload.model_dump(exclude_unset=True)
        if "start_time" in changes and changes["start_time"] is not None and changes["start_time"] <= now:
            _raise_field_validation("start_time", "Event start_time must be in the future.")
        if "event_code" in changes and changes["event_code"] is not None:
            new_code = changes["event_code"]
            if new_code != event.event_code and self._events.get_by_code(new_code) is not None:
                raise EventCodeExists(f"An event with code '{new_code}' already exists.")
        if "image_url" in changes and changes["image_url"] is not None:
            changes["image_url"] = str(changes["image_url"])
        try:
            self._events.update_fields(event, changes, now)
            self._session.commit()
            self._session.refresh(event)
        except IntegrityError as exc:
            self._session.rollback()
            raise EventCodeExists(f"An event with code '{changes.get('event_code')}' already exists.") from exc
        return event

    def add_seats(self, event_id: int, seats: int) -> Event:
        now = self._clock.now()
        if not self._events.add_capacity(event_id, seats, now):
            raise EventNotFound(f"Event {event_id} was not found.")
        self._session.commit()
        event = self._events.get(event_id)
        assert event is not None
        return event

    def delete(self, event_id: int) -> None:
        event = self._events.get(event_id)
        if event is None:
            raise EventNotFound(f"Event {event_id} was not found.")
        now = self._clock.now()
        self._bookings.cancel_all_confirmed_for_event(event_id, now)
        self._events.soft_delete(event, now)
        self._session.commit()
