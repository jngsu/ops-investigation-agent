"""SSH commands the server runs itself (not through an AI engine)."""

import re

CONNECT_TIMEOUT_SECONDS = 5

# [user@]host[:port]. Must not start with "-", so it can never be read as an ssh option.
TARGET_PATTERN = re.compile(
    r"^(?:(?P<user>[A-Za-z0-9_][A-Za-z0-9_.-]*)@)?"
    r"(?P<host>[A-Za-z0-9_][A-Za-z0-9_.-]*)"
    r"(?::(?P<port>\d{1,5}))?$"
)


def check_command(target: str) -> list[str]:
    """Log in, run nothing, and leave. Never asks for a password or accepts a new host key."""
    match = TARGET_PATTERN.fullmatch(target)
    if match is None:
        raise ValueError(f"Invalid SSH target: {target}")

    user, host, port = match["user"], match["host"], match["port"]
    command = [
        "ssh",
        "-o",
        "BatchMode=yes",  # fail instead of prompting
        "-o",
        "NumberOfPasswordPrompts=0",
        "-o",
        "StrictHostKeyChecking=yes",  # an unknown host is reported, not trusted
        "-o",
        f"ConnectTimeout={CONNECT_TIMEOUT_SECONDS}",
    ]
    if port:
        command += ["-p", port]
    command += ["--", f"{user}@{host}" if user else host, "true"]
    return command
