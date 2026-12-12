from enum import Enum


class Role(str, Enum):
    USER = "user"
    ADMIN = "admin"


class EventCategory(str, Enum):
    CONCERT = "concert"
    CONFERENCE = "conference"
    SPORTS = "sports"
    THEATRE = "theatre"
    WORKSHOP = "workshop"
    OTHER = "other"


class BookingStatus(str, Enum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


class CancelReason(str, Enum):
    USER = "user"
    EVENT_DELETED = "event_deleted"
