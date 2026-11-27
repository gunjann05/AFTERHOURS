"""Password hashing (Argon2id via pwdlib) and JWT access tokens (python-jose).

Design choices worth knowing:
- Tokens carry only the user id ("sub"). Role, email and active-status are read
  from the database on every request, so deactivating a user or changing their
  role takes effect immediately instead of when the token expires.
- Decoding always pins the accepted algorithm to the configured one, which
  blocks "alg: none" and algorithm-confusion attacks.
- Failed lookups still spend the time of a real password check, so response
  timing doesn't reveal which emails are registered.
"""

import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from jose.exceptions import ExpiredSignatureError
from pwdlib import PasswordHash

from app.core.config import settings
from app.core.exceptions import UnauthorizedError

TOKEN_TYPE_ACCESS = "access"
_ALLOWED_ALGORITHMS = {"HS256", "HS384", "HS512"}

# Sent with every 401 so clients (and Swagger UI) know the scheme to use.
BEARER_CHALLENGE = {"WWW-Authenticate": "Bearer"}

# pwdlib's recommended() = Argon2id with sane, current defaults.
_password_hash = PasswordHash.recommended()
# Hash of a throwaway string, used to equalise timing for unknown emails.
_DUMMY_HASH = _password_hash.hash("afterhours-timing-equaliser-not-a-real-password")


# ----------------------------- passwords -----------------------------

def hash_password(password: str) -> str:
    return _password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    try:
        return _password_hash.verify(password, hashed_password)
    except Exception:  # malformed / unknown hash format
        return False


def verify_and_update_password(
    password: str, hashed_password: str
) -> tuple[bool, str | None]:
    """Verify, and also return a fresh hash if the stored one uses outdated
    parameters (so hashes upgrade themselves as defaults get stronger)."""
    try:
        return _password_hash.verify_and_update(password, hashed_password)
    except Exception:
        return False, None


def spend_password_check_time(password: str) -> None:
    """Do a real hash verification whose result is thrown away."""
    verify_password(password, _DUMMY_HASH)


# ------------------------------- tokens -------------------------------

def _algorithm() -> str:
    if settings.algorithm not in _ALLOWED_ALGORITHMS:
        raise RuntimeError(
            f"ALGORITHM must be one of {sorted(_ALLOWED_ALGORITHMS)}, "
            f"got {settings.algorithm!r}."
        )
    return settings.algorithm


def create_access_token(subject: int | str, expires_delta: timedelta | None = None) -> str:
    now = datetime.now(timezone.utc)
    lifetime = (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=settings.access_token_expire_minutes)
    )
    claims: dict[str, Any] = {
        "sub": str(subject),
        "iat": now,
        "exp": now + lifetime,
        "type": TOKEN_TYPE_ACCESS,
        "jti": secrets.token_urlsafe(12),  # unique id; enables revocation later
    }
    return jwt.encode(claims, settings.secret_key, algorithm=_algorithm())


def decode_access_token(token: str) -> dict[str, Any]:
    """Return the verified claims or raise UnauthorizedError."""
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[_algorithm()],
            options={"require_exp": True, "require_sub": True, "require_iat": True},
        )
    except ExpiredSignatureError as exc:
        raise UnauthorizedError(
            "Token has expired. Please log in again.",
            code="token_expired",
            headers=BEARER_CHALLENGE,
        ) from exc
    except (JWTError, ValueError) as exc:
        raise _invalid_token() from exc

    subject = payload.get("sub")
    if (
        payload.get("type") != TOKEN_TYPE_ACCESS
        or not isinstance(subject, str)
        or not subject.isdigit()
        or len(subject) > 18
    ):
        raise _invalid_token()
    return payload


def _invalid_token() -> UnauthorizedError:
    return UnauthorizedError(
        "Could not validate credentials.",
        code="invalid_token",
        headers=BEARER_CHALLENGE,
    )
