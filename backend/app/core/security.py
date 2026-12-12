from datetime import datetime, timedelta
from typing import Any, Protocol
import bcrypt
import jwt
from app.core.exceptions import Unauthenticated


class PasswordHasher(Protocol):
    def hash(self, plain: str) -> str: ...
    def verify(self, plain: str, hashed: str) -> bool: ...


class TokenService(Protocol):
    @property
    def expires_in_seconds(self) -> int: ...
    def create_access_token(self, user_id: int, role: str, now: datetime) -> str: ...
    def decode_access_token(self, token: str, now: datetime) -> dict[str, Any]: ...


class BcryptHasher:
    def __init__(self, rounds: int = 12) -> None:
        self._rounds = rounds

    def hash(self, plain: str) -> str:
        salt = bcrypt.gensalt(rounds=self._rounds)
        return bcrypt.hashpw(plain.encode("utf-8"), salt).decode("utf-8")

    def verify(self, plain: str, hashed: str) -> bool:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


class JwtTokenService:
    def __init__(self, secret: str, algorithm: str = "HS256", expire_minutes: int = 60) -> None:
        self._secret = secret
        self._algorithm = algorithm
        self._expire_minutes = expire_minutes

    @property
    def expires_in_seconds(self) -> int:
        return self._expire_minutes * 60

    def create_access_token(self, user_id: int, role: str, now: datetime) -> str:
        exp = now + timedelta(minutes=self._expire_minutes)
        payload = {"sub": str(user_id), "role": role, "iat": int(now.timestamp()), "exp": int(exp.timestamp())}
        return jwt.encode(payload, self._secret, algorithm=self._algorithm)

    def decode_access_token(self, token: str, now: datetime) -> dict[str, Any]:
        if not token:
            raise Unauthenticated("Authentication credentials were not provided.")
        try:
            payload = jwt.decode(
                token,
                self._secret,
                algorithms=[self._algorithm],
                options={"require": ["sub", "role", "exp"], "verify_exp": False},
            )
        except jwt.PyJWTError as exc:
            raise Unauthenticated("Invalid authentication token.") from exc
        exp = payload.get("exp")
        if not isinstance(exp, (int, float)) or now.timestamp() >= float(exp):
            raise Unauthenticated("Authentication token has expired.")
        return payload
