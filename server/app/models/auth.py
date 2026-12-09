from datetime import datetime

from sqlalchemy.orm import Mapped, mapped_column

from ..db.base import Base
from ..db.types import UTCDateTime, utcnow


class Credential(Base):
    """The one login password of this install. The table holds at most one row."""

    __tablename__ = "credentials"

    id: Mapped[int] = mapped_column(primary_key=True)
    password_hash: Mapped[str]
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)


class LoginSession(Base):
    """A logged-in browser. The browser keeps the token, the table keeps only its hash."""

    __tablename__ = "login_sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    token_hash: Mapped[str] = mapped_column(unique=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)
