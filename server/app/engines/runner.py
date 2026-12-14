import subprocess
import tempfile
import threading
from collections.abc import Iterator, Sequence
from pathlib import Path

from ..config import get_engine_env
from ..exceptions.engine import (
    EngineFailedError,
    EngineNotInstalledError,
    EngineOutputError,
    EngineStoppedError,
    EngineTimeoutError,
)
from .commands import Access, Engine, build_command, build_prompt
from .events import EngineEvent, Final
from .output import create_parser
from .runs import Run, kill_process_group

# An engine still running after this long is killed.
TIMEOUT_SECONDS = 30 * 60
MAX_ERROR_LENGTH = 500


def run_engine(
    engine: Engine,
    message: str,
    project_dir: Path,
    session_id: str | None = None,
    access: Access = Access.READ_ONLY,
    run: Run | None = None,
    images: Sequence[Path] = (),
) -> Iterator[EngineEvent]:
    """Run one prompt and yield what the engine reports as it works. Ends with a Final event.

    Pass a Run to be able to stop the engine from another thread.
    """
    command = build_command(engine, session_id, access, images)
    parser = create_parser(engine)

    # stderr goes to a file so a chatty engine cannot fill a pipe nobody is reading.
    with tempfile.TemporaryFile(mode="w+") as stderr:
        try:
            process = subprocess.Popen(
                command,
                cwd=project_dir,
                env=get_engine_env(),
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=stderr,
                text=True,
                start_new_session=True,  # own process group, so its children can be killed too
            )
        except FileNotFoundError as error:
            raise EngineNotInstalledError(engine) from error

        if run is not None:
            run.attach(process)

        timed_out = threading.Event()

        def stop() -> None:
            timed_out.set()
            kill_process_group(process)

        timer = threading.Timer(TIMEOUT_SECONDS, stop)
        timer.start()
        finished = False

        try:
            process.stdin.write(build_prompt(engine, message, images))
            process.stdin.close()

            for line in process.stdout:
                for event in parser.feed(line):
                    finished = finished or isinstance(event, Final)
                    yield event

            process.wait()
        finally:
            timer.cancel()
            if process.poll() is None:
                kill_process_group(process)
                process.wait()

        if timed_out.is_set():
            raise EngineTimeoutError()
        if finished:
            return
        if run is not None and run.stopped:
            raise EngineStoppedError()
        if process.returncode != 0:
            stderr.seek(0)
            raise EngineFailedError(stderr.read().strip()[-MAX_ERROR_LENGTH:] or None)
        raise EngineOutputError()
