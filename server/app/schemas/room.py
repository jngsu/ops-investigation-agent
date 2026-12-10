from datetime import datetime
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from ..engines.commands import Access, Engine


class Role(StrEnum):
    USER = "user"
    ASSISTANT = "assistant"
    ERROR = "error"


class RoomCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    engine: Engine = Engine.CLAUDE
    access: Access = Access.READ_ONLY


# Surrounding spaces are dropped, so a title of only spaces is rejected.
RoomTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class RoomUpdate(BaseModel):
    title: RoomTitle


class Room(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    title: str
    engine: Engine
    access: Access
    created_at: datetime


class RoomStatus(BaseModel):
    # True while the engine is still working on a message in this room.
    running: bool


class MessageCreate(BaseModel):
    message: str = Field(min_length=1)


class Message(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: Role
    text: str
    created_at: datetime
