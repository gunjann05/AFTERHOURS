"""Registration, login and "who am I" endpoints."""

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.core.config import settings
from app.core.security import create_access_token
from app.schemas.auth import LoginRequest, Token, UserCreate
from app.schemas.user import UserRead
from app.services import user_service

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a customer account",
    responses={409: {"description": "Email already registered"}},
)
def register(payload: UserCreate, db: DbSession) -> UserRead:
    # No role is passed on purpose: public signups are always CUSTOMER.
    user = user_service.create_user(
        db,
        email=payload.email,
        password=payload.password,
        full_name=payload.full_name,
    )
    return UserRead.model_validate(user)


@router.post(
    "/login",
    response_model=Token,
    summary="Log in and receive a bearer token",
    responses={
        401: {"description": "Incorrect email or password"},
        403: {"description": "Account disabled"},
    },
)
def login(payload: LoginRequest, db: DbSession) -> Token:
    user = user_service.authenticate(db, email=payload.email, password=payload.password)
    return Token(
        access_token=create_access_token(user.id),
        expires_in=settings.access_token_expire_minutes * 60,
    )


@router.get(
    "/me",
    response_model=UserRead,
    summary="Get the logged-in user's profile",
    responses={401: {"description": "Missing, invalid or expired token"}},
)
def me(current_user: CurrentUser) -> UserRead:
    return UserRead.model_validate(current_user)
