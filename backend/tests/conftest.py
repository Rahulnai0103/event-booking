from collections.abc import Generator
from datetime import datetime, timezone
from pathlib import Path
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from app.api.deps import get_clock, get_db, get_settings_dep
from app.core.config import Settings
from app.core.security import BcryptHasher, JwtTokenService
from app.db.base import Base
from app.db.session import register_sqlite_pragmas
from app.main import create_app
from app.models.enums import Role
from app.models.user import User


class FakeClock:
    def __init__(self, initial: datetime | None = None) -> None:
        self._now = initial or datetime(2026, 12, 11, 10, 0, 0, tzinfo=timezone.utc)

    def now(self) -> datetime:
        return self._now

    def set(self, dt: datetime) -> None:
        self._now = dt


@pytest.fixture
def fake_clock() -> FakeClock:
    return FakeClock()


@pytest.fixture
def test_settings(tmp_path: Path) -> Settings:
    return Settings(
        database_url=f"sqlite:///{tmp_path / 'test_eventhive.db'}",
        jwt_secret="test-secret-key-at-least-32-characters",
        jwt_algorithm="HS256",
        jwt_expire_minutes=60,
        bcrypt_rounds=4,
        cors_origins="http://localhost:5173",
    )


@pytest.fixture
def db_session(test_settings: Settings) -> Generator[Session, None, None]:
    engine = create_engine(test_settings.database_url, connect_args={"check_same_thread": False})
    register_sqlite_pragmas(engine)
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture
def client(db_session: Session, fake_clock: FakeClock, test_settings: Settings) -> Generator[TestClient, None, None]:
    app = create_app(test_settings)
    app.dependency_overrides[get_db] = lambda: (yield db_session)
    app.dependency_overrides[get_clock] = lambda: fake_clock
    app.dependency_overrides[get_settings_dep] = lambda: test_settings
    with TestClient(app) as c:
        yield c


@pytest.fixture
def make_user(db_session: Session, fake_clock: FakeClock):
    hasher = BcryptHasher(rounds=4)

    def _create(email: str = "user@example.com", name: str = "Test User", password: str = "Secret123", role: Role = Role.USER) -> User:
        user = User(name=name, email=email.lower().strip(), password_hash=hasher.hash(password), role=role, created_at=fake_clock.now())
        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)
        return user

    return _create


@pytest.fixture
def auth_headers(test_settings: Settings, fake_clock: FakeClock):
    tokens = JwtTokenService(secret=test_settings.jwt_secret, algorithm=test_settings.jwt_algorithm, expire_minutes=test_settings.jwt_expire_minutes)

    def _headers(user: User) -> dict[str, str]:
        return {"Authorization": f"Bearer {tokens.create_access_token(user.id, user.role.value, fake_clock.now())}"}

    return _headers
