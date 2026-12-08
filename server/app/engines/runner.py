import subprocess
from pathlib import Path

from ..exceptions.engine import EngineFailedError, EngineNotInstalledError, EngineTimeoutError
from .commands import Access, Engine, build_command
from .output import EngineReply, parse_output

TIMEOUT_SECONDS = 600
MAX_ERROR_LENGTH = 500


def run_engine(
    engine: Engine,
    message: str,
    project_dir: Path,
    session_id: str | None = None,
    access: Access = Access.READ_ONLY,
) -> EngineReply:
    command = build_command(engine, session_id, access)

    try:
        result = subprocess.run(
            command,
            input=message,
            cwd=project_dir,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
        )
    except FileNotFoundError as error:
        raise EngineNotInstalledError(engine) from error
    except subprocess.TimeoutExpired as error:
        raise EngineTimeoutError() from error

    if result.returncode != 0:
        raise EngineFailedError(result.stderr.strip()[-MAX_ERROR_LENGTH:] or None)

    return parse_output(engine, result.stdout)
