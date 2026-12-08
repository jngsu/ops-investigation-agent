from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError

from ..db.session import session_scope
from ..exceptions.host import HostDuplicateError, HostNotFoundError
from ..models.host import Host


def list_hosts() -> list[Host]:
    with session_scope() as session:
        return list(session.scalars(select(Host).order_by(Host.id)))


def create_host(target: str) -> Host:
    host = Host(target=target)
    try:
        with session_scope() as session:
            session.add(host)
    except IntegrityError as error:
        raise HostDuplicateError() from error
    return host


def delete_host(host_id: int) -> None:
    with session_scope() as session:
        result = session.execute(delete(Host).where(Host.id == host_id))
    if result.rowcount == 0:
        raise HostNotFoundError()
