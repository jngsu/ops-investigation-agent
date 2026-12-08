from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError

from ..db.session import session_scope
from ..exceptions.project import ProjectNotFoundError, ProjectPathDuplicateError
from ..models.project import Project


def list_projects() -> list[Project]:
    with session_scope() as session:
        return list(session.scalars(select(Project).order_by(Project.id)))


def get_project(project_id: int) -> Project:
    with session_scope() as session:
        project = session.get(Project, project_id)
    if project is None:
        raise ProjectNotFoundError()
    return project


def create_project(name: str, path: str) -> Project:
    project = Project(name=name, path=path)
    try:
        with session_scope() as session:
            session.add(project)
    except IntegrityError as error:
        raise ProjectPathDuplicateError() from error
    return project


def rename_project(project_id: int, name: str) -> Project:
    with session_scope() as session:
        result = session.execute(update(Project).where(Project.id == project_id).values(name=name))
    if result.rowcount == 0:
        raise ProjectNotFoundError()
    return get_project(project_id)


def delete_project(project_id: int) -> None:
    # Rooms and messages go with it through ON DELETE CASCADE.
    with session_scope() as session:
        result = session.execute(delete(Project).where(Project.id == project_id))
    if result.rowcount == 0:
        raise ProjectNotFoundError()
