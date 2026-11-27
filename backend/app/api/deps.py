"""Reusable FastAPI dependencies for authentication and authorization.

Usage in a route:

    def my_route(user: CurrentUser): ...           # any logged-in user
    def admin_route(admin: AdminUser): ...         # admins only
    def shop_route(c: Annotated[User, Depends(require_customer)]): ...
"""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import BEARER_CHALLENGE, decode_access_token
from app.db.session import get_db
from app.models.user import User, UserRole

# auto_error=False so a missing header goes through OUR error format
# instead of FastAPI's default {"detail": ...}.
bearer_scheme = HTTPBearer(
    auto_error=False,
    description="Paste the access_token from POST /api/v1/auth/login.",
)

DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> User:
    if credentials is None:
        raise UnauthorizedError(
            "Not authenticated.", code="not_authenticated", headers=BEARER_CHALLENGE
        )

    payload = decode_access_token(credentials.credentials)
    user = db.get(User, int(payload["sub"]))
    if user is None:
        raise UnauthorizedError(
            "Could not validate credentials.",
            code="invalid_token",
            headers=BEARER_CHALLENGE,
        )
    if not user.is_active:
        raise ForbiddenError("This account has been disabled.", code="account_disabled")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_roles(*roles: UserRole):
    """Build a dependency that only lets users with one of `roles` through."""
    allowed = frozenset(roles)

    def dependency(user: CurrentUser) -> User:
        if user.role not in allowed:
            raise ForbiddenError(
                "You do not have permission to perform this action.",
                code="insufficient_permissions",
            )
        return user

    return dependency


require_admin = require_roles(UserRole.ADMIN)
require_customer = require_roles(UserRole.CUSTOMER)

AdminUser = Annotated[User, Depends(require_admin)]
