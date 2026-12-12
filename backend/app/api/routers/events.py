from decimal import Decimal
from fastapi import APIRouter, Depends, Query, Response, status
from app.api.deps import get_booking_service, get_clock, get_current_user, get_event_service, require_admin
from app.core.clock import Clock
from app.models.enums import EventCategory
from app.models.user import User
from app.schemas.booking import BookRequest, BookingOut
from app.schemas.common import Page
from app.schemas.event import AddSeatsRequest, EventCreate, EventFilters, EventOut, EventUpdate
from app.services.booking_service import BookingService
from app.services.event_service import EventService

router = APIRouter(prefix="/events", tags=["events"])


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(payload: EventCreate, _admin: User = Depends(require_admin), service: EventService = Depends(get_event_service), clock: Clock = Depends(get_clock)) -> EventOut:
    return EventOut.from_model(service.create(payload), clock.now())


@router.get("", response_model=Page[EventOut], status_code=status.HTTP_200_OK)
def list_events(page: int = Query(default=1, ge=1), page_size: int = Query(default=12, ge=1, le=100), _user: User = Depends(get_current_user), service: EventService = Depends(get_event_service), clock: Clock = Depends(get_clock)) -> Page[EventOut]:
    now = clock.now()
    items, total, pages = service.list_upcoming(page, page_size)
    return Page(items=[EventOut.from_model(ev, now) for ev in items], total=total, page=page, page_size=page_size, pages=pages)


@router.get("/search", response_model=Page[EventOut], status_code=status.HTTP_200_OK)
def search_events(
    name: str | None = Query(default=None, max_length=120),
    venue: str | None = Query(default=None, max_length=120),
    category: EventCategory | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    sort: str = Query(default="start_time"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    _user: User = Depends(get_current_user),
    service: EventService = Depends(get_event_service),
    clock: Clock = Depends(get_clock),
) -> Page[EventOut]:
    filters = EventFilters(name=name, venue=venue, category=category, date_from=date_from, date_to=date_to, min_price=min_price, max_price=max_price, sort=sort)  # type: ignore[arg-type]
    now = clock.now()
    items, total, pages = service.search(filters, page, page_size)
    return Page(items=[EventOut.from_model(ev, now) for ev in items], total=total, page=page, page_size=page_size, pages=pages)


@router.put("/{event_id}", response_model=EventOut, status_code=status.HTTP_200_OK)
def update_event(event_id: int, payload: EventUpdate, _admin: User = Depends(require_admin), service: EventService = Depends(get_event_service), clock: Clock = Depends(get_clock)) -> EventOut:
    return EventOut.from_model(service.update(event_id, payload), clock.now())


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, _admin: User = Depends(require_admin), service: EventService = Depends(get_event_service)) -> Response:
    service.delete(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_event(event_id: int, payload: BookRequest, current_user: User = Depends(get_current_user), service: BookingService = Depends(get_booking_service), clock: Clock = Depends(get_clock)) -> BookingOut:
    return BookingOut.from_model(service.book(current_user, event_id, payload.tickets), clock.now())


@router.post("/{event_id}/add-seats", response_model=EventOut, status_code=status.HTTP_200_OK)
def add_event_seats(event_id: int, payload: AddSeatsRequest, _admin: User = Depends(require_admin), service: EventService = Depends(get_event_service), clock: Clock = Depends(get_clock)) -> EventOut:
    return EventOut.from_model(service.add_seats(event_id, payload.seats), clock.now())
