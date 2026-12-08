from datetime import datetime

from sqlalchemy.orm import Mapped, mapped_column

from ..db.base import Base
from ..db.types import UTCDateTime, utcnow


class Host(Base):
    """A remote server reached over SSH from the machine the app runs on.

    Whether it can be reached is a fact about this machine, so hosts are not tied to a project.
    """

    __tablename__ = "hosts"

    id: Mapped[int] = mapped_column(primary_key=True)
    # What you would type after "ssh": [user@]host[:port]
    target: Mapped[str] = mapped_column(unique=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
