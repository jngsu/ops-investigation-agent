import logging
import queue
import threading
from collections.abc import Iterator

from ..config import is_full_access_enabled
from ..engines.commands import Access, Engine
from ..engines.events import Activity, Final, TextDelta
from ..engines.runner import run_engine
from ..exceptions.base import AppError
from ..exceptions.room import FullAccessDisabledError
from ..models.room import Room
from ..repositories import project as project_repository
from ..repositories import room as room_repository
from ..schemas.room import Message, Role
from ..schemas.stream import ActivityEvent, DoneEvent, ErrorEvent, StreamEvent, TextEvent
from .project import resolve_project_dir

logger = logging.getLogger(__name__)


def check_access(access: Access) -> None:
    if access == Access.FULL and not is_full_access_enabled():
        raise FullAccessDisabledError()


def create_room(project_id: int, title: str, engine: Engine, access: Access) -> Room:
    check_access(access)
    project_repository.get_project(project_id)
    return room_repository.create_room(project_id, title, engine, access)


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

    room_repository.add_message(room_id, Role.USER, text)
    events: queue.Queue[StreamEvent | None] = queue.Queue()

    def store(role: Role, body: str) -> Message:
        return Message.model_validate(room_repository.add_message(room_id, role, body))

    def work() -> None:
        try:
            for event in run_engine(
                engine=Engine(room.engine),
                message=text,
                project_dir=project_dir,
                session_id=room.session_id,
                access=access,
            ):
                if isinstance(event, TextDelta):
                    events.put(TextEvent(text=event.text))
                elif isinstance(event, Activity):
                    events.put(ActivityEvent(text=event.text))
                elif isinstance(event, Final):
                    room_repository.set_session_id(room_id, event.session_id)
                    events.put(DoneEvent(message=store(Role.ASSISTANT, event.reply)))
        except AppError as error:
            events.put(ErrorEvent(message=store(Role.ERROR, error.message)))
        except Exception:
            logger.exception("Engine run failed in room %s", room_id)
            events.put(ErrorEvent(message=store(Role.ERROR, AppError.message)))
        finally:
            events.put(None)

    threading.Thread(target=work, daemon=True).start()

    def stream() -> Iterator[StreamEvent]:
        while (event := events.get()) is not None:
            yield event

    return stream()
