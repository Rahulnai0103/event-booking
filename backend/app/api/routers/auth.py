from fastapi import APIRouter, Depends, status
from app.api.deps import get_auth_service, get_clock, get_db, get_settings_dep, get_token_service
from app.core.clock import Clock
from app.core.config import Settings
from app.core.security import JwtTokenService
from app.schemas.auth import (
    AuthOut,
    LoginRequest,
    OtpSendOut,
    OtpSendRequest,
    OtpVerifyRequest,
    RegisterRequest,
    UserOut,
)
from app.services.auth_service import AuthService
from app.services.otp_service import OtpAuthService
from sqlalchemy.orm import Session

router = APIRouter(prefix="/auth", tags=["auth"])


def _get_otp_service(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    tokens: JwtTokenService = Depends(get_token_service),
    clock: Clock = Depends(get_clock),
) -> OtpAuthService:
    return OtpAuthService(db, settings, tokens, clock)


@router.post("/register", response_model=AuthOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, auth: AuthService = Depends(get_auth_service)) -> AuthOut:
    user, token, expires_in = auth.register(payload.name, payload.email, payload.password)
    return AuthOut(access_token=token, expires_in=expires_in, user=UserOut.model_validate(user))


@router.post("/login", response_model=AuthOut, status_code=status.HTTP_200_OK)
def login(payload: LoginRequest, auth: AuthService = Depends(get_auth_service)) -> AuthOut:
    user, token, expires_in = auth.login(payload.email, payload.password)
    return AuthOut(access_token=token, expires_in=expires_in, user=UserOut.model_validate(user))


@router.post("/otp/send", response_model=OtpSendOut, status_code=status.HTTP_200_OK)
def send_mobile_otp(payload: OtpSendRequest, otp_svc: OtpAuthService = Depends(_get_otp_service)) -> OtpSendOut:
    phone, expires_in, mode, dev_otp = otp_svc.send_otp(payload.phone)
    return OtpSendOut(phone=phone, expires_in=expires_in, delivery_mode=mode, dev_otp=dev_otp)


@router.post("/otp/verify", response_model=AuthOut, status_code=status.HTTP_200_OK)
def verify_mobile_otp(payload: OtpVerifyRequest, otp_svc: OtpAuthService = Depends(_get_otp_service)) -> AuthOut:
    user, token, expires_in = otp_svc.verify_otp(payload.phone, payload.otp, payload.name)
    return AuthOut(access_token=token, expires_in=expires_in, user=UserOut.model_validate(user))
