from pydantic import BaseModel


class SettingsResponse(BaseModel):
    full_access_enabled: bool
