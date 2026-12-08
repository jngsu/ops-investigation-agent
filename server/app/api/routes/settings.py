from fastapi import APIRouter

from ...config import is_full_access_enabled
from ...schemas.settings import SettingsResponse

router = APIRouter(tags=["settings"])


@router.get("/settings")
def settings() -> SettingsResponse:
    return SettingsResponse(full_access_enabled=is_full_access_enabled())
