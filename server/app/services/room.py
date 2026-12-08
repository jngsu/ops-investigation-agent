from ..config import is_full_access_enabled
from ..engines.commands import Access, Engine
from ..engines.runner import run_engine
from ..exceptions.base import AppError
from ..exceptions.room import FullAccessDisabledError
from ..models.room import Message, Room
from ..repositories import project as project_repository
from ..repositories import room as room_repository
from ..schemas.room import Role
from .project import resolve_project_dir


def check_access(access: Access) -> None:
    if access == Access.FULL and not is_full_access_enabled():
        raise FullAccessDisabledError()


def create_room(project_id: int, title: str, engine: Engine, access: Access) -> Room:
    check_access(access)
    project_repository.get_project(project_id)
    return room_repository.create_room(project_id, title, engine, access)


def send_message(room_id: int, text: str) -> Message:
    """Run the room's engine session with one prompt and store both sides of the exchange."""
    room = room_repository.get_room(room_id)
    project = project_repository.get_project(room.project_id)
    access = Access(room.access)
    check_access(access)

    room_repository.add_message(room_id, Role.USER, text)

    try:
        result = run_engine(
            engine=Engine(room.engine),
            message=text,
            project_dir=resolve_project_dir(project.path),
            session_id=room.session_id,
            access=access,
        )
    except AppError as error:
        # Keep the failure in the history so it is still visible after a reload.
        room_repository.add_message(room_id, Role.ERROR, error.message)
        raise

    room_repository.set_session_id(room_id, result.session_id)
    return room_repository.add_message(room_id, Role.ASSISTANT, result.reply)
