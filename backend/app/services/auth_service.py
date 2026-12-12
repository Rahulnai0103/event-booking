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

    def register(self, name: str, email: str, password: str) -> tuple[User, str, int]:
        normalised = email.strip().lower()
        if self._users.get_by_email(normalised) is not None:
            raise EmailTaken("An account with this email already exists.")
        now = self._clock.now()
        user = User(name=name.strip(), email=normalised, password_hash=self._hasher.hash(password), role=Role.USER, created_at=now)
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
        normalised = email.strip().lower()
        user = self._users.get_by_email(normalised)
        if user is None:
            self._hasher.verify(password, _DUMMY_HASH)
            raise InvalidCredentials("Invalid email or password")
        if not self._hasher.verify(password, user.password_hash):
            raise InvalidCredentials("Invalid email or password")
        now = self._clock.now()
        token = self._tokens.create_access_token(user.id, user.role.value, now)
        return user, token, self._tokens.expires_in_seconds
