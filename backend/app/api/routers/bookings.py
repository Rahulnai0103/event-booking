from fastapi import APIRouter, Depends, Query, status
from app.api.deps import get_booking_service, get_clock, get_current_user
from app.core.clock import Clock
from app.models.enums import BookingStatus
from app.models.user import User
from app.schemas.booking import BookingListOut, BookingOut
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.get("/me", response_model=BookingListOut, status_code=status.HTTP_200_OK)
def get_my_bookings(status_filter: BookingStatus | None = Query(default=None, alias="status"), current_user: User = Depends(get_current_user), service: BookingService = Depends(get_booking_service), clock: Clock = Depends(get_clock)) -> BookingListOut:
    now = clock.now()
    items = service.list_mine(current_user, status=status_filter)
    projected = [BookingOut.from_model(b, now) for b in items]
    return BookingListOut(items=projected, total=len(projected))


@router.post("/{booking_id}/cancel", response_model=BookingOut, status_code=status.HTTP_200_OK)
def cancel_booking(booking_id: int, current_user: User = Depends(get_current_user), service: BookingService = Depends(get_booking_service), clock: Clock = Depends(get_clock)) -> BookingOut:
    return BookingOut.from_model(service.cancel(current_user, booking_id), clock.now())
