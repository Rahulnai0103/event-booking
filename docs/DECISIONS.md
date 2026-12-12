# Architectural & Implementation Decisions (`docs/DECISIONS.md`)

This log records design and implementation choices made while executing `PROJECT_BLUEPRINT.md`.

## D-01: SQLite File Persistence + WAL Mode in Development & Tests
- **Context:** Rule R3 prohibits `:memory:` SQLite databases.
- **Decision:** Development uses `backend/eventhive.db` with `PRAGMA journal_mode=WAL`, `PRAGMA foreign_keys=ON`, and `PRAGMA busy_timeout=5000`. Automated tests create isolated file-backed SQLite databases in Pytest `tmp_path` fixtures so multi-threaded concurrency tests (`T-CC-01..07`) exercise real file-level locking and transactions.

## D-02: Atomic Conditional Seat Arithmetic
- **Context:** Rule R5 requires atomic SQL updates rather than Python read-modify-write.
- **Decision:** `EventRepository.decrement_seats_if_available` issues a single `UPDATE events SET seats_available = seats_available - :n WHERE id = :id AND deleted_at IS NULL AND start_time > :now AND seats_available >= :n`. If `rowcount == 0`, `BookingService` performs a fresh read to classify the exact 404/409 error (`EVENT_NOT_FOUND`, `EVENT_STARTED`, `SOLD_OUT`, or `INSUFFICIENT_SEATS`).

## D-03: Client Enhancements — Mobile OTP Auth, Razorpay UPI QR & Spatial Dark Theme
- **Context:** After completing the core 11 endpoints and light UI from `PROJECT_BLUEPRINT.md`, stakeholder review requested passwordless Indian mobile (`+91`) OTP login alongside email/password login, Razorpay UPI QR payment verification before seat allocation, scannable QR entry passes, and a high-contrast spatial dark-mode box-office theme.
- **Decision:**
  - Added `POST /api/auth/otp/send` and `POST /api/auth/otp/verify` backed by `OtpAuthService` (issuing the same HS256 JWT `AuthOut` payload as email login; uses Fast2SMS when `FAST2SMS_API_KEY` is configured and provides a staging SMS preview otherwise).
  - Added `POST /api/payments/razorpay/order` and `POST /api/payments/razorpay/verify`, which delegates final seat locking to `BookingService.book` after order/signature verification so atomic seat guarantees remain untouched.
  - Kept `POST /api/events/{id}/book` intact for direct API consumers and the blueprint smoke/integration suite.
