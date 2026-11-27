"""User shapes returned by the API. None of them contain a password or hash."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.user import UserRole


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime


class UserPage(BaseModel):
    items: list[UserRead]
    total: int
    limit: int
    offset: int


class AdminUserUpdate(BaseModel):
    """Fields an admin may change on another user. Omitted fields are untouched."""

    role: UserRole | None = None
    is_active: bool | None = None
