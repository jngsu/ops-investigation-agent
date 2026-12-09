from typing import Annotated

from pydantic import BaseModel, StringConstraints

MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 200

NewPassword = Annotated[
    str, StringConstraints(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)
]


class AuthStatus(BaseModel):
    # True until the first password is set. The UI then shows the setup form.
    setup_required: bool
    logged_in: bool


class SetupRequest(BaseModel):
    setup_code: Annotated[str, StringConstraints(max_length=100)]
    password: NewPassword


class LoginRequest(BaseModel):
    password: Annotated[str, StringConstraints(max_length=MAX_PASSWORD_LENGTH)]
