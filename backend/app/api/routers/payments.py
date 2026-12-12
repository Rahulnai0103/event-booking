from decimal import Decimal
import hashlib
import hmac
import secrets
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field, StrictInt
from sqlalchemy.orm import Session
from app.api.deps import get_booking_service, get_clock, get_current_user, get_db, get_settings_dep
from app.core.clock import Clock
from app.core.config import Settings
from app.core.exceptions import EventNotFound, EventStarted, InsufficientSeats, InvalidCredentials, SoldOut
from app.models.user import User
from app.repositories.event_repository import SqlAlchemyEventRepository
from app.schemas.booking import BookingOut
from app.services.booking_service import BookingService

router = APIRouter(prefix="/payments/razorpay", tags=["payments"])


class RazorpayOrderIn(BaseModel):
    event_id: StrictInt
    tickets: StrictInt = Field(ge=1)


class RazorpayOrderOut(BaseModel):
    order_id: str
    amount_paise: int
    currency: str = "INR"
    key_id: str
    mode: str
    upi_uri: str
    event_name: str


class RazorpayVerifyIn(BaseModel):
    event_id: StrictInt
    tickets: StrictInt = Field(ge=1)
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


@router.post("/order", response_model=RazorpayOrderOut, status_code=status.HTTP_201_CREATED)
def create_razorpay_order(
    payload: RazorpayOrderIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    clock: Clock = Depends(get_clock),
) -> RazorpayOrderOut:
    ev = SqlAlchemyEventRepository(db).get(payload.event_id)
    if ev is None:
        raise EventNotFound("Event not found.")
    if ev.start_time <= clock.now():
        raise EventStarted("This event has already started.")
    if ev.seats_available == 0:
        raise SoldOut("This event is sold out.")
    if payload.tickets > ev.seats_available:
        raise InsufficientSeats(f"Only {ev.seats_available} seat(s) left.")

    total_inr = (Decimal(str(ev.ticket_price)) * payload.tickets).quantize(Decimal("0.01"))
    amount_paise = int(total_inr * 100)
    upi_uri = f"upi://pay?pa=eventhive@icici&pn=EventHive%20Box%20Office&am={total_inr}&cu=INR&tn={ev.event_code}"

    if settings.razorpay_key_id and settings.razorpay_key_secret and amount_paise > 0:
        import razorpay
        client = razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
        order = client.order.create({"amount": amount_paise, "currency": "INR", "receipt": f"eh_{ev.id}_{current_user.id}"})
        return RazorpayOrderOut(
            order_id=order["id"],
            amount_paise=amount_paise,
            key_id=settings.razorpay_key_id,
            mode="live_razorpay",
            upi_uri=upi_uri,
            event_name=ev.name,
        )

    sim_order_id = f"order_EH{secrets.token_hex(6).upper()}"
    return RazorpayOrderOut(
        order_id=sim_order_id,
        amount_paise=amount_paise,
        key_id="rzp_test_eventhive_demo",
        mode="simulated_qr_gateway",
        upi_uri=upi_uri,
        event_name=ev.name,
    )


@router.post("/verify", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def verify_razorpay_payment(
    payload: RazorpayVerifyIn,
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings_dep),
    booking_svc: BookingService = Depends(get_booking_service),
    clock: Clock = Depends(get_clock),
) -> BookingOut:
    if settings.razorpay_key_id and settings.razorpay_key_secret and not payload.razorpay_order_id.startswith("order_EH"):
        body = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}".encode("utf-8")
        expected_sig = hmac.new(settings.razorpay_key_secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected_sig, payload.razorpay_signature):
            raise InvalidCredentials("Razorpay payment signature verification failed.")

    booking = booking_svc.book(current_user, payload.event_id, payload.tickets)
    return BookingOut.from_model(booking, clock.now())
