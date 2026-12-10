from .base import AppError


class EngineNotInstalledError(AppError):
    status_code = 500

    def __init__(self, engine: str) -> None:
        super().__init__(f"Command not found: {engine}. Make sure the CLI is installed.")


class EngineTimeoutError(AppError):
    status_code = 504
    message = "The engine timed out."


class EngineStoppedError(AppError):
    status_code = 409
    message = "Stopped before the reply was finished."


class EngineFailedError(AppError):
    status_code = 502
    message = "The engine failed to run."


class EngineOutputError(AppError):
    status_code = 502
    message = "Could not parse the engine output."
