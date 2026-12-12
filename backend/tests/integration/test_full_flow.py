from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker
from app.api.deps import get_clock, get_db, get_settings_dep
from app.core.security import BcryptHasher, JwtTokenService
from app.db.base import Base
from app.db.session import build_engine
from app.main import create_app
from app.models.enums import EventCategory, Role
from app.models.event import Event
from app.models.user import User


def test_end_to_end_booking_search_update_cancel_and_delete(client: TestClient, fake_clock, make_user, auth_headers) -> None:
    assert client.get("/api/health").status_code == 200

    reg = client.post("/api/auth/register", json={"name": "Rahul", "email": "rahul@example.com", "password": "Secret123"})
    assert reg.status_code == 201
    user_h = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    login = client.post("/api/auth/login", json={"email": "rahul@example.com", "password": "Secret123"})
    assert login.status_code == 200
    assert client.post("/api/auth/login", json={"email": "rahul@example.com", "password": "Wrong123"}).status_code == 401

    admin = make_user(email="admin@eventhive.dev", role=Role.ADMIN)
    admin_h = auth_headers(admin)

    ev = client.post(
        "/api/events",
        headers=admin_h,
        json={
            "event_code": "CONF-2026",
            "name": "DevSummit",
            "venue": "Pune",
            "category": "conference",
            "start_time": (fake_clock.now() + timedelta(days=5)).isoformat(),
            "ticket_price": 199.99,
            "total_seats": 10,
        },
    )
    assert ev.status_code == 201
    event_id = ev.json()["id"]

    # Duplicate code rejected
    dup = client.post(
        "/api/events",
        headers=admin_h,
        json={
            "event_code": "conf-2026",
            "name": "Dup",
            "venue": "Pune",
            "category": "conference",
            "start_time": (fake_clock.now() + timedelta(days=6)).isoformat(),
            "ticket_price": 100.00,
            "total_seats": 5,
        },
    )
    assert dup.status_code == 409

    # Search
    srch = client.get("/api/events/search", headers=user_h, params={"name": "Summit", "category": "conference"})
    assert srch.status_code == 200 and srch.json()["total"] == 1

    # Book 3 tickets -> 599.97 exact
    bk = client.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 3})
    assert bk.status_code == 201
    assert bk.json()["total_price"] == 599.97
    booking_id = bk.json()["id"]

    # Over-book & invalid float rejected
    assert client.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 8}).status_code == 409
    assert client.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 2.5}).status_code == 422

    # Admin cannot cancel another user's booking
    assert client.post(f"/api/bookings/{booking_id}/cancel", headers=admin_h).status_code == 403

    # Owner cancels -> double cancel 409
    cancel = client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h)
    assert cancel.status_code == 200 and cancel.json()["status"] == "cancelled"
    assert client.post(f"/api/bookings/{booking_id}/cancel", headers=user_h).status_code == 409

    # Add seats & update & soft delete
    assert client.post(f"/api/events/{event_id}/add-seats", headers=admin_h, json={"seats": 20}).json()["total_seats"] == 30
    assert client.put(f"/api/events/{event_id}", headers=admin_h, json={"venue": "Mumbai"}).json()["venue"] == "Mumbai"
    assert client.delete(f"/api/events/{event_id}", headers=admin_h).status_code == 204
    assert client.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 1}).status_code == 404


def test_concurrency_never_oversells(test_settings, fake_clock) -> None:
    engine = build_engine(test_settings.database_url)
    Base.metadata.create_all(bind=engine)
    SessionFactory = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    hasher = BcryptHasher(rounds=4)
    tokens = JwtTokenService(test_settings.jwt_secret, "HS256", 60)

    with SessionFactory() as db:
        now = fake_clock.now()
        ev = Event(event_code="RACE-1", name="Race", venue="Hall", category=EventCategory.CONCERT, start_time=now + timedelta(days=2), ticket_price=Decimal("100.00"), total_seats=5, seats_available=5, created_at=now, updated_at=now)
        db.add(ev)
        db.flush()
        event_id = ev.id
        headers_list = []
        for i in range(15):
            u = User(name=f"U{i}", email=f"u{i}@example.com", password_hash=hasher.hash("Secret123"), role=Role.USER, created_at=now)
            db.add(u)
            db.flush()
            headers_list.append({"Authorization": f"Bearer {tokens.create_access_token(u.id, 'user', now)}"})
        db.commit()

    app = create_app(test_settings)
    app.dependency_overrides[get_clock] = lambda: fake_clock
    app.dependency_overrides[get_settings_dep] = lambda: test_settings
    app.dependency_overrides[get_db] = lambda: (yield from [SessionFactory()])

    def _db_gen():
        s = SessionFactory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _db_gen

    def attempt(hdrs):
        with TestClient(app) as c:
            return c.post(f"/api/events/{event_id}/book", headers=hdrs, json={"tickets": 1}).status_code

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(attempt, headers_list))

    assert results.count(201) == 5
    assert results.count(409) == 10
    engine.dispose()
