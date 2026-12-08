"""Read the host names the user already set up in their SSH config."""

import glob
import shlex
from pathlib import Path

from .commands import TARGET_PATTERN

SSH_DIR = Path.home() / ".ssh"
MAX_INCLUDE_DEPTH = 5
WILDCARDS = ("*", "?", "!")


def list_config_hosts() -> list[str]:
    """Host names from ~/.ssh/config and the files it includes, in the order they appear.

    Patterns such as "*" or "*.example.com" are settings for many hosts, not a host
    you can connect to, so they are left out.
    """
    hosts: list[str] = []
    read_config(SSH_DIR / "config", hosts, depth=0)
    # Names the app could not register anyway (spaces and so on) are dropped.
    return [name for name in dict.fromkeys(hosts) if TARGET_PATTERN.fullmatch(name)]


def read_config(path: Path, hosts: list[str], depth: int) -> None:
    if depth > MAX_INCLUDE_DEPTH:
        return
    try:
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return

    for line in lines:
        try:
            # "Host=a" is also valid, so treat "=" like a space.
            words = shlex.split(line.replace("=", " ", 1), comments=True)
        except ValueError:
            continue
        if len(words) < 2:
            continue

        keyword, values = words[0].lower(), words[1:]
        if keyword == "host":
            hosts.extend(name for name in values if not any(mark in name for mark in WILDCARDS))
        elif keyword == "include":
            for pattern in values:
                included = Path(pattern).expanduser()
                if not included.is_absolute():
                    included = SSH_DIR / included
                for match in sorted(glob.glob(str(included))):
                    read_config(Path(match), hosts, depth + 1)
