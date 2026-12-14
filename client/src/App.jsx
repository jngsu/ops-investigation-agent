import { useEffect, useRef, useState } from "react";
import { READ_ONLY } from "./access.js";
import { errorText } from "./api/errors.js";
import { createProject, deleteProject, listProjects, renameProject } from "./api/projects.js";
import {
  createRoom,
  deleteRoom,
  isRoomRunning,
  listMessages,
  listRooms,
  renameRoom,
  saveRoomOrder,
  stopRoom,
  streamMessage,
} from "./api/rooms.js";
import { getSettings } from "./api/settings.js";
import ChatPanel from "./components/ChatPanel.jsx";
import Sidebar from "./components/Sidebar.jsx";
import { ENGINES } from "./engines.js";

const TITLE_LENGTH = 40;
const RECOVER_INTERVAL_MS = 3000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
  // 이 화면이 답변을 받고 있거나 기다리고 있는 채팅방 번호들.
  const busyRooms = useRef(new Set());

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
      .then((loaded) => {
        setMessagesByRoom((prev) => ({ [roomId]: loaded, ...prev }));
        // 새로고침했거나 다른 기기에서 보낸 질문의 답변이 아직 만들어지는 중이면 기다린다.
        return isRoomRunning(roomId);
      })
      .then((running) => running && recover(roomId))
      .catch(() => {});
  }, [roomId, messagesByRoom]);

  // 폰에서 화면을 오른쪽으로 밀면 프로젝트 목록이 열리고, 왼쪽으로 밀면 닫힌다.
  useEffect(() => {
    const MIN_DISTANCE = 70;
    let start = null;

    function onTouchStart(event) {
      // 옆으로 스크롤되는 곳(코드, 표), 입력칸, 떠 있는 창에서 시작한 동작은 건드리지 않는다.
      const skip = event.target.closest?.(
        "pre, .markdown-table, input, textarea, [data-drag-handle], [role='dialog'], [role='alertdialog']",
      );
      const touch = event.touches[0];
      start = event.touches.length === 1 && !skip ? { x: touch.clientX, y: touch.clientY } : null;
    }

    function onTouchEnd(event) {
      if (!start) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      start = null;
      // 충분히 길고, 위아래보다 옆으로 훨씬 많이 움직였을 때만 받는다.
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dy) > Math.abs(dx) / 2) return;
      // 사이드바가 항상 보이는 넓은 화면에서는 쓰지 않는다.
      if (!window.matchMedia("(max-width: 767px)").matches) return;
      setSidebarOpen(dx > 0);
    }

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  function appendMessage(id, message) {
    setMessagesByRoom((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), message] }));
  }

  function localMessage(role, text, images = []) {
    return { id: `local-${nextLocalId.current++}`, role, text, images };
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

  // 화면의 순서를 먼저 바꾸고 저장한다. 저장하지 못했으면 서버의 순서로 되돌린다.
  function reorderRooms(ownerId, roomIds) {
    setRoomsByProject((prev) => {
      const byId = new Map((prev[ownerId] ?? []).map((item) => [item.id, item]));
      return { ...prev, [ownerId]: roomIds.map((id) => byId.get(id)).filter(Boolean) };
    });
    saveRoomOrder(ownerId, roomIds).catch(() =>
      listRooms(ownerId)
        .then((loaded) => setRoomsByProject((prev) => ({ ...prev, [ownerId]: loaded })))
        .catch(() => {}),
    );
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

  // 답변을 받던 연결이 끊겼을 때 쓴다. 답변은 서버에서 계속 만들어지므로, 끝날 때까지
  // 기다렸다가 저장된 대화를 다시 불러온다.
  async function recover(id) {
    if (busyRooms.current.has(id)) return;
    busyRooms.current.add(id);
    setStreams((prev) => ({ ...prev, [id]: { text: "", activity: null, waiting: true } }));
    try {
      for (;;) {
        try {
          if (!(await isRoomRunning(id))) break;
        } catch (error) {
          // 서버가 오류로 답했으면(채팅방 삭제, 로그아웃) 그만둔다. 응답이 없으면 다시 시도한다.
          if (error.response) return;
        }
        await sleep(RECOVER_INTERVAL_MS);
      }
      const loaded = await listMessages(id);
      setMessagesByRoom((prev) => ({ ...prev, [id]: loaded }));
    } catch {
      appendMessage(id, localMessage("error", "답변을 불러오지 못했어요. 새로고침해 보세요."));
    } finally {
      busyRooms.current.delete(id);
      setStreams(({ [id]: _, ...rest }) => rest);
    }
  }

  function stop(id) {
    stopRoom(id).catch(() => {});
  }

  // images는 붙인 이미지의 data URL 목록이다.
  async function send(text, images = []) {
    let id = roomId;

    if (id === null) {
      // 엔진과 권한은 채팅방을 만들 때 정해지고 이후에는 바꾸지 않는다. 세션이 엔진마다 따로다.
      try {
        const created = await createRoom(projectId, {
          title: text.slice(0, TITLE_LENGTH) || "이미지",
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

    appendMessage(id, localMessage("user", text, images));
    busyRooms.current.add(id);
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

    let lost = false;
    try {
      lost = !(await streamMessage(id, text, images, handleEvent));
    } catch (error) {
      if (error.rejected) {
        appendMessage(id, localMessage("error", errorText(error, "응답을 받지 못했어요.")));
      } else {
        lost = true;
      }
    }
    busyRooms.current.delete(id);
    if (lost) {
      // 연결만 끊긴 것이다. 답변이 끝나면 저장된 대화를 불러온다.
      await recover(id);
    } else {
      setStreams(({ [id]: _, ...rest }) => rest);
    }
    return true;
  }

  return (
    <div className="relative flex h-dvh overflow-hidden bg-base font-sans text-sm text-zinc-200 antialiased">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-48 h-96 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.07),transparent_70%)]"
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
        onReorderRooms={reorderRooms}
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
        onStop={() => room && stop(room.id)}
        onOpenSidebar={() => setSidebarOpen(true)}
      />
    </div>
  );
}
