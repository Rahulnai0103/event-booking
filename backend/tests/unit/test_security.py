from datetime import datetime, timedelta, timezone
import pytest
from app.core.exceptions import Unauthenticated
from app.core.security import BcryptHasher, JwtTokenService


def test_hash_and_verify_password() -> None:
    hasher = BcryptHasher(rounds=4)
    h1 = hasher.hash("Secret123")
    h2 = hasher.hash("Secret123")
    assert h1 != "Secret123" and h1 != h2
    assert hasher.verify("Secret123", h1) is True
    assert hasher.verify("Wrong123", h1) is False


def test_jwt_round_trip_and_expiry() -> None:
    now = datetime(2026, 12, 11, 10, 0, tzinfo=timezone.utc)
    svc = JwtTokenService(secret="test-secret-key-at-least-32-bytes", expire_minutes=60)
    tok = svc.create_access_token(7, "admin", now)
    assert svc.decode_access_token(tok, now)["sub"] == "7"
    with pytest.raises(Unauthenticated):
        svc.decode_access_token(tok, now + timedelta(minutes=61))
