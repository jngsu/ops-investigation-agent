from fastapi import APIRouter, status

from ...repositories import room as room_repository
from ...schemas.room import Message, MessageCreate
from ...services import room as room_service

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_room(room_id: int) -> None:
    room_repository.delete_room(room_id)


@router.get("/{room_id}/messages")
def list_messages(room_id: int) -> list[Message]:
    room_repository.get_room(room_id)
    return room_repository.list_messages(room_id)


@router.post("/{room_id}/messages")
def send_message(room_id: int, body: MessageCreate) -> Message:
    return room_service.send_message(room_id, body.message)
