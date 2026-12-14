from .base import AppError


class RoomNotFoundError(AppError):
    status_code = 404
    message = "Chat room not found."


class FullAccessDisabledError(AppError):
    status_code = 403
    message = "Full access is disabled on this server."


class RoomBusyError(AppError):
    status_code = 409
    message = "This chat is still working on the previous message."


class RoomOrderInvalidError(AppError):
    status_code = 409
    message = "The chat list has changed. Reload and try again."
