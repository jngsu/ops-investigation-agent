from pathlib import Path

from ..exceptions.project import ProjectPathInvalidError
from ..models.project import Project
from ..repositories import project as project_repository
from ..repositories import room as room_repository
from . import image as image_service


def resolve_project_dir(path: str) -> Path:
    """Return the folder to investigate, or fail if it is not an existing absolute folder."""
    folder = Path(path).expanduser()
    if not folder.is_absolute() or not folder.is_dir():
        raise ProjectPathInvalidError()
    return folder.resolve()


def create_project(name: str, path: str) -> Project:
    folder = resolve_project_dir(path.strip())
    return project_repository.create_project(name.strip(), str(folder))


def delete_project(project_id: int) -> None:
    rooms = room_repository.list_rooms(project_id)
    project_repository.delete_project(project_id)
    for room in rooms:
        image_service.delete_room_images(room.id)
