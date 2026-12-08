import os
from pathlib import Path

SERVER_DIR = Path(__file__).resolve().parents[1]


def get_db_path() -> Path:
    """SQLite file that holds projects, chat rooms and messages."""
    value = os.environ.get("OPS_DB_PATH")
    return Path(value).expanduser() if value else SERVER_DIR / "data" / "ops.sqlite3"


def is_full_access_enabled() -> bool:
    """Whether chats may run the engine with every approval skipped. Off unless the installer opts in."""
    return os.environ.get("OPS_ALLOW_FULL_ACCESS") == "1"


def get_browse_root() -> Path:
    """Top folder of the folder picker. Nothing above it is listed. Defaults to the home folder."""
    value = os.environ.get("OPS_BROWSE_ROOT")
    return (Path(value).expanduser() if value else Path.home()).resolve()
