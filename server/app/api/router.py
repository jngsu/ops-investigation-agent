from fastapi import APIRouter

from .routes import folders, health, hosts, projects, rooms, settings

api_router = APIRouter(prefix="/api")
api_router.include_router(health.router)
api_router.include_router(settings.router)
api_router.include_router(folders.router)
api_router.include_router(projects.router)
api_router.include_router(rooms.router)
api_router.include_router(hosts.router)
