from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient


def test_mobile_otp_send_verify_and_errors(client: TestClient) -> None:
    # Invalid mobile rejected with 422
    bad = client.post("/api/auth/otp/send", json={"phone": "12345"})
    assert bad.status_code == 422

    # Verify before sending OTP -> 401
    no_otp = client.post("/api/auth/otp/verify", json={"phone": "9876543210", "otp": "123456"})
    assert no_otp.status_code == 401

    # Send valid OTP
    sent = client.post("/api/auth/otp/send", json={"phone": "+91 9876543210"})
    assert sent.status_code == 200
    body = sent.json()
    assert body["phone"] == "+919876543210"
    code = body["dev_otp"]
    assert len(code) == 6

    # Wrong OTP -> 401
    wrong = client.post("/api/auth/otp/verify", json={"phone": "9876543210", "otp": "000000"})
    assert wrong.status_code == 401

    # Correct OTP -> 200 with JWT token and provisioned user
    verified = client.post(
        "/api/auth/otp/verify",
        json={"phone": "9876543210", "otp": code, "name": "Vikram Rao"},
    )
    assert verified.status_code == 200
    auth_data = verified.json()
    assert auth_data["user"]["phone"] == "+919876543210"
    assert auth_data["user"]["name"] == "Vikram Rao"

    # Subsequent login with same mobile reuses existing user
    sent2 = client.post("/api/auth/otp/send", json={"phone": "9876543210"})
    verified2 = client.post(
        "/api/auth/otp/verify",
        json={"phone": "9876543210", "otp": sent2.json()["dev_otp"]},
    )
    assert verified2.status_code == 200
    assert verified2.json()["user"]["id"] == auth_data["user"]["id"]


def test_razorpay_order_and_verify_flow(client: TestClient, admin_token: str, user_token: str) -> None:
    start = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()
    ev_res = client.post(
        "/api/events",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "event_code": "RZP-2026",
            "name": "Razorpay Live Gala",
            "venue": "Mumbai",
            "category": "concert",
            "start_time": start,
            "ticket_price": 500.0,
            "total_seats": 3,
        },
    )
    assert ev_res.status_code == 201
    event_id = ev_res.json()["id"]

    # Create Razorpay order for 2 tickets
    order_res = client.post(
        "/api/payments/razorpay/order",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"event_id": event_id, "tickets": 2},
    )
    assert order_res.status_code == 201
    order = order_res.json()
    assert order["amount_paise"] == 100000
    assert order["order_id"].startswith("order_EH")

    # Over-capacity order rejected with 409
    over_res = client.post(
        "/api/payments/razorpay/order",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"event_id": event_id, "tickets": 5},
    )
    assert over_res.status_code == 409

    # Verify payment -> books 2 tickets atomically
    verify_res = client.post(
        "/api/payments/razorpay/verify",
        headers={"Authorization": f"Bearer {user_token}"},
        json={
            "event_id": event_id,
            "tickets": 2,
            "razorpay_order_id": order["order_id"],
            "razorpay_payment_id": "pay_test_123",
            "razorpay_signature": "sig_test_123",
        },
    )
    assert verify_res.status_code == 201
    assert verify_res.json()["tickets"] == 2
    assert verify_res.json()["total_price"] == 1000.0

    # Book remaining 1 seat via standard endpoint so event becomes sold out
    last_seat = client.post(
        f"/api/events/{event_id}/book",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"tickets": 1},
    )
    assert last_seat.status_code == 201

    # Sold-out Razorpay order -> 409
    sold_out_order = client.post(
        "/api/payments/razorpay/order",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"event_id": event_id, "tickets": 1},
    )
    assert sold_out_order.status_code == 409

    # Missing event Razorpay order -> 404
    missing_order = client.post(
        "/api/payments/razorpay/order",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"event_id": 999999, "tickets": 1},
    )
    assert missing_order.status_code == 404
