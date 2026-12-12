from typing import Any


class AppError(Exception):
    status_code: int = 400
    code: str = "APP_ERROR"

    def __init__(self, message: str, details: list[dict[str, Any]] | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.details = details


class Unauthenticated(AppError):
    status_code = 401
    code = "UNAUTHENTICATED"


class InvalidCredentials(AppError):
    status_code = 401
    code = "INVALID_CREDENTIALS"


class Forbidden(AppError):
    status_code = 403
    code = "FORBIDDEN"


class NotBookingOwner(AppError):
    status_code = 403
    code = "NOT_BOOKING_OWNER"


class EventNotFound(AppError):
    status_code = 404
    code = "EVENT_NOT_FOUND"


class BookingNotFound(AppError):
    status_code = 404
    code = "BOOKING_NOT_FOUND"


class EmailTaken(AppError):
    status_code = 409
    code = "EMAIL_TAKEN"


class EventCodeExists(AppError):
    status_code = 409
    code = "EVENT_CODE_EXISTS"


class EventStarted(AppError):
    status_code = 409
    code = "EVENT_STARTED"


class SoldOut(AppError):
    status_code = 409
    code = "SOLD_OUT"


class InsufficientSeats(AppError):
    status_code = 409
    code = "INSUFFICIENT_SEATS"


class AlreadyCancelled(AppError):
    status_code = 409
    code = "ALREADY_CANCELLED"
