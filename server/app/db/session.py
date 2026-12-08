from collections.abc import Iterator
from contextlib import contextmanager
from functools import lru_cache

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from ..config import get_db_path
from .base import Base


@lru_cache
def get_engine() -> Engine:
    path = get_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}")

    @event.listens_for(engine, "connect")
    def configure_sqlite(connection, record) -> None:
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys = ON")  # needed for ON DELETE CASCADE
        cursor.execute("PRAGMA journal_mode = WAL")
        cursor.close()

    return engine


@lru_cache
def get_session_factory() -> sessionmaker[Session]:
    # Objects stay readable after the session closes, so repositories can return them.
    return sessionmaker(get_engine(), expire_on_commit=False)


@contextmanager
def session_scope() -> Iterator[Session]:
    """Open a session for one unit of work. Commits on success, rolls back on error."""
    session = get_session_factory()()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def init_db() -> None:
    from .. import models  # noqa: F401  (registers the tables on Base)

    Base.metadata.create_all(get_engine())
