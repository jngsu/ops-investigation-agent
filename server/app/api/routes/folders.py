from fastapi import APIRouter

from ...schemas.folder import FolderListing
from ...services import folder as folder_service

router = APIRouter(tags=["folders"])


@router.get("/folders")
def list_folders(path: str | None = None) -> FolderListing:
    return folder_service.list_folders(path)
