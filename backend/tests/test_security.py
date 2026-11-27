"""Unit tests for hashing, JWT handling and password rules (no HTTP involved)."""

import base64
import json
from datetime import datetime, timedelta, timezone

import pytest
from jose import jwt

from app.core.config import settings
from app.core.exceptions import UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_and_update_password,
    verify_password,
)
from app.core.validators import normalize_email, validate_password_strength


# ---------- password hashing ----------

def test_hash_is_argon2_and_not_the_password():
    hashed = hash_password("Sneaker!2024x")
    assert hashed.startswith("$argon2")
    assert "Sneaker!2024x" not in hashed


def test_same_password_hashes_differently_each_time():
    assert hash_password("Sneaker!2024x") != hash_password("Sneaker!2024x")


def test_verify_password():
    hashed = hash_password("Sneaker!2024x")
    assert verify_password("Sneaker!2024x", hashed) is True
    assert verify_password("wrong-password1", hashed) is False


def test_verify_password_with_garbage_hash_is_false_not_an_error():
    assert verify_password("anything1", "not-a-real-hash") is False
    assert verify_and_update_password("anything1", "not-a-real-hash") == (False, None)


def test_verify_and_update_on_current_hash_needs_no_upgrade():
    hashed = hash_password("Sneaker!2024x")
    valid, new_hash = verify_and_update_password("Sneaker!2024x", hashed)
    assert valid is True
    assert new_hash is None


# ---------- JWT ----------

def test_token_round_trip():
    payload = decode_access_token(create_access_token(42))
    assert payload["sub"] == "42"
    assert payload["type"] == "access"
    assert payload["exp"] > payload["iat"]


def test_token_lifetime_matches_settings():
    payload = decode_access_token(create_access_token(1))
    assert payload["exp"] - payload["iat"] == settings.access_token_expire_minutes * 60


def test_token_contains_no_personal_data():
    payload = decode_access_token(create_access_token(7))
    assert set(payload) == {"sub", "iat", "exp", "type", "jti"}


def test_tokens_are_unique():
    assert create_access_token(1) != create_access_token(1)


def test_expired_token_is_rejected():
    token = create_access_token(1, expires_delta=timedelta(seconds=-5))
    with pytest.raises(UnauthorizedError) as exc:
        decode_access_token(token)
    assert exc.value.code == "token_expired"
    assert exc.value.status_code == 401


def test_tampered_token_is_rejected():
    header, body, signature = create_access_token(1).split(".")
    forged = ".".join([header, body, signature[:-2] + ("AA" if signature[-2:] != "AA" else "BB")])
    with pytest.raises(UnauthorizedError) as exc:
        decode_access_token(forged)
    assert exc.value.code == "invalid_token"


def test_token_signed_with_other_secret_is_rejected():
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {"sub": "1", "iat": now, "exp": now + timedelta(minutes=5), "type": "access"},
        "a-completely-different-secret-key-0123456789",
        algorithm="HS256",
    )
    with pytest.raises(UnauthorizedError) as exc:
        decode_access_token(token)
    assert exc.value.code == "invalid_token"


def test_unsigned_alg_none_token_is_rejected():
    def b64(data: dict) -> str:
        raw = json.dumps(data).encode()
        return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()

    exp = int((datetime.now(timezone.utc) + timedelta(minutes=5)).timestamp())
    forged = (
        f"{b64({'alg': 'none', 'typ': 'JWT'})}."
        f"{b64({'sub': '1', 'iat': exp - 60, 'exp': exp, 'type': 'access'})}."
    )
    with pytest.raises(UnauthorizedError) as exc:
        decode_access_token(forged)
    assert exc.value.code == "invalid_token"


@pytest.mark.parametrize("garbage", ["", "abc", "a.b.c", "....", "Bearer xyz"])
def test_garbage_tokens_are_rejected(garbage):
    with pytest.raises(UnauthorizedError) as exc:
        decode_access_token(garbage)
    assert exc.value.code == "invalid_token"


def _signed(**overrides):
    now = datetime.now(timezone.utc)
    claims = {"sub": "1", "iat": now, "exp": now + timedelta(minutes=5), "type": "access"}
    claims.update(overrides)
    claims = {k: v for k, v in claims.items() if v is not None}
    return jwt.encode(claims, settings.secret_key, algorithm=settings.algorithm)


@pytest.mark.parametrize(
    "overrides",
    [
        {"type": "refresh"},  # wrong token type
        {"type": None},  # missing type
        {"sub": "not-a-number"},
        {"sub": "-1"},
        {"sub": "9" * 40},
        {"sub": None},  # missing subject
        {"exp": None},  # never expires -> not allowed
        {"iat": None},
    ],
)
def test_validly_signed_but_malformed_tokens_are_rejected(overrides):
    with pytest.raises(UnauthorizedError) as exc:
        decode_access_token(_signed(**overrides))
    assert exc.value.code == "invalid_token"


# ---------- validators ----------

def test_normalize_email():
    assert normalize_email("  Sam.Test@Example.COM ") == "sam.test@example.com"


@pytest.mark.parametrize("password", ["Sneaker!2024x", "a1b2c3d4", "correct horse battery 9"])
def test_acceptable_passwords(password):
    assert validate_password_strength(password) == password


@pytest.mark.parametrize(
    "password, reason",
    [
        ("Ab1", "at least 8"),
        ("a1" * 70, "at most 128"),
        ("12345678", "at least one letter"),
        ("abcdefghij", "at least one number"),
        ("Password123", "too common"),
        ("sam1234x", "same as your email"),
    ],
)
def test_rejected_passwords(password, reason):
    with pytest.raises(ValueError, match=reason):
        validate_password_strength(password, email="sam1234x@example.com")
