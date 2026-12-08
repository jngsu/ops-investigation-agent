from .base import AppError


class RoomNotFoundError(AppError):
    status_code = 404
    message = "Chat room not found."


class FullAccessDisabledError(AppError):
    status_code = 403
    message = "Full access is disabled on this server. Set OPS_ALLOW_FULL_ACCESS=1 to enable it."
