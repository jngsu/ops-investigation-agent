import subprocess
from enum import StrEnum

from .commands import CONNECT_TIMEOUT_SECONDS, check_command

MAX_DETAIL_LENGTH = 200
# ssh exits with 255 for its own failures. Any other code came from the remote side,
# which means the login itself worked.
SSH_FAILURE_CODE = 255


class HostState(StrEnum):
    CONNECTED = "connected"
    AUTH_REQUIRED = "auth_required"  # the host answered but refused our keys
    UNKNOWN_HOST = "unknown_host"  # its host key was never accepted on this machine
    HOST_KEY_CHANGED = "host_key_changed"  # its host key differs from the accepted one
    UNREACHABLE = "unreachable"


def check_host(target: str) -> tuple[HostState, str]:
    """Try to log in to one SSH target. Returns its state and ssh's own explanation."""
    try:
        result = subprocess.run(
            check_command(target),
            stdin=subprocess.DEVNULL,
            capture_output=True,
            text=True,
            timeout=CONNECT_TIMEOUT_SECONDS + 5,
        )
    except FileNotFoundError:
        return HostState.UNREACHABLE, "The ssh command is not installed on the server."
    except subprocess.TimeoutExpired:
        return HostState.UNREACHABLE, "Connection timed out."

    if result.returncode != SSH_FAILURE_CODE:
        return HostState.CONNECTED, ""

    lines = [line.strip() for line in result.stderr.splitlines() if line.strip()]
    detail = (lines[-1] if lines else "")[:MAX_DETAIL_LENGTH]
    stderr = result.stderr

    if "REMOTE HOST IDENTIFICATION HAS CHANGED" in stderr:
        return HostState.HOST_KEY_CHANGED, detail
    if "Host key verification failed" in stderr or "host key is known" in stderr:
        return HostState.UNKNOWN_HOST, detail
    if "Permission denied" in stderr or "Too many authentication failures" in stderr:
        return HostState.AUTH_REQUIRED, detail
    return HostState.UNREACHABLE, detail
