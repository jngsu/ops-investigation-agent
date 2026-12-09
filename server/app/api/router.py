from fastapi import APIRouter, Depends

from .dependencies import require_login
from .routes import auth, folders, health, hosts, projects, rooms, settings

api_router = APIRouter(prefix="/api")

# Open to everyone: liveness check, and the login endpoints themselves.
api_router.include_router(health.router)
api_router.include_router(auth.router)

# Everything else needs a logged-in browser.
login_required = [Depends(require_login)]
api_router.include_router(settings.router, dependencies=login_required)
api_router.include_router(folders.router, dependencies=login_required)
api_router.include_router(projects.router, dependencies=login_required)
api_router.include_router(rooms.router, dependencies=login_required)
api_router.include_router(hosts.router, dependencies=login_required)
