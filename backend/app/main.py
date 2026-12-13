from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routers import auth, bookings, events, health, payments, promo
from app.core.config import Settings, get_settings
from app.core.error_handlers import register_error_handlers


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()
    app = FastAPI(title="EventHive API", version="0.2.0")
    register_error_handlers(app)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health.router, prefix="/api")
    app.include_router(auth.router, prefix="/api")
    app.include_router(events.router, prefix="/api")
    app.include_router(bookings.router, prefix="/api")
    app.include_router(payments.router, prefix="/api")
    app.include_router(promo.router, prefix="/api")
    return app
