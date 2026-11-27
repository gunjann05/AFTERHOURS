import pytest

from app.core.security import verify_password
from app.models.user import UserRole
from app.services import user_service
from scripts.create_admin import create_or_promote_admin

from tests.conftest import DEFAULT_PASSWORD


def test_creates_new_admin(db_session):
    user, action = create_or_promote_admin(
        db_session, email=" Boss@Example.com ", password=DEFAULT_PASSWORD, full_name="The Boss"
    )
    assert action == "created"
    assert user.email == "boss@example.com"
    assert user.role == UserRole.ADMIN
    assert verify_password(DEFAULT_PASSWORD, user.hashed_password)


def test_promotes_existing_user_and_reactivates(db_session):
    existing = user_service.create_user(
        db_session, email="cust@example.com", password=DEFAULT_PASSWORD, full_name="Cust"
    )
    existing.is_active = False
    db_session.commit()

    user, action = create_or_promote_admin(
        db_session, email="CUST@example.com", password=None, full_name="ignored"
    )
    assert action == "promoted"
    assert user.id == existing.id
    assert user.role == UserRole.ADMIN
    assert user.is_active is True


def test_new_admin_requires_a_strong_password(db_session):
    with pytest.raises(ValueError):
        create_or_promote_admin(db_session, email="a@example.com", password="weak", full_name="A")
    with pytest.raises(ValueError, match="password is required"):
        create_or_promote_admin(db_session, email="a@example.com", password=None, full_name="A")
