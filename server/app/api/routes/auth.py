from fastapi import APIRouter, Request, Response, status

from ...schemas.auth import AuthStatus, LoginRequest, SetupRequest
from ...services import auth as auth_service
from ..session_cookie import clear_session_cookie, read_session_token, set_session_cookie

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/status")
def get_status(request: Request) -> AuthStatus:
    setup_required, logged_in = auth_service.get_status(read_session_token(request))
    return AuthStatus(setup_required=setup_required, logged_in=logged_in)


@router.post("/setup", status_code=status.HTTP_204_NO_CONTENT)
def set_up(body: SetupRequest, request: Request, response: Response) -> None:
    """Set the first password. Needs the setup code from the server's terminal."""
    token = auth_service.set_up(body.setup_code, body.password)
    set_session_cookie(response, request, token)


@router.post("/login", status_code=status.HTTP_204_NO_CONTENT)
def log_in(body: LoginRequest, request: Request, response: Response) -> None:
    token = auth_service.log_in(body.password)
    set_session_cookie(response, request, token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def log_out(request: Request, response: Response) -> None:
    auth_service.log_out(read_session_token(request))
    clear_session_cookie(response)
