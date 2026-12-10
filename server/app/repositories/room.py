from sqlalchemy import delete, select, update

from ..db.session import session_scope
from ..exceptions.room import RoomNotFoundError
from ..models.room import Message, Room


def list_rooms(project_id: int) -> list[Room]:
    with session_scope() as session:
        query = select(Room).where(Room.project_id == project_id).order_by(Room.id.desc())
        return list(session.scalars(query))


def get_room(room_id: int) -> Room:
    with session_scope() as session:
        room = session.get(Room, room_id)
    if room is None:
        raise RoomNotFoundError()
    return room


def create_room(project_id: int, title: str, engine: str, access: str) -> Room:
    room = Room(project_id=project_id, title=title, engine=engine, access=access)
    with session_scope() as session:
        session.add(room)
    return room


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


def add_message(room_id: int, role: str, text: str) -> Message:
    message = Message(room_id=room_id, role=role, text=text)
    with session_scope() as session:
        session.add(message)
    return message
