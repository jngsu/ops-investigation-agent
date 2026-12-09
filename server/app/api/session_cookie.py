from fastapi import Request, Response

from ..services.auth import SESSION_LIFETIME

SESSION_COOKIE = "ops_session"


def read_session_token(request: Request) -> str | None:
    return request.cookies.get(SESSION_COOKIE)


def set_session_cookie(response: Response, request: Request, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(SESSION_LIFETIME.total_seconds()),
        httponly=True,  # page scripts cannot read it
        samesite="lax",  # other sites cannot send requests with it
        # Behind a reverse proxy this follows X-Forwarded-Proto (uvicorn trusts 127.0.0.1).
        secure=request.url.scheme == "https",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE)
