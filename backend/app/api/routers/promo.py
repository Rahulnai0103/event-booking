from decimal import Decimal, ROUND_HALF_UP
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.event import Event
from app.models.user import User

router = APIRouter(prefix="/promo", tags=["promo"])

PROMO_CATALOG: dict[str, dict] = {
    "EARLY20": {
        "type": "percent",
        "value": Decimal("20.00"),
        "min_tickets": 1,
        "description": "20% early-bird discount",
    },
    "FLAT150": {
        "type": "flat",
        "value": Decimal("150.00"),
        "min_tickets": 1,
        "description": "Flat ₹150 off total order",
    },
    "SQUAD4": {
        "type": "percent",
        "value": Decimal("15.00"),
        "min_tickets": 4,
        "description": "15% group discount on 4+ passes",
    },
}


class PromoValidateIn(BaseModel):
    code: str = Field(min_length=2, max_length=32)
    event_id: int = Field(ge=1)
    tickets: int = Field(ge=1, le=100)


class PromoValidateOut(BaseModel):
    valid: bool
    code: str
    description: str
    subtotal: Decimal
    discount: Decimal
    final_total: Decimal


def _money(val: Decimal) -> Decimal:
    return val.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


@router.post("/validate", response_model=PromoValidateOut, status_code=status.HTTP_200_OK)
def validate_promo(
    payload: PromoValidateIn,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PromoValidateOut:
    event = db.scalar(select(Event).where(Event.id == payload.event_id, Event.deleted_at.is_(None)))
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")

    subtotal = _money(Decimal(str(event.ticket_price)) * Decimal(payload.tickets))
    normalized_code = payload.code.strip().upper()
    rule = PROMO_CATALOG.get(normalized_code)

    if rule is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid promo code. Try EARLY20, FLAT150, or SQUAD4.",
        )

    if payload.tickets < rule["min_tickets"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{normalized_code} requires at least {rule['min_tickets']} passes.",
        )

    if rule["type"] == "percent":
        raw_discount = subtotal * (rule["value"] / Decimal("100"))
    else:
        raw_discount = rule["value"]

    discount = _money(min(subtotal, max(Decimal("0.00"), raw_discount)))
    final_total = _money(max(Decimal("0.00"), subtotal - discount))

    return PromoValidateOut(
        valid=True,
        code=normalized_code,
        description=rule["description"],
        subtotal=subtotal,
        discount=discount,
        final_total=final_total,
    )