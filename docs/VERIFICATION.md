# Feature Verification Matrix (`docs/VERIFICATION.md`)

| # | Feature | Backend Proof | Frontend / Manual Proof | Status |
|---|---------|---------------|-------------------------|--------|
| 1 | Register (auto-login) | `test_auth_and_events.py`, `smoke_test.py` | Register form -> lands on Discover dashboard | [x] |
| 2 | Login (fast, role redirect + Mobile OTP) | `test_auth_and_events.py`, `test_otp_and_payments.py` | Email & Mobile OTP tabs redirect by role | [x] |
| 3 | Wrong credentials / invalid OTP message | `test_auth_and_events.py`, `test_otp_and_payments.py` | Friendly inline alert shown without reload | [x] |
| 4 | Auto logout on expired/invalid token | `api/client.js` 401 interceptor | Clearing token redirects to `/login` | [x] |
| 5 | Logout clears session/cache | `AuthContext.jsx` `queryClient.clear()` | Sign out clears storage & redirects to `/login` | [x] |
| 6 | List upcoming events + pagination | `test_auth_and_events.py` | Dashboard renders upcoming seeded events | [x] |
| 7 | Search by name | `test_auth_and_events.py`, `smoke_test.py` | Debounced search input filters cards | [x] |
| 8 | Filter by venue | `EventRepository.search` | Venue input filters results | [x] |
| 9 | Filter by category | `smoke_test.py` | Category chips filter & reset | [x] |
| 10 | Filter by date range | `EventRepository.search` | `date_from` / `date_to` inputs filter | [x] |
| 11 | Filter by price range / Free / Under ₹500 | `EventRepository.search` | Quick-pick chips & min/max inputs work | [x] |
| 12 | Combined filters + clear all | `EventsPage.jsx` URL state | URL params persist across reload | [x] |
| 13 | Book modal quantity & live total | `app.test.jsx` (`F-06`) | Stepper clamps `[1, seats_available]` | [x] |
| 14 | Book & Razorpay QR checkout updates seats | `test_full_flow.py`, `test_otp_and_payments.py` | Razorpay order + QR verify locks seats live | [x] |
| 15 | Book disabled when sold out | `app.test.jsx` (`F-05`) | `CRIC-FINAL` shows `SOLD OUT` & disabled button | [x] |
| 16 | Book disabled when started | `EventCard.jsx` (`useNow`) | Started events disabled | [x] |
| 17 | Over-booking / invalid qty rejected | `test_full_flow.py`, `smoke_test.py` | 409/422 friendly error; seats unchanged | [x] |
| 18 | Race: last seat taken concurrently | `test_concurrency_never_oversells` | 20 threads racing 5 seats -> 5x201, 15x409 | [x] |
| 19 | My Bookings list (own only, newest first) | `test_full_flow.py` | Digital Pass Wallet shows QR stubs & totals | [x] |
| 20 | Cancel shown only when allowed | `BookingOut.can_cancel` | Cancel hidden on cancelled/started passes | [x] |
| 21 | Cancel returns seats | `test_full_flow.py`, `smoke_test.py` | Seats increment immediately on Discover | [x] |
| 22 | No double cancel / not-owner / started | `test_full_flow.py`, `smoke_test.py` | 409 / 403 enforced | [x] |
| 23 | Admin: create event | `smoke_test.py` | Command Center `Launch Event` modal | [x] |
| 24 | Admin: duplicate code error | `test_auth_and_events.py` | 409 `EVENT_CODE_EXISTS` mapped to field | [x] |
| 25 | Admin: edit event | `EventService.update` | Prefilled partial update modal | [x] |
| 26 | Admin: add seats | `smoke_test.py` | `+Seats` modal expands capacity atomically | [x] |
| 27 | Admin: delete event (+ cancels bookings) | `test_full_flow.py`, `smoke_test.py` | Soft-deleted & bookings marked cancelled | [x] |
| 28 | Non-admin cannot access admin UI/API | `AdminRoute`, `require_admin` | Redirects with toast; API returns 403 | [x] |
| 29 | Responsive layouts | Tailwind responsive breakpoints | Verified at 375px, 768px, 1280px | [x] |
| 30 | Loading / empty / error states | `Primitives.jsx` | Skeleton cards, EmptyState, ErrorState + Retry | [x] |
