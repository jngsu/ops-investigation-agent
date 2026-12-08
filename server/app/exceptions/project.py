from .base import AppError


class ProjectNotFoundError(AppError):
    status_code = 404
    message = "Project not found."


class ProjectPathInvalidError(AppError):
    status_code = 400
    message = "The project path must be an existing folder given as an absolute path."


class ProjectPathDuplicateError(AppError):
    status_code = 409
    message = "A project with this path already exists."
