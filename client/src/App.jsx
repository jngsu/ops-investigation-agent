import { useEffect, useRef, useState } from "react";
import { READ_ONLY } from "./access.js";
import { errorText } from "./api/errors.js";
import { createProject, deleteProject, listProjects, renameProject } from "./api/projects.js";
import { createRoom, deleteRoom, listMessages, listRooms, sendMessage } from "./api/rooms.js";
import { getSettings } from "./api/settings.js";
import ChatPanel from "./components/ChatPanel.jsx";
import Sidebar from "./components/Sidebar.jsx";
import { ENGINES } from "./engines.js";

const TITLE_LENGTH = 40;

export default function App() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(null);
  // 고른 프로젝트의 채팅방 목록. 채팅방 하나가 AI 세션 하나다.
  const [rooms, setRooms] = useState([]);
  // null이면 아직 만들어지지 않은 새 채팅이다. 첫 메시지를 보낼 때 채팅방이 생긴다.
  const [roomId, setRoomId] = useState(null);
  // 한 번 불러온 채팅방의 대화를 방 번호별로 들고 있는다.
  const [messagesByRoom, setMessagesByRoom] = useState({});
  const [pendingRoomIds, setPendingRoomIds] = useState([]);
  const [draftEngine, setDraftEngine] = useState(ENGINES[0].id);
  const [draftAccess, setDraftAccess] = useState(READ_ONLY);
  const [draftError, setDraftError] = useState(null);
  // 전체 허용은 설치한 사람이 서버에서 켜 둔 경우에만 고를 수 있다.
  const [fullAccessEnabled, setFullAccessEnabled] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const nextLocalId = useRef(1);

  const project = projects.find((item) => item.id === projectId) ?? null;
  const room = rooms.find((item) => item.id === roomId) ?? null;

  useEffect(() => {
    getSettings()
      .then((settings) => setFullAccessEnabled(settings.fullAccessEnabled))
      .catch(() => {});
    listProjects()
      .then((loaded) => {
        setProjects(loaded);
        setProjectId(loaded[0]?.id ?? null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setRooms([]);
    if (projectId === null) return;
    let cancelled = false;
    listRooms(projectId)
      .then((loaded) => !cancelled && setRooms(loaded))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  useEffect(() => {
    if (roomId === null || messagesByRoom[roomId]) return;
    listMessages(roomId)
      .then((loaded) => setMessagesByRoom((prev) => ({ [roomId]: loaded, ...prev })))
      .catch(() => {});
  }, [roomId, messagesByRoom]);

  function appendMessage(id, message) {
    setMessagesByRoom((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), message] }));
  }

  function localMessage(role, text) {
    return { id: `local-${nextLocalId.current++}`, role, text };
  }

  function selectProject(id) {
    setProjectId(id);
    setRoomId(null);
    setDraftError(null);
  }

  function selectRoom(id) {
    setRoomId(id);
    setDraftError(null);
    setSidebarOpen(false);
  }

  async function addProject({ name, path }) {
    const created = await createProject({ name, path });
    setProjects((prev) => [...prev, created]);
    selectProject(created.id);
  }

  async function changeProjectName(id, name) {
    const updated = await renameProject(id, name);
    setProjects((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }

  async function removeProject(id) {
    await deleteProject(id);
    setProjects((prev) => prev.filter((item) => item.id !== id));
    if (id === projectId) selectProject(null);
  }

  async function removeRoom(id) {
    await deleteRoom(id);
    setRooms((prev) => prev.filter((item) => item.id !== id));
    if (id === roomId) setRoomId(null);
  }

  async function send(text) {
    let id = roomId;

    if (id === null) {
      // 엔진과 권한은 채팅방을 만들 때 정해지고 이후에는 바꾸지 않는다. 세션이 엔진마다 따로다.
      try {
        const created = await createRoom(projectId, {
          title: text.slice(0, TITLE_LENGTH),
          engine: draftEngine,
          access: draftAccess,
        });
        id = created.id;
        setRooms((prev) => [created, ...prev]);
        setMessagesByRoom((prev) => ({ ...prev, [created.id]: [] }));
        setRoomId(created.id);
        setDraftError(null);
      } catch (error) {
        setDraftError(errorText(error, "채팅방을 만들지 못했어요."));
        return false;
      }
    }

    appendMessage(id, localMessage("user", text));
    setPendingRoomIds((prev) => [...prev, id]);

    try {
      appendMessage(id, await sendMessage(id, text));
    } catch (error) {
      appendMessage(id, localMessage("error", errorText(error, "응답을 받지 못했어요.")));
    } finally {
      setPendingRoomIds((prev) => prev.filter((item) => item !== id));
    }
    return true;
  }

  return (
    <div className="relative flex h-dvh overflow-hidden bg-zinc-950 font-sans text-sm text-zinc-200 antialiased">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-48 h-96 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.13),transparent_70%)]"
      />
      <Sidebar
        projects={projects}
        rooms={rooms}
        projectId={projectId}
        roomId={roomId}
        pendingRoomIds={pendingRoomIds}
        onSelectProject={selectProject}
        onSelectRoom={selectRoom}
        onNewChat={() => selectRoom(null)}
        onAddProject={addProject}
        onRenameProject={changeProjectName}
        onRemoveProject={removeProject}
        onRemoveRoom={removeRoom}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <ChatPanel
        key={projectId ?? "none"}
        project={project}
        room={room}
        messages={room ? messagesByRoom[room.id] : null}
        pending={room ? pendingRoomIds.includes(room.id) : false}
        draftEngine={draftEngine}
        onDraftEngineChange={setDraftEngine}
        draftAccess={draftAccess}
        onDraftAccessChange={setDraftAccess}
        draftError={draftError}
        fullAccessEnabled={fullAccessEnabled}
        onSend={send}
        onOpenSidebar={() => setSidebarOpen(true)}
      />
    </div>
  );
}
