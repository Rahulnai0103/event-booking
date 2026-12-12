from collections.abc import Generator
from fastapi import Depends, Header
from sqlalchemy.orm import Session
from app.core.clock import Clock, SystemClock
from app.core.config import Settings, get_settings
from app.core.exceptions import Forbidden, Unauthenticated
from app.core.security import BcryptHasher, JwtTokenService
from app.db.session import SessionLocal
from app.models.enums import Role
from app.models.user import User
from app.repositories.booking_repository import SqlAlchemyBookingRepository
from app.repositories.event_repository import SqlAlchemyEventRepository
from app.repositories.user_repository import SqlAlchemyUserRepository
from app.services.auth_service import AuthService
from app.services.booking_service import BookingService
from app.services.event_service import EventService


def get_settings_dep() -> Settings:
    return get_settings()


def get_clock() -> Clock:
    return SystemClock()


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_token_service(settings: Settings = Depends(get_settings_dep)) -> JwtTokenService:
    return JwtTokenService(secret=settings.jwt_secret, algorithm=settings.jwt_algorithm, expire_minutes=settings.jwt_expire_minutes)


def get_auth_service(
    db: Session = Depends(get_db),
    clock: Clock = Depends(get_clock),
    settings: Settings = Depends(get_settings_dep),
    tokens: JwtTokenService = Depends(get_token_service),
) -> AuthService:
    return AuthService(session=db, users=SqlAlchemyUserRepository(db), hasher=BcryptHasher(rounds=settings.bcrypt_rounds), tokens=tokens, clock=clock)


def get_event_service(db: Session = Depends(get_db), clock: Clock = Depends(get_clock)) -> EventService:
    return EventService(session=db, events=SqlAlchemyEventRepository(db), bookings=SqlAlchemyBookingRepository(db), clock=clock)


def get_booking_service(db: Session = Depends(get_db), clock: Clock = Depends(get_clock)) -> BookingService:
    return BookingService(session=db, events=SqlAlchemyEventRepository(db), bookings=SqlAlchemyBookingRepository(db), clock=clock)


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
    clock: Clock = Depends(get_clock),
    tokens: JwtTokenService = Depends(get_token_service),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise Unauthenticated("Missing or malformed Authorization header.")
    raw_token = authorization.removeprefix("Bearer ").strip()
    payload = tokens.decode_access_token(raw_token, clock.now())
    try:
        user_id = int(payload["sub"])
    except (KeyError, ValueError, TypeError) as exc:
        raise Unauthenticated("Invalid token subject.") from exc
    user = SqlAlchemyUserRepository(db).get(user_id)
    if user is None:
        raise Unauthenticated("User account no longer exists.")
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != Role.ADMIN:
        raise Forbidden("Administrator privileges are required.")
    return current_user
