"""Lines of the reply stream. Each line of the response body is one of these as JSON."""

from typing import Literal

from pydantic import BaseModel

from .room import Message


class TextEvent(BaseModel):
    type: Literal["text"] = "text"
    text: str


class ActivityEvent(BaseModel):
    type: Literal["activity"] = "activity"
    text: str


class DoneEvent(BaseModel):
    """The stored reply. Always the last line when the engine succeeds."""

    type: Literal["done"] = "done"
    message: Message


class ErrorEvent(BaseModel):
    """The stored failure. Always the last line when the engine fails."""

    type: Literal["error"] = "error"
    message: Message


StreamEvent = TextEvent | ActivityEvent | DoneEvent | ErrorEvent
