"""Convert each engine's line-by-line JSON output into EngineEvent objects."""

import json
from typing import Protocol

from ..exceptions.engine import EngineFailedError
from .commands import Engine
from .events import Activity, EngineEvent, Final, TextDelta

MAX_ACTIVITY_LENGTH = 160

# The input field that best describes what a Claude tool call is doing.
CLAUDE_TOOL_SUBJECTS = ("file_path", "path", "pattern", "command", "url", "query", "description")


def shorten(text: str) -> str:
    text = " ".join(text.split())
    return text if len(text) <= MAX_ACTIVITY_LENGTH else text[: MAX_ACTIVITY_LENGTH - 1] + "…"


class OutputParser(Protocol):
    def feed(self, line: str) -> list[EngineEvent]: ...


class ClaudeParser:
    def feed(self, line: str) -> list[EngineEvent]:
        event = parse_line(line)
        if event is None:
            return []

        kind = event.get("type")
        # Events from sub-agents carry a parent id. Only the main thread is shown.
        if kind in ("stream_event", "assistant") and event.get("parent_tool_use_id"):
            return []

        if kind == "stream_event":
            delta = (event.get("event") or {}).get("delta") or {}
            if delta.get("type") == "text_delta" and delta.get("text"):
                return [TextDelta(delta["text"])]
            return []

        if kind == "assistant":
            blocks = (event.get("message") or {}).get("content") or []
            return [
                Activity(describe_claude_tool(block))
                for block in blocks
                if isinstance(block, dict) and block.get("type") == "tool_use"
            ]

        if kind == "result":
            reply = event.get("result")
            if event.get("is_error") or not isinstance(reply, str):
                raise EngineFailedError(reply if isinstance(reply, str) and reply else None)
            return [Final(reply=reply, session_id=event.get("session_id") or "")]

        return []


def describe_claude_tool(block: dict) -> str:
    name = block.get("name") or "Tool"
    tool_input = block.get("input") or {}
    for key in CLAUDE_TOOL_SUBJECTS:
        value = tool_input.get(key)
        if isinstance(value, str) and value:
            return shorten(f"{name} · {value}")
    return name


class CodexParser:
    def __init__(self) -> None:
        self.session_id = ""
        self.reply = ""

    def feed(self, line: str) -> list[EngineEvent]:
        event = parse_line(line)
        if event is None:
            return []

        kind = event.get("type")
        item = event.get("item") or {}

        if kind == "thread.started":
            self.session_id = event.get("thread_id") or ""
        elif kind == "item.started" and item.get("type") == "command_execution":
            return [Activity(shorten(f"Run · {item.get('command') or ''}"))]
        elif kind == "item.completed" and item.get("type") == "agent_message":
            # Codex sends whole messages, not pieces. The last one is the answer.
            self.reply = item.get("text") or ""
            return [TextDelta(self.reply)]
        elif kind == "turn.completed" and self.reply:
            return [Final(reply=self.reply, session_id=self.session_id)]
        elif kind in ("turn.failed", "error"):
            detail = (event.get("error") or {}).get("message") or event.get("message")
            raise EngineFailedError(detail if isinstance(detail, str) else None)

        return []


def parse_line(line: str) -> dict | None:
    try:
        event = json.loads(line)
    except json.JSONDecodeError:
        return None
    return event if isinstance(event, dict) else None


PARSERS = {
    Engine.CLAUDE: ClaudeParser,
    Engine.CODEX: CodexParser,
}


def create_parser(engine: Engine) -> OutputParser:
    return PARSERS[engine]()
