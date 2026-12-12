from datetime import datetime, timedelta, timezone
import os
import sys
import uuid
import httpx

BASE_URL = os.getenv("BASE_URL", "http://localhost:8000")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@eventhive.dev")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "Admin@12345")


def check(cond: bool, label: str) -> None:
    if not cond:
        print(f"❌ FAIL: {label}")
        sys.exit(1)
    print(f"✅ PASS: {label}")


def main() -> None:
    suffix = uuid.uuid4().hex[:6].upper()
    user_email = f"smoke_{suffix.lower()}@example.com"
    other_email = f"other_{suffix.lower()}@example.com"
    event_code = f"SMK-{suffix}"
    future_iso = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()

    with httpx.Client(base_url=BASE_URL, timeout=10.0) as c:
        check(c.get("/api/health").status_code == 200, "Health endpoint 200")
        r = c.post("/api/auth/register", json={"name": "Smoke User", "email": user_email, "password": "Password1"})
        check(r.status_code == 201, "Register user 201")
        user_h = {"Authorization": f"Bearer {r.json()['access_token']}"}

        r2 = c.post("/api/auth/register", json={"name": "Other User", "email": other_email, "password": "Password1"})
        other_h = {"Authorization": f"Bearer {r2.json()['access_token']}"}

        r = c.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        check(r.status_code == 200, "Admin login 200")
        admin_h = {"Authorization": f"Bearer {r.json()['access_token']}"}

        r = c.post("/api/events", headers=admin_h, json={"event_code": event_code, "name": f"Smoke Concert {suffix}", "venue": "Smoke Arena", "category": "concert", "start_time": future_iso, "ticket_price": 500.00, "total_seats": 5})
        check(r.status_code == 201, "Admin creates event 201")
        event_id = r.json()["id"]

        r = c.get("/api/events/search", headers=user_h, params={"name": suffix, "category": "concert"})
        check(r.status_code == 200 and r.json()["total"] == 1, "Search finds created event")

        r = c.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 2})
        check(r.status_code == 201 and r.json()["total_price"] == 1000.0, "User books 2 tickets")
        booking_id = r.json()["id"]

        check(c.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 4}).status_code == 409, "Over-booking rejected 409")
        check(c.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 2.5}).status_code == 422, "Float ticket count rejected 422")
        check(c.post(f"/api/bookings/{booking_id}/cancel", headers=other_h).status_code == 403, "Non-owner cancel rejected 403")
        check(c.post(f"/api/bookings/{booking_id}/cancel", headers=user_h).status_code == 200, "Owner cancels booking 200")
        check(c.post(f"/api/bookings/{booking_id}/cancel", headers=user_h).status_code == 409, "Double cancel rejected 409")
        check(c.post(f"/api/events/{event_id}/add-seats", headers=admin_h, json={"seats": 10}).status_code == 200, "Admin adds seats 200")
        check(c.delete(f"/api/events/{event_id}", headers=admin_h).status_code == 204, "Admin soft-deletes event 204")
        check(c.post(f"/api/events/{event_id}/book", headers=user_h, json={"tickets": 1}).status_code == 404, "Booking deleted event returns 404")

    print("All live smoke checks passed!")


if __name__ == "__main__":
    main()
