from datetime import datetime, timedelta
import logging
import secrets
import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.clock import Clock
from app.core.config import Settings
from app.core.exceptions import InvalidCredentials
from app.core.security import BcryptHasher, JwtTokenService
from app.models.enums import Role
from app.models.user import User

logger = logging.getLogger(__name__)

# In-memory OTP store keyed by normalised +91XXXXXXXXXX phone number
_OTP_STORE: dict[str, tuple[str, datetime]] = {}


class OtpAuthService:
    def __init__(self, session: Session, settings: Settings, tokens: JwtTokenService, clock: Clock) -> None:
        self._session = session
        self._settings = settings
        self._tokens = tokens
        self._clock = clock

    def send_otp(self, phone: str) -> tuple[str, int, str, str | None]:
        now = self._clock.now()
        code = f"{secrets.randbelow(900000) + 100000}"
        _OTP_STORE[phone] = (code, now + timedelta(minutes=5))

        if self._settings.fast2sms_api_key:
            try:
                httpx.post(
                    "https://www.fast2sms.com/dev/bulkV2",
                    headers={"authorization": self._settings.fast2sms_api_key},
                    json={"route": "otp", "variables_values": code, "numbers": phone.removeprefix("+91")},
                    timeout=6.0,
                )
                return phone, 300, "sms_gateway", None
            except Exception as exc:
                logger.warning("SMS gateway fallback triggered: %s", exc)

        logger.info("[DEV SMS GATEWAY] OTP for %s is %s", phone, code)
        return phone, 300, "dev_preview", code

    def verify_otp(self, phone: str, otp: str, name: str | None = None) -> tuple[User, str, int]:
        now = self._clock.now()
        record = _OTP_STORE.get(phone)
        if record is None:
            raise InvalidCredentials("No active OTP found for this mobile number. Please request a new OTP.")

        expected_code, expires_at = record
        if now > expires_at:
            _OTP_STORE.pop(phone, None)
            raise InvalidCredentials("This OTP has expired. Please request a new one.")

        if not secrets.compare_digest(otp.strip(), expected_code):
            raise InvalidCredentials("Incorrect OTP code. Please check and try again.")

        _OTP_STORE.pop(phone, None)

        user = self._session.scalar(select(User).where(User.phone == phone))
        if user is None:
            digits = phone.removeprefix("+91")
            display_name = (name or "").strip() or f"Guest {digits[-4:]}"
            hasher = BcryptHasher(rounds=self._settings.bcrypt_rounds)
            user = User(
                name=display_name,
                email=f"mobile_{digits}@eventhive.local",
                phone=phone,
                password_hash=hasher.hash(secrets.token_urlsafe(16)),
                role=Role.USER,
                created_at=now,
            )
            self._session.add(user)
            self._session.commit()
            self._session.refresh(user)

        token = self._tokens.create_access_token(user.id, user.role.value, now)
        return user, token, self._tokens.expires_in_seconds
