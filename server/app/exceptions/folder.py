from .base import AppError


class FolderNotFoundError(AppError):
    status_code = 404
    message = "Folder not found."


class FolderOutsideRootError(AppError):
    status_code = 403
    message = "This folder is outside the area that can be browsed."
