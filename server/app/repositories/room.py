from collections.abc import Sequence

from sqlalchemy import delete, func, select, update

from ..db.session import session_scope
from ..exceptions.room import RoomNotFoundError, RoomOrderInvalidError
from ..models.room import Message, MessageImage, Room


def list_rooms(project_id: int) -> list[Room]:
    with session_scope() as session:
        query = (
            select(Room)
            .where(Room.project_id == project_id)
            .order_by(Room.position, Room.id.desc())
        )
        return list(session.scalars(query))


def get_room(room_id: int) -> Room:
    with session_scope() as session:
        room = session.get(Room, room_id)
    if room is None:
        raise RoomNotFoundError()
    return room


def create_room(project_id: int, title: str, engine: str, access: str) -> Room:
    with session_scope() as session:
        # One less than the smallest, so a new room goes to the top of the list.
        top = session.scalar(select(func.min(Room.position)).where(Room.project_id == project_id))
        room = Room(
            project_id=project_id,
            title=title,
            engine=engine,
            access=access,
            position=(top or 0) - 1,
        )
        session.add(room)
    return room


def reorder_rooms(project_id: int, room_ids: Sequence[int]) -> None:
    """Put the project's rooms in the given order. The ids must be exactly the project's rooms."""
    with session_scope() as session:
        existing = set(session.scalars(select(Room.id).where(Room.project_id == project_id)))
        if len(room_ids) != len(existing) or set(room_ids) != existing:
            raise RoomOrderInvalidError()
        for position, room_id in enumerate(room_ids):
            session.execute(update(Room).where(Room.id == room_id).values(position=position))


def rename_room(room_id: int, title: str) -> Room:
    with session_scope() as session:
        result = session.execute(update(Room).where(Room.id == room_id).values(title=title))
    if result.rowcount == 0:
        raise RoomNotFoundError()
    return get_room(room_id)


def delete_room(room_id: int) -> None:
    # Messages go with it through ON DELETE CASCADE.
    with session_scope() as session:
        result = session.execute(delete(Room).where(Room.id == room_id))
    if result.rowcount == 0:
        raise RoomNotFoundError()


def set_session_id(room_id: int, session_id: str) -> None:
    with session_scope() as session:
        session.execute(update(Room).where(Room.id == room_id).values(session_id=session_id))


def list_messages(room_id: int) -> list[Message]:
    with session_scope() as session:
        query = select(Message).where(Message.room_id == room_id).order_by(Message.id)
        return list(session.scalars(query))


def list_image_names(room_id: int) -> dict[int, list[str]]:
    """Image file names of every message in the room. Message id -> names, in attached order."""
    with session_scope() as session:
        query = (
            select(MessageImage.message_id, MessageImage.name)
            .join(Message, Message.id == MessageImage.message_id)
            .where(Message.room_id == room_id)
            .order_by(MessageImage.id)
        )
        names: dict[int, list[str]] = {}
        for message_id, name in session.execute(query):
            names.setdefault(message_id, []).append(name)
        return names


def add_message(room_id: int, role: str, text: str, image_names: Sequence[str] = ()) -> Message:
    message = Message(room_id=room_id, role=role, text=text)
    with session_scope() as session:
        session.add(message)
        session.flush()  # gives the message its id
        session.add_all(MessageImage(message_id=message.id, name=name) for name in image_names)
    return message
