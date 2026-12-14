import base64
import binascii
import re
import shutil
import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

from ..config import get_images_dir
from ..exceptions.image import ImageInvalidError, ImageNotFoundError, ImageTooLargeError

MAX_IMAGE_BYTES = 8 * 1024 * 1024

# Names are made here and never taken from the request, so a name cannot point outside the folder.
IMAGE_NAME = re.compile(r"[0-9a-f]{32}\.(jpg|png|webp|gif)")


@dataclass(frozen=True)
class DecodedImage:
    content: bytes
    extension: str


def _extension(content: bytes) -> str | None:
    """File type by its first bytes. The type the browser claims is not trusted."""
    if content.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if content.startswith((b"GIF87a", b"GIF89a")):
        return "gif"
    if content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        return "webp"
    return None


def decode_images(uploads: Sequence[str]) -> list[DecodedImage]:
    """Turn base64 uploads into image bytes, or fail if one is not a supported image."""
    images = []
    for upload in uploads:
        # 4 base64 characters hold 3 bytes. Checked first so a huge upload is not decoded.
        if len(upload) > MAX_IMAGE_BYTES * 4 // 3 + 4:
            raise ImageTooLargeError()
        try:
            content = base64.b64decode(upload, validate=True)
        except (binascii.Error, ValueError) as error:
            raise ImageInvalidError() from error
        extension = _extension(content)
        if extension is None:
            raise ImageInvalidError()
        images.append(DecodedImage(content, extension))
    return images


def _room_dir(room_id: int) -> Path:
    return get_images_dir() / str(room_id)


def save_images(room_id: int, images: Sequence[DecodedImage]) -> list[str]:
    """Write the images into the room's folder and return their file names."""
    if not images:
        return []
    folder = _room_dir(room_id)
    folder.mkdir(parents=True, exist_ok=True)
    names = []
    for image in images:
        name = f"{uuid.uuid4().hex}.{image.extension}"
        (folder / name).write_bytes(image.content)
        names.append(name)
    return names


def get_image_path(room_id: int, name: str) -> Path:
    path = _room_dir(room_id) / name
    if not IMAGE_NAME.fullmatch(name) or not path.is_file():
        raise ImageNotFoundError()
    return path.resolve()


def delete_room_images(room_id: int) -> None:
    shutil.rmtree(_room_dir(room_id), ignore_errors=True)
