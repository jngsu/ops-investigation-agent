from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

from ..ssh.check import HostState
from ..ssh.commands import TARGET_PATTERN

HostTarget = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=200, pattern=TARGET_PATTERN.pattern),
]


class HostCreate(BaseModel):
    target: HostTarget


class Host(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    target: str


class HostStatus(BaseModel):
    id: int
    target: str
    state: HostState
    # ssh's own last error line. Empty when connected.
    detail: str
