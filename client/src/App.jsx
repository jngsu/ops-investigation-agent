import { useEffect, useRef, useState } from "react";
import { READ_ONLY } from "./access.js";
import { errorText } from "./api/errors.js";
import { createProject, deleteProject, listProjects, renameProject } from "./api/projects.js";
import { createRoom, deleteRoom, listMessages, listRooms, renameRoom, streamMessage } from "./api/rooms.js";
import { getSettings } from "./api/settings.js";
import ChatPanel from "./components/ChatPanel.jsx";
import Sidebar from "./components/Sidebar.jsx";
import { ENGINES } from "./engines.js";

const TITLE_LENGTH = 40;

export default function App({ onLogout }) {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(null);
  // 목록을 펼친 프로젝트들. 하나를 펼쳐도 다른 목록은 닫히지 않는다.
  const [expandedIds, setExpandedIds] = useState([]);
  // 한 번 펼친 프로젝트의 채팅방 목록. 프로젝트 번호 → 채팅방들. 채팅방 하나가 AI 세션 하나다.
  const [roomsByProject, setRoomsByProject] = useState({});
  // null이면 아직 만들어지지 않은 새 채팅이다. 첫 메시지를 보낼 때 채팅방이 생긴다.
  const [roomId, setRoomId] = useState(null);
  // 한 번 불러온 채팅방의 대화를 방 번호별로 들고 있는다.
  const [messagesByRoom, setMessagesByRoom] = useState({});
  // 답변이 만들어지는 중인 채팅방의 진행 상황. 방 번호 → { text, activity }.
  const [streams, setStreams] = useState({});
  const [draftEngine, setDraftEngine] = useState(ENGINES[0].id);
  const [draftAccess, setDraftAccess] = useState(READ_ONLY);
  const [draftError, setDraftError] = useState(null);
  // 전체 허용은 설치한 사람이 서버에서 켜 둔 경우에만 고를 수 있다.
  const [fullAccessEnabled, setFullAccessEnabled] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const nextLocalId = useRef(1);

  const project = projects.find((item) => item.id === projectId) ?? null;
  const room = (roomsByProject[projectId] ?? []).find((item) => item.id === roomId) ?? null;

  useEffect(() => {
    getSettings()
      .then((settings) => setFullAccessEnabled(settings.fullAccessEnabled))
      .catch(() => {});
    listProjects()
      .then((loaded) => {
        setProjects(loaded);
        if (loaded.length > 0) newChat(loaded[0].id);
      })
      .catch(() => {});
  }, []);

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

  function expandProject(id) {
    setExpandedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    listRooms(id)
      .then((loaded) => setRoomsByProject((prev) => ({ ...prev, [id]: loaded })))
      .catch(() => {});
  }

  // 목록만 펼치거나 접는다. 보고 있는 채팅은 그대로 둔다.
  function toggleProject(id) {
    if (expandedIds.includes(id)) {
      setExpandedIds((prev) => prev.filter((item) => item !== id));
    } else {
      expandProject(id);
    }
  }

  function selectRoom(ownerId, id) {
    setProjectId(ownerId);
    setRoomId(id);
    setDraftError(null);
    setSidebarOpen(false);
  }

  function newChat(ownerId) {
    expandProject(ownerId);
    selectRoom(ownerId, null);
  }

  async function addProject({ name, path }) {
    const created = await createProject({ name, path });
    setProjects((prev) => [...prev, created]);
    newChat(created.id);
  }

  async function changeProjectName(id, name) {
    const updated = await renameProject(id, name);
    setProjects((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }

  async function removeProject(id) {
    await deleteProject(id);
    setProjects((prev) => prev.filter((item) => item.id !== id));
    setExpandedIds((prev) => prev.filter((item) => item !== id));
    setRoomsByProject(({ [id]: _, ...rest }) => rest);
    if (id === projectId) {
      setProjectId(null);
      setRoomId(null);
      setDraftError(null);
    }
  }

  async function changeRoomTitle(id, title) {
    const updated = await renameRoom(id, title);
    setRoomsByProject((prev) => ({
      ...prev,
      [updated.projectId]: (prev[updated.projectId] ?? []).map((item) =>
        item.id === id ? updated : item,
      ),
    }));
  }

  async function removeRoom(id) {
    await deleteRoom(id);
    setRoomsByProject((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([key, list]) => [key, list.filter((item) => item.id !== id)]),
      ),
    );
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
        setRoomsByProject((prev) => ({
          ...prev,
          [projectId]: [created, ...(prev[projectId] ?? [])],
        }));
        setMessagesByRoom((prev) => ({ ...prev, [created.id]: [] }));
        setRoomId(created.id);
        setDraftError(null);
      } catch (error) {
        setDraftError(errorText(error, "채팅방을 만들지 못했어요."));
        return false;
      }
    }

    appendMessage(id, localMessage("user", text));
    setStreams((prev) => ({ ...prev, [id]: { text: "", activity: null } }));

    function handleEvent(event) {
      if (event.type === "text") {
        setStreams((prev) => ({ ...prev, [id]: { ...prev[id], text: prev[id].text + event.text } }));
      } else if (event.type === "activity") {
        // 도구를 쓰기 시작하면 그 앞의 글은 중간 말이므로 지우고, 하는 일을 보여 준다.
        setStreams((prev) => ({ ...prev, [id]: { text: "", activity: event.text } }));
      } else {
        appendMessage(id, event.message);
      }
    }

    try {
      const finished = await streamMessage(id, text, handleEvent);
      if (!finished) {
        appendMessage(
          id,
          localMessage(
            "error",
            "연결이 끊겼어요. 답변은 서버에서 계속 만들어지니 잠시 뒤 새로고침해 보세요.",
          ),
        );
      }
    } catch (error) {
      appendMessage(id, localMessage("error", errorText(error, "응답을 받지 못했어요.")));
    } finally {
      setStreams(({ [id]: _, ...rest }) => rest);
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
        roomsByProject={roomsByProject}
        expandedIds={expandedIds}
        projectId={projectId}
        roomId={roomId}
        pendingRoomIds={Object.keys(streams).map(Number)}
        onToggleProject={toggleProject}
        onSelectRoom={selectRoom}
        onNewChat={newChat}
        onAddProject={addProject}
        onRenameProject={changeProjectName}
        onRemoveProject={removeProject}
        onRenameRoom={changeRoomTitle}
        onRemoveRoom={removeRoom}
        onLogout={onLogout}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <ChatPanel
        key={projectId ?? "none"}
        project={project}
        room={room}
        messages={room ? messagesByRoom[room.id] : null}
        stream={room ? (streams[room.id] ?? null) : null}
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
