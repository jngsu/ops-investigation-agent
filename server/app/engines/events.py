"""What an engine reports while it works, in one shape for every engine."""

from dataclasses import dataclass


@dataclass
class TextDelta:
    """A piece of the text the engine is writing right now."""

    text: str


@dataclass
class Activity:
    """Something the engine started doing, such as reading a file or running a command."""

    text: str


@dataclass
class Final:
    """The finished answer. Always the last event of a successful run."""

    reply: str
    session_id: str


EngineEvent = TextDelta | Activity | Final
