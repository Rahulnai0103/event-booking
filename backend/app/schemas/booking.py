from datetime import datetime
from pydantic import BaseModel, Field, StrictInt
from app.models.booking import Booking
from app.models.enums import BookingStatus, CancelReason, EventCategory
from app.schemas.common import Money


class BookRequest(BaseModel):
    tickets: StrictInt = Field(ge=1)


class EventSummary(BaseModel):
    model_config = {"from_attributes": True}
    id: int
    event_code: str
    name: str
    venue: str
    category: EventCategory
    start_time: datetime
    image_url: str | None


class BookingOut(BaseModel):
    id: int
    event_id: int
    tickets: int
    unit_price: Money
    total_price: Money
    status: BookingStatus
    booked_at: datetime
    cancelled_at: datetime | None
    cancel_reason: CancelReason | None
    can_cancel: bool
    event: EventSummary

    @classmethod
    def from_model(cls, booking: Booking, now: datetime) -> "BookingOut":
        can_cancel = booking.status == BookingStatus.CONFIRMED and now < booking.event.start_time
        return cls(
            id=booking.id,
            event_id=booking.event_id,
            tickets=booking.tickets,
            unit_price=booking.unit_price,
            total_price=booking.total_price,
            status=booking.status,
            booked_at=booking.booked_at,
            cancelled_at=booking.cancelled_at,
            cancel_reason=booking.cancel_reason,
            can_cancel=can_cancel,
            event=EventSummary.model_validate(booking.event),
        )


class BookingListOut(BaseModel):
    items: list[BookingOut]
    total: int
