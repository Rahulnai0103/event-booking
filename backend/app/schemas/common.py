from decimal import Decimal
from typing import Annotated, Generic, TypeVar
from pydantic import BaseModel, PlainSerializer

T = TypeVar("T")
Money = Annotated[Decimal, PlainSerializer(lambda v: float(v), return_type=float)]


class ErrorDetail(BaseModel):
    field: str
    message: str


class ErrorBody(BaseModel):
    code: str
    message: str
    details: list[ErrorDetail] | None = None


class ErrorResponse(BaseModel):
    error: ErrorBody


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int
