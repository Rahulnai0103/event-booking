from datetime import datetime, timezone
import re
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_booking_service, get_clock, get_current_user, get_db, require_admin
from app.core.clock import Clock
from app.models.booking import Booking
from app.models.enums import BookingStatus
from app.models.user import User
from app.schemas.booking import BookingListOut, BookingOut
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["bookings"])


class CheckInOut(BaseModel):
    booking_id: int
    booking_ref: str
    event_code: str
    event_name: str
    tickets: int
    status: str
    already_checked_in: bool
    checked_in_at: str


def _parse_booking_id(raw: str) -> int:
    text = (raw or "").strip().upper()
    qr_match = re.search(r"PASS:EH-(\d+)", text)
    if qr_match:
        return int(qr_match.group(1))
    ref_match = re.search(r"\bEH-(\d+)\b", text)
    if ref_match:
        return int(ref_match.group(1))
    digits_match = re.fullmatch(r"#?(\d+)", text)
    if digits_match:
        return int(digits_match.group(1))
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Unrecognized pass reference. Scan a valid pass QR or enter EH-0001 / booking ID.",
    )


@router.get("/me", response_model=BookingListOut, status_code=status.HTTP_200_OK)
def get_my_bookings(status_filter: BookingStatus | None = Query(default=None, alias="status"), current_user: User = Depends(get_current_user), service: BookingService = Depends(get_booking_service), clock: Clock = Depends(get_clock)) -> BookingListOut:
    now = clock.now()
    items = service.list_mine(current_user, status=status_filter)
    projected = [BookingOut.from_model(b, now) for b in items]
    return BookingListOut(items=projected, total=len(projected))


@router.post("/{booking_id}/cancel", response_model=BookingOut, status_code=status.HTTP_200_OK)
def cancel_booking(booking_id: int, current_user: User = Depends(get_current_user), service: BookingService = Depends(get_booking_service), clock: Clock = Depends(get_clock)) -> BookingOut:
    return BookingOut.from_model(service.cancel(current_user, booking_id), clock.now())


@router.post("/{raw_ref}/check-in", response_model=CheckInOut, status_code=status.HTTP_200_OK)
def check_in_pass(
    raw_ref: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
    clock: Clock = Depends(get_clock),
) -> CheckInOut:
    booking_id = _parse_booking_id(raw_ref)
    booking = db.scalar(
        select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking_id)
    )
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Pass #{booking_id} was not found.")

    if booking.status != BookingStatus.CONFIRMED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Pass EH-{booking.id:04d} is {booking.status.value} and cannot be admitted.",
        )

    existing_ts = getattr(booking, "checked_in_at", None)
    now_dt = clock.now() if clock else datetime.now(timezone.utc)
    already = existing_ts is not None
    ts_to_use = existing_ts or now_dt

    if not already and hasattr(booking, "checked_in_at"):
        booking.checked_in_at = ts_to_use
        db.add(booking)
        db.commit()
        db.refresh(booking)

    ev_code = booking.event.event_code if booking.event else "EVENT"
    ev_name = booking.event.name if booking.event else "EventHive Pass"

    return CheckInOut(
        booking_id=booking.id,
        booking_ref=f"EH-{booking.id:04d}",
        event_code=ev_code,
        event_name=ev_name,
        tickets=booking.tickets,
        status="checked_in",
        already_checked_in=already,
        checked_in_at=ts_to_use.isoformat(),
    )