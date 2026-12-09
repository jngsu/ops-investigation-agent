from .base import AppError


class NotLoggedInError(AppError):
    status_code = 401
    message = "Log in to continue."


class WrongPasswordError(AppError):
    status_code = 401
    message = "Wrong password."


class WrongSetupCodeError(AppError):
    status_code = 403
    message = "Wrong setup code. Check the terminal where the server is running."


class PasswordAlreadySetError(AppError):
    status_code = 409
    message = "A password is already set."


class PasswordNotSetError(AppError):
    status_code = 409
    message = "No password is set yet. Set one first."
