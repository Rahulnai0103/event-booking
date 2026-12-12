from datetime import date, datetime, time, timezone
from decimal import Decimal
import re
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, StrictInt, field_validator, model_validator
from app.models.enums import EventCategory
from app.models.event import Event
from app.schemas.common import Money

EVENT_CODE_PATTERN = re.compile(r"^[A-Z0-9][A-Z0-9_-]{2,31}$")


def _normalise_event_code(raw: str) -> str:
    code = raw.strip().upper()
    if not EVENT_CODE_PATTERN.match(code):
        raise ValueError("Event code must be 3-32 chars (A-Z, 0-9, _, -) starting with alphanumeric.")
    return code


def _validate_aware_dt(dt: datetime) -> datetime:
    if dt.tzinfo is None or dt.tzinfo.utcoffset(dt) is None:
        raise ValueError("start_time must be a timezone-aware ISO-8601 datetime.")
    return dt.astimezone(timezone.utc)


def _validate_price(val: Decimal) -> Decimal:
    if val < Decimal("0.00") or val > Decimal("99999999.99"):
        raise ValueError("ticket_price must be between 0.00 and 99999999.99.")
    if val.as_tuple().exponent < -2:
        raise ValueError("ticket_price cannot have more than 2 decimal places.")
    return val.quantize(Decimal("0.01"))


class EventCreate(BaseModel):
    event_code: str
    name: str = Field(min_length=3, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    venue: str = Field(min_length=2, max_length=120)
    category: EventCategory
    start_time: datetime
    ticket_price: Decimal
    total_seats: StrictInt = Field(ge=1, le=1_000_000)
    image_url: HttpUrl | None = None

    @field_validator("event_code")
    @classmethod
    def _clean_code(cls, v: str) -> str:
        return _normalise_event_code(v)

    @field_validator("name", "venue")
    @classmethod
    def _trim_required(cls, v: str) -> str:
        trimmed = v.strip()
        if len(trimmed) < 2:
            raise ValueError("Field cannot be blank.")
        return trimmed

    @field_validator("start_time")
    @classmethod
    def _clean_start_time(cls, v: datetime) -> datetime:
        return _validate_aware_dt(v)

    @field_validator("ticket_price")
    @classmethod
    def _clean_price(cls, v: Decimal) -> Decimal:
        return _validate_price(v)


class EventUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    event_code: str | None = None
    name: str | None = Field(default=None, min_length=3, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    venue: str | None = Field(default=None, min_length=2, max_length=120)
    category: EventCategory | None = None
    start_time: datetime | None = None
    ticket_price: Decimal | None = None
    image_url: HttpUrl | None = None

    @field_validator("event_code")
    @classmethod
    def _clean_code(cls, v: str | None) -> str | None:
        return _normalise_event_code(v) if v is not None else None

    @field_validator("start_time")
    @classmethod
    def _clean_start_time(cls, v: datetime | None) -> datetime | None:
        return _validate_aware_dt(v) if v is not None else None

    @field_validator("ticket_price")
    @classmethod
    def _clean_price(cls, v: Decimal | None) -> Decimal | None:
        return _validate_price(v) if v is not None else None


class AddSeatsRequest(BaseModel):
    seats: StrictInt = Field(ge=1, le=100_000)


class EventFilters(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    venue: str | None = Field(default=None, max_length=120)
    category: EventCategory | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    min_price: Decimal | None = Field(default=None, ge=0)
    max_price: Decimal | None = Field(default=None, ge=0)
    sort: Literal["start_time", "price_asc", "price_desc", "name"] = "start_time"

    @field_validator("date_from", mode="before")
    @classmethod
    def _parse_date_from(cls, v: object) -> object:
        if isinstance(v, str) and len(v) == 10:
            return datetime.combine(date.fromisoformat(v), time.min, tzinfo=timezone.utc)
        return v

    @field_validator("date_to", mode="before")
    @classmethod
    def _parse_date_to(cls, v: object) -> object:
        if isinstance(v, str) and len(v) == 10:
            return datetime.combine(date.fromisoformat(v), time.max, tzinfo=timezone.utc)
        return v

    @field_validator("date_from", "date_to")
    @classmethod
    def _ensure_aware(cls, v: datetime | None) -> datetime | None:
        if v is None:
            return None
        if v.tzinfo is None or v.tzinfo.utcoffset(v) is None:
            return v.replace(tzinfo=timezone.utc)
        return v.astimezone(timezone.utc)

    @model_validator(mode="after")
    def _validate_ranges(self) -> "EventFilters":
        if self.min_price is not None and self.max_price is not None and self.min_price > self.max_price:
            raise ValueError("min_price cannot exceed max_price.")
        if self.date_from is not None and self.date_to is not None and self.date_from > self.date_to:
            raise ValueError("date_from cannot be after date_to.")
        return self


class EventOut(BaseModel):
    id: int
    event_code: str
    name: str
    description: str | None
    venue: str
    category: EventCategory
    start_time: datetime
    ticket_price: Money
    total_seats: int
    seats_available: int
    image_url: str | None
    is_sold_out: bool
    has_started: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, event: Event, now: datetime) -> "EventOut":
        return cls(
            id=event.id,
            event_code=event.event_code,
            name=event.name,
            description=event.description,
            venue=event.venue,
            category=event.category,
            start_time=event.start_time,
            ticket_price=event.ticket_price,
            total_seats=event.total_seats,
            seats_available=event.seats_available,
            image_url=event.image_url,
            is_sold_out=event.seats_available == 0,
            has_started=event.start_time <= now,
            created_at=event.created_at,
            updated_at=event.updated_at,
        )
