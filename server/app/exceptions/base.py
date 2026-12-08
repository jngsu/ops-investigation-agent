class AppError(Exception):
    """Error whose message is safe to show in the UI. Domain errors subclass this."""

    status_code = 500
    message = "Internal server error."

    def __init__(self, message: str | None = None) -> None:
        if message:
            self.message = message
        super().__init__(self.message)
