from datetime import datetime

from sqlalchemy import delete, select

from ..db.session import session_scope
from ..models.auth import Credential, LoginSession


def get_password_hash() -> str | None:
    with session_scope() as session:
        return session.scalar(select(Credential.password_hash).limit(1))


def set_password_hash(password_hash: str) -> None:
    with session_scope() as session:
        credential = session.scalar(select(Credential).limit(1))
        if credential is None:
            session.add(Credential(password_hash=password_hash))
        else:
            credential.password_hash = password_hash


def clear_password() -> None:
    """Remove the password and log every browser out."""
    with session_scope() as session:
        session.execute(delete(LoginSession))
        session.execute(delete(Credential))


def create_session(token_hash: str, expires_at: datetime) -> None:
    with session_scope() as session:
        session.add(LoginSession(token_hash=token_hash, expires_at=expires_at))


def has_valid_session(token_hash: str, now: datetime) -> bool:
    with session_scope() as session:
        found = session.scalar(
            select(LoginSession.id).where(
                LoginSession.token_hash == token_hash, LoginSession.expires_at > now
            )
        )
    return found is not None


def delete_session(token_hash: str) -> None:
    with session_scope() as session:
        session.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash))


def delete_expired_sessions(now: datetime) -> None:
    with session_scope() as session:
        session.execute(delete(LoginSession).where(LoginSession.expires_at <= now))
