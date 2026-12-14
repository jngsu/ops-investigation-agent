from collections.abc import Iterator
from contextlib import contextmanager
from functools import lru_cache

from sqlalchemy import Engine, create_engine, event, inspect, text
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
    _add_missing_columns()


# Columns added after the first release. create_all only makes missing tables, so a database
# file made by an older version gets these added here. There is no migration tool.
ADDED_COLUMNS = {
    ("rooms", "position"): "INTEGER NOT NULL DEFAULT 0",
}


def _add_missing_columns() -> None:
    engine = get_engine()
    inspector = inspect(engine)
    with engine.begin() as connection:
        for (table, column), definition in ADDED_COLUMNS.items():
            existing = {item["name"] for item in inspector.get_columns(table)}
            if column not in existing:
                connection.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {definition}"))
