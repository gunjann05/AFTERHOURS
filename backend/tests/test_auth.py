"""API tests: register, login, /me, and token handling."""

from datetime import timedelta

import pytest
from sqlalchemy import select

from app.core.config import settings
from app.core.security import create_access_token
from app.models.user import User, UserRole

from tests.conftest import DEFAULT_PASSWORD

REGISTER = "/api/v1/auth/register"
LOGIN = "/api/v1/auth/login"
ME = "/api/v1/auth/me"


def signup(client, **overrides):
    body = {
        "email": "sam@example.com",
        "password": DEFAULT_PASSWORD,
        "full_name": "Sam Test",
    }
    body.update(overrides)
    return client.post(REGISTER, json=body)


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# ---------- registration ----------

def test_register_creates_customer(client):
    response = signup(client)
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "sam@example.com"
    assert body["full_name"] == "Sam Test"
    assert body["role"] == "customer"
    assert body["is_active"] is True
    assert isinstance(body["id"], int)
    assert "created_at" in body


def test_register_response_never_exposes_password_or_hash(client):
    response = signup(client)
    assert set(response.json()) == {"id", "email", "full_name", "role", "is_active", "created_at"}
    text = response.text.lower()
    assert "password" not in text
    assert "argon2" not in text
    assert DEFAULT_PASSWORD.lower() not in text


def test_register_stores_argon2_hash_not_plaintext(client, session_factory):
    signup(client)
    with session_factory() as db:
        user = db.scalar(select(User).where(User.email == "sam@example.com"))
        assert user.hashed_password != DEFAULT_PASSWORD
        assert user.hashed_password.startswith("$argon2")


def test_register_normalizes_email(client, session_factory):
    response = signup(client, email="  Sam.TEST@Example.COM ")
    assert response.status_code == 201
    assert response.json()["email"] == "sam.test@example.com"


def test_register_trims_full_name(client):
    assert signup(client, full_name="  Sam Test  ").json()["full_name"] == "Sam Test"


def test_register_duplicate_email_returns_409(client):
    assert signup(client).status_code == 201
    response = signup(client)
    assert response.status_code == 409
    error = response.json()["error"]
    assert error["code"] == "email_already_registered"
    assert set(error) == {"code", "message", "details"}


def test_register_duplicate_email_is_case_insensitive(client):
    assert signup(client, email="sam@example.com").status_code == 201
    assert signup(client, email="SAM@EXAMPLE.COM").status_code == 409
    assert signup(client, email=" Sam@Example.com ").status_code == 409


def test_register_cannot_create_admin(client, session_factory):
    response = signup(client, role="admin", is_active=False, id=999)
    assert response.status_code == 201
    body = response.json()
    assert body["role"] == "customer"
    assert body["is_active"] is True
    assert body["id"] != 999
    with session_factory() as db:
        assert db.scalar(select(User).where(User.role == UserRole.ADMIN)) is None


@pytest.mark.parametrize(
    "password",
    [
        "short1",  # too short
        "alllettersnonumbers",
        "1234567890",  # no letter
        "Password123",  # common
        "a1" * 70,  # too long (140 chars)
        "",
    ],
)
def test_register_rejects_weak_passwords(client, password):
    response = signup(client, password=password)
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert any(d["field"] == "password" for d in error["details"])


def test_register_rejects_password_equal_to_email(client):
    response = signup(client, email="sneakerhead99@example.com", password="sneakerhead99")
    assert response.status_code == 422


@pytest.mark.parametrize("email", ["not-an-email", "a@", "@example.com", "", "a b@example.com"])
def test_register_rejects_invalid_email(client, email):
    response = signup(client, email=email)
    assert response.status_code == 422
    assert any(d["field"] == "email" for d in response.json()["error"]["details"])


@pytest.mark.parametrize("name", ["", "   ", "x" * 121])
def test_register_rejects_bad_full_name(client, name):
    response = signup(client, full_name=name)
    assert response.status_code == 422
    assert any(d["field"] == "full_name" for d in response.json()["error"]["details"])


@pytest.mark.parametrize("missing", ["email", "password", "full_name"])
def test_register_requires_all_fields(client, missing):
    body = {"email": "sam@example.com", "password": DEFAULT_PASSWORD, "full_name": "Sam"}
    del body[missing]
    response = client.post(REGISTER, json=body)
    assert response.status_code == 422
    assert any(d["field"] == missing for d in response.json()["error"]["details"])


# ---------- login ----------

def test_login_returns_bearer_token(client, make_user):
    account = make_user()
    response = client.post(LOGIN, json={"email": account.email, "password": account.password})
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == settings.access_token_expire_minutes * 60
    assert body["access_token"].count(".") == 2  # header.payload.signature
    assert set(body) == {"access_token", "token_type", "expires_in"}


def test_login_email_is_case_and_whitespace_insensitive(client, make_user):
    account = make_user(email="sam@example.com")
    response = client.post(
        LOGIN, json={"email": "  SAM@Example.com ", "password": account.password}
    )
    assert response.status_code == 200


def test_login_wrong_password_returns_401(client, make_user):
    account = make_user()
    response = client.post(LOGIN, json={"email": account.email, "password": "Wrong-password9"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"
    assert response.headers["www-authenticate"] == "Bearer"


def test_login_unknown_email_looks_identical_to_wrong_password(client, make_user):
    account = make_user()
    wrong_password = client.post(LOGIN, json={"email": account.email, "password": "Wrong-password9"})
    unknown_email = client.post(LOGIN, json={"email": "nobody@example.com", "password": "Wrong-password9"})
    assert unknown_email.status_code == wrong_password.status_code == 401
    assert unknown_email.json() == wrong_password.json()


def test_login_disabled_account_returns_403(client, make_user):
    account = make_user(is_active=False)
    response = client.post(LOGIN, json={"email": account.email, "password": account.password})
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "account_disabled"


def test_login_disabled_account_with_wrong_password_does_not_reveal_status(client, make_user):
    account = make_user(is_active=False)
    response = client.post(LOGIN, json={"email": account.email, "password": "Wrong-password9"})
    assert response.status_code == 401


@pytest.mark.parametrize(
    "body",
    [{}, {"email": "sam@example.com"}, {"password": "x"}, {"email": "bad", "password": "x"}, {"email": "sam@example.com", "password": ""}],
)
def test_login_validates_input(client, body):
    assert client.post(LOGIN, json=body).status_code == 422


def test_login_rejects_form_encoded_body(client, make_user):
    account = make_user()
    response = client.post(LOGIN, data={"email": account.email, "password": account.password})
    assert response.status_code == 422


def test_register_then_login_end_to_end(client):
    assert signup(client).status_code == 201
    token = client.post(LOGIN, json={"email": "sam@example.com", "password": DEFAULT_PASSWORD}).json()["access_token"]
    me = client.get(ME, headers=bearer(token))
    assert me.status_code == 200
    assert me.json()["email"] == "sam@example.com"


# ---------- /me and token validation ----------

def test_me_returns_current_user(client, make_user, auth_headers):
    account = make_user(email="sam@example.com", full_name="Sam Test")
    response = client.get(ME, headers=auth_headers(account))
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == account.id
    assert body["email"] == "sam@example.com"
    assert body["role"] == "customer"
    assert "password" not in response.text.lower()
    assert "argon2" not in response.text.lower()


def test_me_without_token_returns_401(client):
    response = client.get(ME)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"
    assert response.headers["www-authenticate"] == "Bearer"


@pytest.mark.parametrize("header", ["Basic abc123", "Bearer", "token abc", "abc"])
def test_me_with_wrong_authorization_scheme_returns_401(client, header):
    assert client.get(ME, headers={"Authorization": header}).status_code == 401


def test_me_with_garbage_token_returns_401(client):
    response = client.get(ME, headers=bearer("not.a.token"))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


def test_me_with_expired_token_returns_401(client, make_user):
    account = make_user()
    token = create_access_token(account.id, expires_delta=timedelta(seconds=-1))
    response = client.get(ME, headers=bearer(token))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "token_expired"


def test_me_with_tampered_token_returns_401(client, make_user, auth_headers):
    token = auth_headers(make_user())["Authorization"].split(" ")[1]
    head, body, sig = token.split(".")
    tampered = f"{head}.{body}.{'A' * len(sig) if sig[0] != 'A' else 'B' * len(sig)}"
    assert client.get(ME, headers=bearer(tampered)).status_code == 401


def test_token_for_deleted_user_returns_401(client, make_user, session_factory):
    account = make_user()
    token = create_access_token(account.id)
    with session_factory() as db:
        db.delete(db.get(User, account.id))
        db.commit()
    response = client.get(ME, headers=bearer(token))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


def test_token_stops_working_when_account_is_disabled(client, make_user, auth_headers, session_factory):
    account = make_user()
    headers = auth_headers(account)
    assert client.get(ME, headers=headers).status_code == 200

    with session_factory() as db:
        db.get(User, account.id).is_active = False
        db.commit()

    response = client.get(ME, headers=headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "account_disabled"


def test_token_for_nonexistent_user_id_returns_401(client):
    response = client.get(ME, headers=bearer(create_access_token(123456)))
    assert response.status_code == 401


def test_each_user_only_sees_their_own_profile(client, make_user, auth_headers):
    alice = make_user(email="alice@example.com", full_name="Alice")
    bob = make_user(email="bob@example.com", full_name="Bob")
    assert client.get(ME, headers=auth_headers(alice)).json()["email"] == "alice@example.com"
    assert client.get(ME, headers=auth_headers(bob)).json()["email"] == "bob@example.com"


def test_health_endpoints_remain_public(client):
    assert client.get("/api/v1/health").status_code == 200
    assert client.get("/api/v1/health/db").status_code == 200


def test_openapi_documents_auth_routes_and_bearer_scheme(client):
    spec = client.get("/openapi.json").json()
    assert "/api/v1/auth/register" in spec["paths"]
    assert "/api/v1/auth/login" in spec["paths"]
    assert "/api/v1/auth/me" in spec["paths"]
    assert "HTTPBearer" in spec["components"]["securitySchemes"]
