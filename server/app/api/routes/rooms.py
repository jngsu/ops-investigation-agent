from collections.abc import Iterator

from fastapi import APIRouter, status
from fastapi.responses import FileResponse, StreamingResponse

from ...repositories import room as room_repository
from ...schemas.room import Message, MessageCreate, Room, RoomStatus, RoomUpdate
from ...services import image as image_service
from ...services import room as room_service

router = APIRouter(prefix="/rooms", tags=["rooms"])

STREAM_HEADERS = {
    "Cache-Control": "no-cache",
    "X-Accel-Buffering": "no",  # tells nginx to pass lines through as they come
}


@router.patch("/{room_id}")
def rename_room(room_id: int, body: RoomUpdate) -> Room:
    return room_repository.rename_room(room_id, body.title)


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_room(room_id: int) -> None:
    room_service.delete_room(room_id)


@router.get("/{room_id}/status")
def get_status(room_id: int) -> RoomStatus:
    return RoomStatus(running=room_service.is_running(room_id))


@router.post("/{room_id}/stop", status_code=status.HTTP_204_NO_CONTENT)
def stop_message(room_id: int) -> None:
    room_service.stop_message(room_id)


@router.get("/{room_id}/messages")
def list_messages(room_id: int) -> list[Message]:
    return room_service.list_messages(room_id)


@router.get("/{room_id}/images/{name}")
def get_image(room_id: int, name: str) -> FileResponse:
    # The file never changes under its name, so the browser may keep it.
    return FileResponse(
        image_service.get_image_path(room_id, name),
        headers={"Cache-Control": "private, max-age=31536000, immutable"},
    )


@router.post("/{room_id}/messages")
def send_message(room_id: int, body: MessageCreate) -> StreamingResponse:
    """Reply as newline-delimited JSON. Each line is one StreamEvent."""
    events = room_service.send_message(room_id, body.message, body.images)

    def lines() -> Iterator[str]:
        for event in events:
            yield event.model_dump_json() + "\n"

    return StreamingResponse(lines(), media_type="application/x-ndjson", headers=STREAM_HEADERS)
