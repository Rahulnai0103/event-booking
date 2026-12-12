from datetime import datetime
from sqlalchemy import asc, desc, func, select, update
from sqlalchemy.orm import Session
from app.models.event import Event
from app.schemas.event import EventFilters


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


class SqlAlchemyEventRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, event: Event) -> Event:
        self._session.add(event)
        self._session.flush()
        return event

    def get(self, event_id: int, *, include_deleted: bool = False) -> Event | None:
        stmt = select(Event).where(Event.id == event_id)
        if not include_deleted:
            stmt = stmt.where(Event.deleted_at.is_(None))
        return self._session.scalar(stmt)

    def get_by_code(self, code: str) -> Event | None:
        stmt = select(Event).where(Event.event_code == code.strip().upper())
        return self._session.scalar(stmt)

    def list_upcoming(self, now: datetime, page: int, page_size: int) -> tuple[list[Event], int]:
        conditions = [Event.deleted_at.is_(None), Event.start_time > now]
        total = self._session.scalar(select(func.count(Event.id)).where(*conditions)) or 0
        stmt = (
            select(Event)
            .where(*conditions)
            .order_by(asc(Event.start_time), asc(Event.id))
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(self._session.scalars(stmt).all()), int(total)

    def search(self, filters: EventFilters, now: datetime, page: int, page_size: int) -> tuple[list[Event], int]:
        conditions = [Event.deleted_at.is_(None), Event.start_time > now]
        if filters.name:
            conditions.append(Event.name.ilike(f"%{_escape_like(filters.name.strip())}%", escape="\\"))
        if filters.venue:
            conditions.append(Event.venue.ilike(f"%{_escape_like(filters.venue.strip())}%", escape="\\"))
        if filters.category is not None:
            conditions.append(Event.category == filters.category)
        if filters.date_from is not None:
            conditions.append(Event.start_time >= filters.date_from)
        if filters.date_to is not None:
            conditions.append(Event.start_time <= filters.date_to)
        if filters.min_price is not None:
            conditions.append(Event.ticket_price >= filters.min_price)
        if filters.max_price is not None:
            conditions.append(Event.ticket_price <= filters.max_price)

        order_map = {
            "start_time": (asc(Event.start_time), asc(Event.id)),
            "price_asc": (asc(Event.ticket_price), asc(Event.start_time)),
            "price_desc": (desc(Event.ticket_price), asc(Event.start_time)),
            "name": (asc(Event.name), asc(Event.start_time)),
        }
        total = self._session.scalar(select(func.count(Event.id)).where(*conditions)) or 0
        stmt = (
            select(Event)
            .where(*conditions)
            .order_by(*order_map[filters.sort])
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(self._session.scalars(stmt).all()), int(total)

    def update_fields(self, event: Event, data: dict, now: datetime) -> Event:
        for key, value in data.items():
            setattr(event, key, value)
        event.updated_at = now
        self._session.flush()
        return event

    def soft_delete(self, event: Event, now: datetime) -> None:
        event.deleted_at = now
        event.updated_at = now
        self._session.flush()

    def decrement_seats_if_available(self, event_id: int, n: int, now: datetime) -> bool:
        stmt = (
            update(Event)
            .where(
                Event.id == event_id,
                Event.deleted_at.is_(None),
                Event.start_time > now,
                Event.seats_available >= n,
            )
            .values(seats_available=Event.seats_available - n, updated_at=now)
        )
        result = self._session.execute(stmt)
        return (result.rowcount or 0) == 1

    def increment_seats(self, event_id: int, n: int, now: datetime) -> None:
        stmt = (
            update(Event)
            .where(Event.id == event_id)
            .values(seats_available=Event.seats_available + n, updated_at=now)
        )
        self._session.execute(stmt)

    def add_capacity(self, event_id: int, seats: int, now: datetime) -> bool:
        stmt = (
            update(Event)
            .where(Event.id == event_id, Event.deleted_at.is_(None))
            .values(
                total_seats=Event.total_seats + seats,
                seats_available=Event.seats_available + seats,
                updated_at=now,
            )
        )
        result = self._session.execute(stmt)
        return (result.rowcount or 0) == 1
