"""Admin-only user management."""

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from app.api.deps import AdminUser, DbSession
from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.user import User, UserRole
from app.schemas.user import AdminUserUpdate, UserPage, UserRead
from app.services import user_service

router = APIRouter(prefix="/admin/users", tags=["Admin"])


@router.get("", response_model=UserPage, summary="List users (admin)")
def list_users(
    db: DbSession,
    _admin: AdminUser,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
) -> UserPage:
    total = db.scalar(select(func.count()).select_from(User)) or 0
    users = db.scalars(select(User).order_by(User.id).limit(limit).offset(offset)).all()
    return UserPage(
        items=[UserRead.model_validate(u) for u in users],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.patch("/{user_id}", response_model=UserRead, summary="Change a user's role or status (admin)")
def update_user(
    user_id: int,
    payload: AdminUserUpdate,
    db: DbSession,
    admin: AdminUser,
) -> UserRead:
    user = user_service.get_user_by_id(db, user_id)
    if user is None:
        raise NotFoundError("User not found.")

    changes = payload.model_dump(exclude_none=True)

    # Stop an admin locking themselves (and possibly everyone) out.
    if user.id == admin.id and (
        changes.get("is_active") is False
        or ("role" in changes and changes["role"] != UserRole.ADMIN)
    ):
        raise ForbiddenError(
            "Admins cannot deactivate or demote their own account.",
            code="cannot_modify_self",
        )

    for field, value in changes.items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return UserRead.model_validate(user)
