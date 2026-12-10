import logging
import queue
import threading
from collections.abc import Iterator

from ..config import is_full_access_enabled
from ..engines.commands import Access, Engine
from ..engines.events import Activity, Final, TextDelta
from ..engines.runner import run_engine
from ..engines.runs import Run
from ..exceptions.base import AppError
from ..exceptions.room import FullAccessDisabledError, RoomBusyError
from ..models.room import Room
from ..repositories import project as project_repository
from ..repositories import room as room_repository
from ..schemas.room import Message, Role
from ..schemas.stream import (
    ActivityEvent,
    DoneEvent,
    ErrorEvent,
    PingEvent,
    StreamEvent,
    TextEvent,
)
from .project import resolve_project_dir

logger = logging.getLogger(__name__)

# A line is sent at least this often, so a proxy that drops idle connections keeps it open.
KEEPALIVE_SECONDS = 15

# Rooms whose engine is working right now. Only in memory: a server restart ends every run.
_runs: dict[int, Run] = {}
_runs_lock = threading.Lock()


def check_access(access: Access) -> None:
    if access == Access.FULL and not is_full_access_enabled():
        raise FullAccessDisabledError()


def create_room(project_id: int, title: str, engine: Engine, access: Access) -> Room:
    check_access(access)
    project_repository.get_project(project_id)
    return room_repository.create_room(project_id, title, engine, access)


def is_running(room_id: int) -> bool:
    room_repository.get_room(room_id)
    with _runs_lock:
        return room_id in _runs


def stop_message(room_id: int) -> None:
    """Stop the engine working in this room. Does nothing if it is not running."""
    room_repository.get_room(room_id)
    _stop_run(room_id)


def delete_room(room_id: int) -> None:
    _stop_run(room_id)
    room_repository.delete_room(room_id)


def _stop_run(room_id: int) -> None:
    with _runs_lock:
        run = _runs.get(room_id)
    if run is not None:
        run.stop()


def send_message(room_id: int, text: str) -> Iterator[StreamEvent]:
    """Send one prompt to the room's engine session and yield the reply as it is written.

    Problems found before the engine starts are raised right away. After that the engine
    runs on its own thread and stores the result even if nobody is reading the stream,
    so a phone that locks its screen mid-answer still finds the reply on reload.
    """
    room = room_repository.get_room(room_id)
    project = project_repository.get_project(room.project_id)
    access = Access(room.access)
    check_access(access)
    project_dir = resolve_project_dir(project.path)

    run = Run()
    with _runs_lock:
        if room_id in _runs:
            raise RoomBusyError()
        _runs[room_id] = run

    events: queue.Queue[StreamEvent | None] = queue.Queue()

    def store(role: Role, body: str) -> Message:
        return Message.model_validate(room_repository.add_message(room_id, role, body))

    def work() -> None:
        last: StreamEvent | None = None
        try:
            try:
                store(Role.USER, text)
                for event in run_engine(
                    engine=Engine(room.engine),
                    message=text,
                    project_dir=project_dir,
                    session_id=room.session_id,
                    access=access,
                    run=run,
                ):
                    if isinstance(event, TextDelta):
                        events.put(TextEvent(text=event.text))
                    elif isinstance(event, Activity):
                        events.put(ActivityEvent(text=event.text))
                    elif isinstance(event, Final):
                        room_repository.set_session_id(room_id, event.session_id)
                        last = DoneEvent(message=store(Role.ASSISTANT, event.reply))
            except AppError as error:
                last = ErrorEvent(message=store(Role.ERROR, error.message))
            except Exception:
                logger.exception("Engine run failed in room %s", room_id)
                last = ErrorEvent(message=store(Role.ERROR, AppError.message))
        except Exception as error:
            # Storing the result failed, for example because the room was deleted meanwhile.
            logger.warning("Could not store the result in room %s: %s", room_id, type(error).__name__)
        finally:
            # The room is free before the last line goes out, so the next message is accepted.
            with _runs_lock:
                _runs.pop(room_id, None)
            if last is not None:
                events.put(last)
            events.put(None)

    threading.Thread(target=work, daemon=True).start()

    def stream() -> Iterator[StreamEvent]:
        while True:
            try:
                event = events.get(timeout=KEEPALIVE_SECONDS)
            except queue.Empty:
                yield PingEvent()
                continue
            if event is None:
                return
            yield event

    return stream()
