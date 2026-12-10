import argparse
import os
from contextlib import asynccontextmanager
from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .api.router import api_router
from .db.session import init_db
from .exceptions.handlers import register_exception_handlers
from .security.setup_code import announce_setup_code
from .services import auth as auth_service

CLIENT_DIST = Path(__file__).resolve().parents[2] / "client" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if not auth_service.is_set_up():
        announce_setup_code()
    yield


app = FastAPI(title="Ops Investigation Agent", lifespan=lifespan)
register_exception_handlers(app)
app.include_router(api_router)

if CLIENT_DIST.is_dir():
    app.mount("/", StaticFiles(directory=CLIENT_DIST, html=True), name="client")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(prog="python -m app.main", description=app.title)
    parser.add_argument(
        "--port",
        type=int,
        default=int(os.environ.get("PORT", "8000")),
        help="port to listen on (default: PORT env var, or 8000)",
    )
    parser.add_argument(
        "--no-full-access",
        action="store_true",
        help="only allow read-only chats. Without this, a chat can be started with every "
        "approval skipped, so the AI can run any command on this machine "
        "(same as OPS_ALLOW_FULL_ACCESS=0)",
    )
    parser.add_argument(
        "--reload",
        action="store_true",
        help="restart when a source file changes. For development only: a restart ends "
        "every reply that is being written",
    )
    parser.add_argument(
        "--reset-password",
        action="store_true",
        help="remove the login password and log everyone out, then exit; "
        "the next start prints a setup code for choosing a new one",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    if args.reset_password:
        init_db()
        auth_service.reset_password()
        print("Password removed. Start the server and open the app to set a new one.")
        raise SystemExit(0)

    if args.no_full_access:
        # With --reload the app runs in a child process, which reads this variable.
        os.environ["OPS_ALLOW_FULL_ACCESS"] = "0"

    uvicorn.run("app.main:app", host="127.0.0.1", port=args.port, reload=args.reload)
