from datetime import datetime
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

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


class RoomOrder(BaseModel):
    # Every room of the project, in the order to show them.
    room_ids: list[int]


class RoomStatus(BaseModel):
    # True while the engine is still working on a message in this room.
    running: bool


MAX_IMAGES_PER_MESSAGE = 4


class MessageCreate(BaseModel):
    message: str = ""
    # Each image is the file's bytes in base64.
    images: list[str] = Field(default_factory=list, max_length=MAX_IMAGES_PER_MESSAGE)

    @model_validator(mode="after")
    def require_text_or_image(self) -> "MessageCreate":
        if not self.message.strip() and not self.images:
            raise ValueError("Write a message or attach an image.")
        return self


class Message(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: Role
    text: str
    # File names of the attached images. Each is served at /rooms/{room id}/images/{name}.
    images: list[str] = Field(default_factory=list)
    created_at: datetime
