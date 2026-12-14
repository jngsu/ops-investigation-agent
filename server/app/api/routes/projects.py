from fastapi import APIRouter, status

from ...repositories import project as project_repository
from ...repositories import room as room_repository
from ...schemas.project import Project, ProjectCreate, ProjectUpdate
from ...schemas.room import Room, RoomCreate, RoomOrder
from ...services import project as project_service
from ...services import room as room_service

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("")
def list_projects() -> list[Project]:
    return project_repository.list_projects()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_project(body: ProjectCreate) -> Project:
    return project_service.create_project(body.name, body.path)


@router.patch("/{project_id}")
def rename_project(project_id: int, body: ProjectUpdate) -> Project:
    return project_repository.rename_project(project_id, body.name)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int) -> None:
    project_service.delete_project(project_id)


@router.get("/{project_id}/rooms")
def list_rooms(project_id: int) -> list[Room]:
    project_repository.get_project(project_id)
    return room_repository.list_rooms(project_id)


@router.post("/{project_id}/rooms", status_code=status.HTTP_201_CREATED)
def create_room(project_id: int, body: RoomCreate) -> Room:
    return room_service.create_room(project_id, body.title, body.engine, body.access)


@router.put("/{project_id}/rooms/order", status_code=status.HTTP_204_NO_CONTENT)
def reorder_rooms(project_id: int, body: RoomOrder) -> None:
    project_repository.get_project(project_id)
    room_repository.reorder_rooms(project_id, body.room_ids)
