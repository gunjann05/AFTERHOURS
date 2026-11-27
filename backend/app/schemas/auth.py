"""Request/response shapes for registration and login."""

from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    EmailStr,
    Field,
    StringConstraints,
    ValidationInfo,
    field_validator,
)

from app.core.validators import normalize_email, validate_password_strength


def _strip_if_str(value):
    return value.strip() if isinstance(value, str) else value


# Strip whitespace -> validate email syntax -> lowercase. Used for every email
# that enters the API so "  Sam@Example.COM " and "sam@example.com" are the
# same account.
NormalizedEmail = Annotated[
    EmailStr,
    BeforeValidator(_strip_if_str),
    AfterValidator(normalize_email),
]


class UserCreate(BaseModel):
    """Public registration. There is deliberately NO role field: accounts
    created here are always customers (see user_service.create_user)."""

    email: NormalizedEmail
    # Field order matters: email is validated first so the password check
    # below can compare against it.
    password: str
    full_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: str, info: ValidationInfo) -> str:
        return validate_password_strength(value, info.data.get("email"))


class LoginRequest(BaseModel):
    email: NormalizedEmail
    # No strength rules on login, only sanity bounds.
    password: str = Field(min_length=1, max_length=128)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = Field(description="Seconds until the token expires.")
