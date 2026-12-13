# EventHive — Atomic Event Ticket Booking Platform

EventHive is a full-stack event discovery and ticket reservation platform built with **FastAPI**, **SQLAlchemy 2.0**, **Pydantic v2**, **Pytest**, **React 18**, **Vite**, **Tailwind CSS**, and **TanStack Query**. It prevents overselling under high concurrency via atomic conditional SQL updates, issues signed HS256 JWT tokens (via both Email/Password and Mobile OTP), supports Razorpay UPI QR checkout, and generates scannable QR digital passes.

---

## Key Features
- **Dual Authentication (Mobile OTP + Email/Password):** 10-digit mobile OTP verification (`+91`) and standard email/password authentication issuing HS256 JWTs with role-based access (`user` vs `admin`).
- **Concurrency-Safe Atomic Seat Locking:** Conditional `UPDATE events SET seats_available = seats_available - :n WHERE ... AND seats_available >= :n` guarantees zero overselling under parallel load.
- **Razorpay Order & UPI QR Checkout:** Creates Razorpay orders with scannable NPCI UPI QR codes and verifies signatures before issuing passes.
- **Digital Pass Wallet:** Perforated pass stubs with scannable entry QR codes, live countdowns, and instant self-service cancellation (returning seats atomically).
- **Admin Command Center:** Launch events, edit details, expand seat capacity (`+Seats`), and soft-delete events (auto-cancelling active bookings).

---

## Architecture

```
+----------------------+   /api/* (JSON + Bearer JWT)   +----------------------------------------+   SQL   +------------------+
|  React 18 SPA        | <----------------------------> |  FastAPI                               | <-----> | SQLite (WAL) /   |
|  Vite · Tailwind     |                                |  Routers -> Services -> Repositories   |  (ORM)  | PostgreSQL       |
+----------------------+                                +----------------------------------------+         +------------------+
```

---

## Setup & Running Locally

### 1. Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows CMD:
.venv\Scripts\activate.bat
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
python scripts/seed.py
python -m uvicorn app.main:create_app --factory --reload --port 8000
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### Seeded Demo Credentials
- **Admin:** `admin@eventhive.dev` / `Admin@12345`
- **Regular User:** `demo@eventhive.dev` / `Demo@12345`
- **Mobile OTP:** Any valid 10-digit Indian mobile number (e.g., `9876543210`) — staging displays the dispatched 6-digit OTP in the UI toast/banner.

---

## Running Tests & Coverage Report

```bash
# Backend Pytest + HTML Coverage Report (>= 90% gate)
cd backend
.venv\Scripts\pytest --cov=app --cov-report=term-missing --cov-report=html --cov-fail-under=90 --html=report.html --self-contained-html

# Live End-to-End Smoke Test (with backend running on :8000)
.venv\Scripts\python scripts/smoke_test.py

# Frontend Vitest Suite
cd frontend
npm run test -- --run
```
Committed HTML test and coverage reports are located in `docs/test-report/report.html` and `docs/test-report/htmlcov/index.html`.

---

## API Endpoints Summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Database connectivity health check |
| `POST` | `/api/auth/register` | Public | Register a new `user` account |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password -> JWT |
| `POST` | `/api/auth/otp/send` | Public | Dispatch 6-digit SMS OTP to `+91` mobile |
| `POST` | `/api/auth/otp/verify` | Public | Verify OTP and issue JWT |
| `GET` | `/api/events` | User | List paginated upcoming events |
| `GET` | `/api/events/search` | User | Filter events by name, venue, category, date, price |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/{id}` | Admin | Partially update event metadata |
| `DELETE` | `/api/events/{id}` | Admin | Soft-delete event & auto-cancel bookings |
| `POST` | `/api/events/{id}/add-seats` | Admin | Atomically expand total & available seats |
| `POST` | `/api/events/{id}/book` | User | Atomically reserve tickets |
| `GET` | `/api/bookings/me` | User | List caller's bookings (`confirmed` / `cancelled`) |
| `POST` | `/api/bookings/{id}/cancel` | User | Cancel own booking & return seats |
| `POST` | `/api/payments/razorpay/order` | User | Create Razorpay order & UPI QR URI |
| `POST` | `/api/payments/razorpay/verify` | User | Verify payment & lock seats atomically |

---

## My AI Usage

- **AI Tools Used:** Gemini (architecture refinement, TDD test generation, FastAPI/SQLAlchemy boilerplate, React + Tailwind spatial dark-mode UI, Razorpay/OTP integration, and debugging).
- **How Each Tool Was Used:**
  - *Architecture & Backend:* Generated the layered `Routers -> Services -> Repositories -> Models` structure, `UTCDateTime` SQLite timezone decorator, atomic conditional `UPDATE` queries, and Pytest fixtures using file-backed SQLite (`tmp_path`).
  - *Frontend & UX:* Iteratively upgraded the React SPA from wireframe primitives to a spatial dark-mode interface with cursor-tracking spotlight cards, Mobile OTP tabs, Razorpay UPI QR checkout modals, and QR-encoded digital passes.
  - *Verification:* Authored integration tests, multi-threaded concurrency tests (`ThreadPoolExecutor`), and the live `smoke_test.py` script.
- **Manual Review & Changes:**
  - Verified database schema migrations when adding `users.phone` for Mobile OTP, resolved SQLite file locking during local restarts, reviewed every business rule (`BR-01` through `BR-18`) against test assertions, and validated responsive layouts and live API flows in Chrome/Edge.
- **Reflection on Impact:**
  - AI acceleration compressed scaffolding, test boilerplate, and UI iteration significantly while maintaining strict layering and >= 90% test coverage. Where schema changes (`users.phone`) required resetting local SQLite files or tightening test coverage on newly added payment/OTP routes, running automated test suites and live smoke checks caught discrepancies immediately.
