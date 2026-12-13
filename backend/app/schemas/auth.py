import re
from pydantic import BaseModel, EmailStr, Field, field_validator
from app.models.enums import Role


def _clean_phone(raw: str) -> str:
    cleaned = (raw or "").strip()
    if "@" in cleaned:
        local, _, domain = cleaned.lower().partition("@")
        if not local or "." not in domain:
            raise ValueError("Enter a valid email address.")
        return f"{local}@{domain}"
    return _clean_phone_number(cleaned)


def _clean_phone_number(raw: str) -> str:
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) != 10 or digits[0] not in "6789":
        raise ValueError("Enter a valid 10-digit Indian mobile number.")
    return f"+91{digits}"


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str | None = None
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def _trim_name(cls, v: str) -> str:
        trimmed = v.strip()
        if len(trimmed) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return trimmed

    @field_validator("email")
    @classmethod
    def _normalise_email(cls, v: EmailStr) -> str:
        return str(v).strip().lower()

    @field_validator("phone")
    @classmethod
    def _normalise_phone(cls, v: str | None) -> str | None:
        if not v or not v.strip():
            return None
        return _clean_phone(v)

    @field_validator("password")
    @classmethod
    def _validate_password_strength(cls, v: str) -> str:
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Password must contain at least one letter and one digit.")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("email")
    @classmethod
    def _normalise_email(cls, v: EmailStr) -> str:
        return str(v).strip().lower()


class OtpSendRequest(BaseModel):
    phone: str

    @field_validator("phone")
    @classmethod
    def _valid_phone(cls, v: str) -> str:
        return _clean_phone(v)


class OtpVerifyRequest(BaseModel):
    phone: str
    otp: str = Field(min_length=6, max_length=6)
    name: str | None = Field(default=None, max_length=100)

    @field_validator("phone")
    @classmethod
    def _valid_phone(cls, v: str) -> str:
        return _clean_phone(v)


class OtpSendOut(BaseModel):
    phone: str
    expires_in: int
    delivery_mode: str
    dev_otp: str | None = None


class UserOut(BaseModel):
    model_config = {"from_attributes": True}
    id: int
    name: str
    email: str
    phone: str | None = None
    role: Role


class AuthOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut
