from fastapi import Request

from ..exceptions.auth import NotLoggedInError
from ..services import auth as auth_service
from .session_cookie import read_session_token


def require_login(request: Request) -> None:
    """Reject the request unless the browser has a valid login session."""
    if not auth_service.is_logged_in(read_session_token(request)):
        raise NotLoggedInError()
