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

CLIENT_DIST = Path(__file__).resolve().parents[2] / "client" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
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
        "--full-access",
        action="store_true",
        help="let chats run the AI with every approval skipped, so it can run any command "
        "on this machine (same as OPS_ALLOW_FULL_ACCESS=1)",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    if args.full_access:
        # The reloader starts the app in a child process, which reads this variable.
        os.environ["OPS_ALLOW_FULL_ACCESS"] = "1"

    uvicorn.run("app.main:app", host="127.0.0.1", port=args.port, reload=True)
