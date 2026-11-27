"""Create an admin account, or promote an existing user to admin.

Public registration can only ever create customers, so this trusted
command-line script is the ONLY way to get an admin. Run from backend/:

    python -m scripts.create_admin --email you@example.com --full-name "Your Name"

The password is prompted for (hidden). For automation you may set the
ADMIN_PASSWORD environment variable instead. Never pass it as an argument:
command-line arguments end up in shell history and process lists.

If the email already belongs to a user, that user is promoted to admin and
re-activated; no password is needed.
"""

import argparse
import getpass
import os
import sys

from sqlalchemy.orm import Session

from app.core.validators import normalize_email, validate_password_strength
from app.models.user import User, UserRole
from app.services import user_service


def create_or_promote_admin(
    db: Session, *, email: str, password: str | None, full_name: str
) -> tuple[User, str]:
    """Returns (user, "created" | "promoted")."""
    email = normalize_email(email)
    existing = user_service.get_user_by_email(db, email)
    if existing is not None:
        existing.role = UserRole.ADMIN
        existing.is_active = True
        db.commit()
        db.refresh(existing)
        return existing, "promoted"

    if not password:
        raise ValueError("A password is required to create a new admin account.")
    validate_password_strength(password, email)
    user = user_service.create_user(
        db, email=email, password=password, full_name=full_name, role=UserRole.ADMIN
    )
    return user, "created"


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or promote an admin user.")
    parser.add_argument("--email", required=True)
    parser.add_argument("--full-name", default="Administrator")
    args = parser.parse_args()

    from app.db.session import SessionLocal

    with SessionLocal() as db:
        password = None
        if user_service.get_user_by_email(db, args.email) is None:
            password = os.environ.get("ADMIN_PASSWORD")
            if not password:
                password = getpass.getpass("Password for the new admin: ")
                if password != getpass.getpass("Repeat password: "):
                    sys.exit("Passwords do not match.")
        try:
            user, action = create_or_promote_admin(
                db, email=args.email, password=password, full_name=args.full_name
            )
        except ValueError as exc:
            sys.exit(f"Error: {exc}")
        print(f"Admin {action}: {user.email} (id={user.id})")


if __name__ == "__main__":
    main()
