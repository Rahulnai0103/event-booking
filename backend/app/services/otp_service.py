from datetime import datetime, timedelta
import logging
import secrets
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.clock import Clock
from app.core.config import Settings
from app.core.exceptions import InvalidCredentials
from app.core.security import BcryptHasher, JwtTokenService
from app.models.enums import Role
from app.models.user import User

logger = logging.getLogger(__name__)

# In-memory OTP store keyed by normalised phone or email
_OTP_STORE: dict[str, tuple[str, datetime]] = {}


def _normalize_target(identifier: str) -> str:
    cleaned = (identifier or "").strip()
    if "@" in cleaned:
        return cleaned.lower()
    digits = "".join(ch for ch in cleaned if ch.isdigit())
    if len(digits) == 10:
        return f"+91{digits}"
    if digits.startswith("91") and len(digits) == 12:
        return f"+{digits}"
    return cleaned


class OtpAuthService:
    def __init__(self, session: Session, settings: Settings, tokens: JwtTokenService, clock: Clock) -> None:
        self._session = session
        self._settings = settings
        self._tokens = tokens
        self._clock = clock

    def send_otp(self, identifier: str) -> tuple[str, int, str, str | None]:
        now = self._clock.now()
        target = _normalize_target(identifier)
        code = f"{secrets.randbelow(900000) + 100000}"
        _OTP_STORE[target] = (code, now + timedelta(minutes=5))
        print(f"[OTP] Target={target} Code={code}", flush=True)
        logger.info("[OTP] Target=%s Code=%s", target, code)
        return target, 300, "powershell_console", None

    def verify_otp(self, identifier: str, otp: str, name: str | None = None) -> tuple[User, str, int]:
        now = self._clock.now()
        target = _normalize_target(identifier)
        record = _OTP_STORE.get(target)
        if record is None:
            raise InvalidCredentials("No active OTP found. Request a new OTP first.")

        expected_code, expires_at = record
        if now > expires_at:
            _OTP_STORE.pop(target, None)
            raise InvalidCredentials("OTP expired. Request a new OTP.")

        if not secrets.compare_digest(otp.strip(), expected_code):
            raise InvalidCredentials("Invalid OTP.")

        _OTP_STORE.pop(target, None)

        if "@" in target:
            user = self._session.scalar(select(User).where(User.email == target))
            if user is None:
                local_part = target.split("@", 1)[0]
                display_name = (name or "").strip() or local_part
                hasher = BcryptHasher(rounds=self._settings.bcrypt_rounds)
                user = User(
                    name=display_name,
                    email=target,
                    phone=None,
                    password_hash=hasher.hash(secrets.token_urlsafe(16)),
                    role=Role.USER,
                    created_at=now,
                )
                self._session.add(user)
                self._session.commit()
                self._session.refresh(user)
        else:
            user = self._session.scalar(select(User).where(User.phone == target))
            if user is None:
                digits = target.removeprefix("+91")
                display_name = (name or "").strip() or f"Guest {digits[-4:]}"
                hasher = BcryptHasher(rounds=self._settings.bcrypt_rounds)
                user = User(
                    name=display_name,
                    email=f"mobile_{digits}@eventhive.local",
                    phone=target,
                    password_hash=hasher.hash(secrets.token_urlsafe(16)),
                    role=Role.USER,
                    created_at=now,
                )
                self._session.add(user)
                self._session.commit()
                self._session.refresh(user)

        token = self._tokens.create_access_token(user.id, user.role.value, now)
        return user, token, self._tokens.expires_in_seconds