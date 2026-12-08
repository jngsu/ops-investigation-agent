from .base import AppError


class RoomNotFoundError(AppError):
    status_code = 404
    message = "Chat room not found."


class FullAccessDisabledError(AppError):
    status_code = 403
    message = "Full access is disabled on this server. Start it with --full-access to enable it."
