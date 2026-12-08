from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

from ..engines.commands import Access, Engine


class Role(StrEnum):
    USER = "user"
    ASSISTANT = "assistant"
    ERROR = "error"


class RoomCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    engine: Engine = Engine.CLAUDE
    access: Access = Access.READ_ONLY


class Room(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    title: str
    engine: Engine
    access: Access
    created_at: datetime


class MessageCreate(BaseModel):
    message: str = Field(min_length=1)


class Message(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: Role
    text: str
    created_at: datetime
