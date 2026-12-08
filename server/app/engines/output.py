"""Convert each engine's output format into one shape (EngineReply)."""

import json
from dataclasses import dataclass

from ..exceptions.engine import EngineFailedError, EngineOutputError
from .commands import Engine


@dataclass
class EngineReply:
    reply: str
    session_id: str


def parse_claude(stdout: str) -> EngineReply:
    # Prints a single JSON object.
    try:
        data = json.loads(stdout)
        reply, session_id = data["result"], data["session_id"]
    except (json.JSONDecodeError, KeyError, TypeError) as error:
        raise EngineOutputError() from error

    if data.get("is_error"):
        raise EngineFailedError(reply or None)
    return EngineReply(reply=reply, session_id=session_id)


def parse_codex(stdout: str) -> EngineReply:
    # Prints one JSON event per line. Keep the session ID and the last reply.
    reply = None
    session_id = None

    for line in stdout.splitlines():
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if not isinstance(event, dict):
            continue

        if event.get("type") == "thread.started":
            session_id = event.get("thread_id")
        elif event.get("type") == "item.completed":
            item = event.get("item") or {}
            if item.get("type") == "agent_message":
                reply = item.get("text")

    if not reply or not session_id:
        raise EngineOutputError()
    return EngineReply(reply=reply, session_id=session_id)


OUTPUT_PARSERS = {
    Engine.CLAUDE: parse_claude,
    Engine.CODEX: parse_codex,
}


def parse_output(engine: Engine, stdout: str) -> EngineReply:
    return OUTPUT_PARSERS[engine](stdout)
