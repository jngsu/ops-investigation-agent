import hashlib
import secrets


def new_session_token() -> str:
    """Random value handed to the browser as its login cookie."""
    return secrets.token_urlsafe(32)


def hash_session_token(token: str) -> str:
    """Only this hash is stored, so a copy of the database cannot be used to log in."""
    return hashlib.sha256(token.encode()).hexdigest()
