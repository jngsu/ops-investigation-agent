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


class PingEvent(BaseModel):
    """Sent while the engine is quiet, so proxies do not close an idle connection."""

    type: Literal["ping"] = "ping"


class DoneEvent(BaseModel):
    """The stored reply. Always the last line when the engine succeeds."""

    type: Literal["done"] = "done"
    message: Message


class ErrorEvent(BaseModel):
    """The stored failure. Always the last line when the engine fails."""

    type: Literal["error"] = "error"
    message: Message


StreamEvent = TextEvent | ActivityEvent | PingEvent | DoneEvent | ErrorEvent
