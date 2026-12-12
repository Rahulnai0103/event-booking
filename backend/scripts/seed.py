from datetime import datetime, timedelta, timezone
from decimal import Decimal
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select
from app.core.config import get_settings
from app.core.security import BcryptHasher
from app.db.base import Base
from app.db.session import SessionLocal, _default_engine
from app.models.enums import EventCategory, Role
from app.models.event import Event
from app.models.user import User


def seed() -> None:
    settings = get_settings()
    Base.metadata.create_all(bind=_default_engine)
    hasher = BcryptHasher(rounds=settings.bcrypt_rounds)
    now = datetime.now(timezone.utc)

    with SessionLocal() as db:
        for name, email, password, role in [
            ("EventHive Admin", settings.admin_email, settings.admin_password, Role.ADMIN),
            ("Rahul Sharma", "demo@eventhive.dev", "Demo@12345", Role.USER),
        ]:
            norm = email.strip().lower()
            if db.scalar(select(User).where(User.email == norm)) is None:
                db.add(User(name=name, email=norm, password_hash=hasher.hash(password), role=role, created_at=now))

        demo_events = [
            ("CONF-2026", "DevSummit India 2026", "Two-day engineering & AI summit.", "Pune Convention Centre", EventCategory.CONFERENCE, 5, Decimal("1499.00"), 200, 142),
            ("ROCK-NIGHT", "Electric Monsoon Live", "Indie rock & electronic festival.", "NSCI Dome, Mumbai", EventCategory.CONCERT, 2, Decimal("999.00"), 150, 4),
            ("CRIC-FINAL", "T20 Champions Clash", "Floodlit championship finale.", "Narendra Modi Stadium, Ahmedabad", EventCategory.SPORTS, 7, Decimal("2499.00"), 300, 0),
            ("HAMLET-26", "Hamlet: Modern Noir", "Acclaimed contemporary stage adaptation.", "Prithvi Theatre, Mumbai", EventCategory.THEATRE, 4, Decimal("650.00"), 80, 28),
            ("RUST-WKSP", "Systems Programming in Rust", "Hands-on zero-cost abstractions lab.", "Bengaluru Tech Hub", EventCategory.WORKSHOP, 3, Decimal("450.00"), 40, 3),
            ("COMM-OPEN", "Open Source Community Meetup", "Free lightning talks & networking.", "Hyderabad Innovation Campus", EventCategory.OTHER, 1, Decimal("0.00"), 100, 64),
            ("JAZZ-SUN", "Sunset Rooftop Jazz", "Acoustic quartet under the stars.", "SkyLounge, Bengaluru", EventCategory.CONCERT, 9, Decimal("1200.00"), 60, 45),
            ("CLOUD-CON", "Cloud Native Days", "Kubernetes, observability & platform ops.", "BIEC, Bengaluru", EventCategory.CONFERENCE, 14, Decimal("1999.00"), 250, 210),
            ("MARA-2026", "City Half Marathon", "21K timed morning road race.", "Sabarmati Riverfront, Ahmedabad", EventCategory.SPORTS, 12, Decimal("399.00"), 500, 380),
            ("IMPROV-NT", "Midnight Improv Comedy", "Unscripted comedy showcase.", "Canvas Laugh Club, Delhi", EventCategory.THEATRE, 6, Decimal("499.00"), 90, 52),
            ("UIUX-BOOT", "Design Systems Masterclass", "Token architecture & accessible UI.", "WeWork, Gurugram", EventCategory.WORKSHOP, 10, Decimal("799.00"), 35, 19),
            ("FOOD-FEST", "Artisan Street Food Carnival", "Live music, pop-ups & tastings.", "Jawaharlal Nehru Stadium, Delhi", EventCategory.OTHER, 8, Decimal("199.00"), 400, 310),
        ]
        for code, name, desc, venue, cat, days, price, total, avail in demo_events:
            if db.scalar(select(Event).where(Event.event_code == code)) is None:
                start = (now + timedelta(days=days)).replace(hour=13, minute=30, second=0, microsecond=0)
                db.add(Event(event_code=code, name=name, description=desc, venue=venue, category=cat, start_time=start, ticket_price=price, total_seats=total, seats_available=avail, image_url=f"https://picsum.photos/seed/{code}/800/500", created_at=now, updated_at=now))
        db.commit()
    print("Seed completed successfully.")


if __name__ == "__main__":
    seed()
