"""Shared test setup.

Environment variables are set BEFORE the app is imported, so tests never touch
your real .env or your real PostgreSQL database.
"""

import os
from dataclasses import dataclass

os.environ["ENVIRONMENT"] = "testing"
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-secret-key-that-is-at-least-32-characters-long"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import app.models  # noqa: E402,F401  (registers all tables on Base.metadata)
from app.db.base import Base  # noqa: E402
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import UserRole  # noqa: E402
from app.services import user_service  # noqa: E402

DEFAULT_PASSWORD = "Sneaker!2024x"


def make_test_engine():
    """Throwaway in-memory SQLite DB with the full schema created."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    # SQLite ignores foreign keys unless asked; PostgreSQL always enforces them.
    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _):
        dbapi_connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    return engine


@pytest.fixture
def session_factory():
    """Factory for sessions on one throwaway database.

    The `client` fixture uses the same database, so a test can create rows
    directly through this factory and then call the API about them.
    """
    engine = make_test_engine()
    yield sessionmaker(bind=engine, autoflush=False, autocommit=False)
    engine.dispose()


@pytest.fixture
def db_session(session_factory):
    """A database session with every table created, thrown away after the test."""
    session = session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(session_factory):
    """A test client whose database is a throwaway in-memory SQLite DB."""

    def override_get_db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@dataclass
class Account:
    """A user created for a test, with the plain password so tests can log in."""

    id: int
    email: str
    password: str
    role: UserRole


@pytest.fixture
def make_user(session_factory):
    """Create a user straight in the database (bypassing the public API)."""

    def _make(
        email: str = "user@example.com",
        password: str = DEFAULT_PASSWORD,
        role: UserRole = UserRole.CUSTOMER,
        full_name: str = "Test User",
        is_active: bool = True,
    ) -> Account:
        with session_factory() as db:
            user = user_service.create_user(
                db, email=email, password=password, full_name=full_name, role=role
            )
            if not is_active:
                user.is_active = False
                db.commit()
            return Account(id=user.id, email=user.email, password=password, role=role)

    return _make


@pytest.fixture
def auth_headers(client):
    """Log in through the real API and return {"Authorization": "Bearer ..."}."""

    def _login(account: Account) -> dict[str, str]:
        response = client.post(
            "/api/v1/auth/login",
            json={"email": account.email, "password": account.password},
        )
        assert response.status_code == 200, response.text
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    return _login
