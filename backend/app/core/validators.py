"""Input rules shared by the API schemas and by command-line scripts."""

PASSWORD_MIN_LENGTH = 8
# Upper bound stops someone submitting a multi-megabyte "password" to burn CPU
# in the hashing function.
PASSWORD_MAX_LENGTH = 128

# A tiny deny-list of the most-guessed passwords that still satisfy the
# letter + digit rule. (A full breached-password check is a future upgrade.)
_COMMON_PASSWORDS = frozenset(
    {
        "password1",
        "password12",
        "password123",
        "password1234",
        "qwerty123",
        "qwerty1234",
        "qwertyuiop1",
        "abc12345",
        "abcd1234",
        "admin123",
        "admin1234",
        "welcome1",
        "welcome123",
        "letmein123",
        "iloveyou1",
        "iloveyou123",
        "sneakers1",
        "sneakers123",
        "afterhours1",
        "afterhours123",
    }
)


def normalize_email(email: str) -> str:
    """Canonical form used everywhere an email is stored or compared."""
    return email.strip().lower()


def validate_password_strength(password: str, email: str | None = None) -> str:
    """Return the password unchanged if acceptable, else raise ValueError.

    Rules follow current NIST guidance: favour length and block obvious
    choices rather than forcing symbols or periodic changes.
    """
    if len(password) < PASSWORD_MIN_LENGTH:
        raise ValueError(f"Password must be at least {PASSWORD_MIN_LENGTH} characters long.")
    if len(password) > PASSWORD_MAX_LENGTH:
        raise ValueError(f"Password must be at most {PASSWORD_MAX_LENGTH} characters long.")
    if not any(c.isalpha() for c in password):
        raise ValueError("Password must contain at least one letter.")
    if not any(c.isdigit() for c in password):
        raise ValueError("Password must contain at least one number.")
    lowered = password.lower()
    if lowered in _COMMON_PASSWORDS:
        raise ValueError("Password is too common. Choose something harder to guess.")
    if email:
        normalized = normalize_email(email)
        if lowered in {normalized, normalized.split("@")[0]}:
            raise ValueError("Password must not be the same as your email address.")
    return password
