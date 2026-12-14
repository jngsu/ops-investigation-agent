import os
from fnmatch import fnmatchcase
from pathlib import Path

SERVER_DIR = Path(__file__).resolve().parents[1]


def get_db_path() -> Path:
    """SQLite file that holds projects, chat rooms and messages."""
    value = os.environ.get("OPS_DB_PATH")
    return Path(value).expanduser() if value else SERVER_DIR / "data" / "ops.sqlite3"


def get_images_dir() -> Path:
    """Folder that holds the images attached to chat messages, one subfolder per chat room."""
    return get_db_path().parent / "images"


def is_full_access_enabled() -> bool:
    """Whether chats may run the engine with every approval skipped. On unless the installer locks it."""
    return os.environ.get("OPS_ALLOW_FULL_ACCESS") != "0"


def get_browse_root() -> Path:
    """Top folder of the folder picker. Nothing above it is listed. Defaults to the home folder."""
    value = os.environ.get("OPS_BROWSE_ROOT")
    return (Path(value).expanduser() if value else Path.home()).resolve()


# Terminal apps that watch AI agents (Orca, for one) mark their terminals with variables
# like these. A CLI started with them reports back to that app as if a person had run it
# there, which shows up as stray "agent finished" notifications.
DEFAULT_ENGINE_ENV_REMOVE = "ORCA_*"


def get_engine_env() -> dict[str, str]:
    """Environment for the AI CLI: the server's own, minus variables matching OPS_ENGINE_ENV_REMOVE.

    The value is a comma-separated list of name patterns ("*" matches anything).
    """
    patterns = [
        pattern.strip()
        for pattern in os.environ.get("OPS_ENGINE_ENV_REMOVE", DEFAULT_ENGINE_ENV_REMOVE).split(",")
        if pattern.strip()
    ]
    return {
        name: value
        for name, value in os.environ.items()
        if not any(fnmatchcase(name, pattern) for pattern in patterns)
    }
