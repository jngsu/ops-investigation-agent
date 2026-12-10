"""One-time code that proves the person setting the first password can see the server's terminal.

Without it, whoever opened the app first (from anywhere the app is reachable) could pick the
password. The code lives only in this process's memory and is written to the server log.
"""

import hmac
import logging
import secrets
import threading

logger = logging.getLogger("uvicorn.error")

BANNER_RULE = "=" * 56

_lock = threading.Lock()
_code: str | None = None


def announce_setup_code() -> None:
    """Create the code if there is none yet and write it to the server log."""
    global _code
    with _lock:
        if _code is not None:
            return
        _code = secrets.token_hex(4)
    # One line per call, framed, so the code stands out among the access log lines.
    for line in (
        BANNER_RULE,
        "  No password is set yet.",
        f"  Open the app and enter this setup code:  {_code}",
        BANNER_RULE,
    ):
        logger.warning(line)


def matches_setup_code(code: str) -> bool:
    with _lock:
        return _code is not None and hmac.compare_digest(code.strip().lower(), _code)


def clear_setup_code() -> None:
    global _code
    with _lock:
        _code = None
