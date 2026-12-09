import threading
import time
from datetime import timedelta

from ..security.passwords import hash_password, verify_password
from ..security.setup_code import announce_setup_code, clear_setup_code, matches_setup_code
from ..security.tokens import hash_session_token, new_session_token
from ..db.types import utcnow
from ..exceptions.auth import (
    PasswordAlreadySetError,
    PasswordNotSetError,
    WrongPasswordError,
    WrongSetupCodeError,
)
from ..repositories import auth as auth_repository

# How long a login lasts. After this the password is asked again, on every device.
SESSION_LIFETIME = timedelta(hours=12)

# Password and setup-code checks run one at a time, and a wrong guess holds the line for a
# moment, so guessing is limited to about one try per second however many requests are sent.
FAILED_ATTEMPT_DELAY_SECONDS = 1.0
_attempt_lock = threading.Lock()


def is_set_up() -> bool:
    return auth_repository.get_password_hash() is not None


def get_status(token: str | None) -> tuple[bool, bool]:
    """(setup required, logged in) for the browser holding this token."""
    if not is_set_up():
        announce_setup_code()
        return True, False
    return False, is_logged_in(token)


def is_logged_in(token: str | None) -> bool:
    if not token:
        return False
    return auth_repository.has_valid_session(hash_session_token(token), utcnow())


def set_up(setup_code: str, password: str) -> str:
    """Set the first password and log this browser in. Returns the new session token."""
    with _attempt_lock:
        if is_set_up():
            raise PasswordAlreadySetError()
        if not matches_setup_code(setup_code):
            time.sleep(FAILED_ATTEMPT_DELAY_SECONDS)
            raise WrongSetupCodeError()
        auth_repository.set_password_hash(hash_password(password))
        clear_setup_code()
    return _start_session()


def log_in(password: str) -> str:
    """Check the password and return a new session token."""
    with _attempt_lock:
        stored = auth_repository.get_password_hash()
        if stored is None:
            raise PasswordNotSetError()
        if not verify_password(password, stored):
            time.sleep(FAILED_ATTEMPT_DELAY_SECONDS)
            raise WrongPasswordError()
    return _start_session()


def log_out(token: str | None) -> None:
    if token:
        auth_repository.delete_session(hash_session_token(token))


def reset_password() -> None:
    """Remove the password so the next visit asks for a new one. Every browser is logged out."""
    auth_repository.clear_password()


def _start_session() -> str:
    now = utcnow()
    auth_repository.delete_expired_sessions(now)
    token = new_session_token()
    auth_repository.create_session(hash_session_token(token), now + SESSION_LIFETIME)
    return token
