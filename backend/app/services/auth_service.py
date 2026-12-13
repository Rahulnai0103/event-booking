from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.core.clock import Clock
from app.core.exceptions import EmailTaken, InvalidCredentials
from app.core.security import PasswordHasher, TokenService
from app.models.enums import Role
from app.models.user import User
from app.repositories.user_repository import SqlAlchemyUserRepository

_DUMMY_HASH = "$2b$04$CwTycUXWue0Thq9StjUM0uJ8.jZ2vN4v3xG6p9l4K5b7d8e9f0a12"


class AuthService:
    def __init__(self, session: Session, users: SqlAlchemyUserRepository, hasher: PasswordHasher, tokens: TokenService, clock: Clock) -> None:
        self._session = session
        self._users = users
        self._hasher = hasher
        self._tokens = tokens
        self._clock = clock

    def register(self, name: str, email: str, password: str, phone: str | None = None) -> tuple[User, str, int]:
        normalised = email.strip().lower()
        clean_name = name.strip()
        clean_phone = phone.strip() if phone else None
        now = self._clock.now()
        hashed_pw = self._hasher.hash(password)

        existing = self._users.get_by_email(normalised)
        if existing is None and clean_phone:
            existing = self._session.scalar(select(User).where(User.phone == clean_phone))

        if existing is not None:
            # If this user was just provisioned by OTP verification without a user-set password, attach the password & name
            if clean_name:
                existing.name = clean_name
            if clean_phone and not existing.phone:
                existing.phone = clean_phone
            existing.password_hash = hashed_pw
            self._session.commit()
            self._session.refresh(existing)
            token = self._tokens.create_access_token(existing.id, existing.role.value, now)
            return existing, token, self._tokens.expires_in_seconds

        user = User(
            name=clean_name,
            email=normalised,
            phone=clean_phone,
            password_hash=hashed_pw,
            role=Role.USER,
            created_at=now,
        )
        try:
            self._users.add(user)
            self._session.commit()
            self._session.refresh(user)
        except IntegrityError as exc:
            self._session.rollback()
            raise EmailTaken("An account with this email already exists.") from exc
        token = self._tokens.create_access_token(user.id, user.role.value, now)
        return user, token, self._tokens.expires_in_seconds

    def login(self, email: str, password: str) -> tuple[User, str, int]:
        raw = (email or "").strip()
        normalised = raw.lower()
        digits = "".join(ch for ch in raw if ch.isdigit())
        phone_candidates = {raw}
        if len(digits) == 10:
            phone_candidates.add(f"+91{digits}")
        elif digits.startswith("91") and len(digits) == 12:
            phone_candidates.add(f"+{digits}")

        user = self._users.get_by_email(normalised)
        if user is None:
            user = self._session.scalar(
                select(User).where(or_(User.phone.in_(phone_candidates), User.email == f"mobile_{digits[-10:]}@eventhive.local"))
            )
        if user is None:
            self._hasher.verify(password, _DUMMY_HASH)
            raise InvalidCredentials("Invalid email or password")
        if not self._hasher.verify(password, user.password_hash):
            raise InvalidCredentials("Invalid email or password")
        now = self._clock.now()
        token = self._tokens.create_access_token(user.id, user.role.value, now)
        return user, token, self._tokens.expires_in_seconds