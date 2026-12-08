from .base import AppError


class HostNotFoundError(AppError):
    status_code = 404
    message = "Host not found."


class HostDuplicateError(AppError):
    status_code = 409
    message = "This host is already registered."
