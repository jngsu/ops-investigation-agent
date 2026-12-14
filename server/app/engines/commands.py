"""AI CLI commands. The exact command each engine runs is defined only in this file.

The prompt is passed on stdin, not as a command-line argument.
"""

from collections.abc import Sequence
from enum import StrEnum
from pathlib import Path


class Engine(StrEnum):
    CLAUDE = "claude"
    CODEX = "codex"


class Access(StrEnum):
    # The CLI default. Without a person to approve them, file writes, shell
    # commands and network access are refused, so only reading the folder works.
    READ_ONLY = "read-only"
    # Skips every approval. The engine can run any command on this machine.
    FULL = "full"


CLAUDE_ACCESS_OPTIONS = {
    Access.READ_ONLY: [],
    Access.FULL: ["--permission-mode", "bypassPermissions"],
}

CODEX_ACCESS_OPTIONS = {
    Access.READ_ONLY: [],
    Access.FULL: ["--dangerously-bypass-approvals-and-sandbox"],
}


IMAGE_ONLY_PROMPT = "Look at the attached image."


def claude_command(session_id: str | None, access: Access, images: Sequence[Path]) -> list[str]:
    # Images are outside the project folder. Their folder is added so reading them needs no approval.
    # --add-dir takes several values, so another option has to come right after it.
    image_dirs = sorted({str(image.parent) for image in images})
    command = [
        "claude",
        "-p",  # answer one prompt and exit
        *(["--add-dir", *image_dirs] if image_dirs else []),
        "--output-format",
        "stream-json",  # one JSON event per line while it works
        "--verbose",  # required by stream-json
        "--include-partial-messages",  # text arrives piece by piece
        *CLAUDE_ACCESS_OPTIONS[access],
    ]
    if session_id:
        command += ["--resume", session_id]
    return command


def codex_command(session_id: str | None, access: Access, images: Sequence[Path]) -> list[str]:
    options = [
        # --image takes several values, so another option has to come right after it.
        *(["--image", *map(str, images)] if images else []),
        "--json",  # one JSON event per line while it works
        "--skip-git-repo-check",  # allow folders that are not git repos
        *CODEX_ACCESS_OPTIONS[access],
    ]
    # The trailing "-" tells codex to read the prompt from stdin.
    if session_id:
        return ["codex", "exec", "resume", *options, session_id, "-"]
    return ["codex", "exec", *options, "-"]


COMMAND_BUILDERS = {
    Engine.CLAUDE: claude_command,
    Engine.CODEX: codex_command,
}


def build_command(
    engine: Engine,
    session_id: str | None = None,
    access: Access = Access.READ_ONLY,
    images: Sequence[Path] = (),
) -> list[str]:
    return COMMAND_BUILDERS[engine](session_id, access, images)


def build_prompt(engine: Engine, message: str, images: Sequence[Path] = ()) -> str:
    """The text sent on stdin. Claude is told where the images are; Codex gets them as options."""
    prompt = message.strip() or IMAGE_ONLY_PROMPT
    if images and engine == Engine.CLAUDE:
        paths = "\n".join(f"- {image}" for image in images)
        prompt += f"\n\nAttached images (read these files):\n{paths}"
    return prompt
