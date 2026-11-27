"""User business logic: lookup, creation and authentication.

Routes stay thin and call these functions. Every email passes through
normalize_email, so lookups and inserts agree on one canonical form.
"""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import (
    BEARER_CHALLENGE,
    hash_password,
    spend_password_check_time,
    verify_and_update_password,
)
from app.core.validators import normalize_email
from app.models.user import User, UserRole


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == normalize_email(email)))


def get_user_by_id(db: Session, user_id: int) -> User | None:
    return db.get(User, user_id)


def _email_taken() -> ConflictError:
    return ConflictError(
        "An account with this email already exists.",
        code="email_already_registered",
    )


def create_user(
    db: Session,
    *,
    email: str,
    password: str,
    full_name: str,
    role: UserRole = UserRole.CUSTOMER,
) -> User:
    """Create a user. `role` defaults to CUSTOMER and is never taken from API
    input: only trusted code (e.g. scripts/create_admin.py) passes ADMIN."""
    email = normalize_email(email)
    if get_user_by_email(db, email) is not None:
        raise _email_taken()

    user = User(
        email=email,
        hashed_password=hash_password(password),
        full_name=full_name.strip(),
        role=role,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        # Two simultaneous signups can both pass the check above; the unique
        # index on users.email is the real guarantee.
        db.rollback()
        raise _email_taken() from exc
    db.refresh(user)
    return user


def authenticate(db: Session, *, email: str, password: str) -> User:
    """Return the user if the credentials are right, else raise.

    Unknown email and wrong password produce the identical error, and both
    spend the time of a real hash check, so callers can't probe which emails
    exist.
    """
    invalid = UnauthorizedError(
        "Incorrect email or password.",
        code="invalid_credentials",
        headers=BEARER_CHALLENGE,
    )

    user = get_user_by_email(db, email)
    if user is None:
        spend_password_check_time(password)
        raise invalid

    valid, upgraded_hash = verify_and_update_password(password, user.hashed_password)
    if not valid:
        raise invalid

    if upgraded_hash:  # stored hash used older parameters: upgrade it
        user.hashed_password = upgraded_hash
        db.commit()

    if not user.is_active:
        raise ForbiddenError(
            "This account has been disabled.", code="account_disabled"
        )
    return user
