import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FULL } from "../access.js";
import { errorText } from "../api/errors.js";
import { engineLabel } from "../engines.js";
import ConfirmDialog from "./ConfirmDialog.jsx";
import EngineIcon from "./EngineIcon.jsx";
import FolderPicker from "./FolderPicker.jsx";
import UnlockedIcon from "./UnlockedIcon.jsx";

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

function EditButton({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-6 shrink-0 place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
    >
      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.5 3.5l2 2M3 13l.6-2.8 7.4-7.4 2.2 2.2-7.4 7.4L3 13z" />
      </svg>
    </button>
  );
}

// 프로젝트 이름과 채팅방 이름을 그 자리에서 고치는 양식.
function NameForm({ initial, label, maxLength, onSubmit, onCancel }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const next = name.trim();
    if (!next || next === initial) return onCancel();
    setSaving(true);
    try {
      await onSubmit(next);
    } catch (failure) {
      setError(errorText(failure, "이름을 바꾸지 못했어요."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl bg-white/[0.04] p-2">
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onCancel()}
        aria-label={label}
        maxLength={maxLength}
        autoFocus
        className="w-full rounded-lg border border-white/10 bg-surface px-3 py-2 text-base text-zinc-100 outline-none focus:border-emerald-400/40 md:text-[13px]"
      />
      {error && <p className="px-1 text-[12px] text-rose-300">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-1.5 text-[13px] text-zinc-400 hover:bg-white/5"
        >
          취소
        </button>
        <button
          type="submit"
          disabled={!name.trim() || saving}
          className="rounded-lg bg-emerald-400/15 px-3 py-1.5 text-[13px] text-emerald-300 disabled:opacity-40"
        >
          저장
        </button>
      </div>
    </form>
  );
}

function RemoveButton({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-6 shrink-0 place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-rose-300"
    >
      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M4 4l8 8M12 4l-8 8" />
      </svg>
    </button>
  );
}

function ProjectForm({ onSubmit, onCancel }) {
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);

  function pickFolder(picked) {
    setPath(picked);
    // 이름을 아직 안 적었으면 폴더 이름으로 채운다.
    if (!name.trim()) setName(picked.split("/").filter(Boolean).pop() ?? "");
    setPicking(false);
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim(), path: path.trim() });
    } catch (failure) {
      setError(errorText(failure, "프로젝트를 추가하지 못했어요."));
      setSaving(false);
    }
  }

  useEffect(() => {
    // 폴더 선택 창이 떠 있을 때의 Escape는 그 창을 닫는 데 쓴다.
    if (picking) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [picking, onCancel]);

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-base px-3 py-2.5 text-base text-zinc-100 outline-none placeholder:text-zinc-400 focus:border-emerald-400/40 md:text-[13px]";

  // 사이드바 안에 그리면 사이드바 영역에 갇히므로 화면 전체(body)에 그린다.
  return createPortal(
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
    <form
      onSubmit={submit}
      role="dialog"
      aria-modal="true"
      aria-label="프로젝트 추가"
      onClick={(event) => event.stopPropagation()}
      className="w-full max-w-sm space-y-3 rounded-2xl border border-white/10 bg-surface p-5 font-sans text-sm text-zinc-200 shadow-2xl"
    >
      <h2 className="font-semibold text-zinc-100">프로젝트 추가</h2>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="이름"
        aria-label="프로젝트 이름"
        autoFocus
        className={inputClass}
      />
      <div className="flex gap-2">
        <input
          value={path}
          onChange={(event) => setPath(event.target.value)}
          placeholder="/폴더/절대/경로"
          aria-label="폴더 경로"
          spellCheck={false}
          autoCapitalize="off"
          className={`${inputClass} min-w-0 flex-1 font-mono`}
        />
        <button
          type="button"
          onClick={() => setPicking(true)}
          aria-label="폴더 찾아보기"
          title="폴더 찾아보기"
          className="grid w-11 shrink-0 place-items-center rounded-lg border border-white/10 text-zinc-300 hover:bg-white/5"
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
            <path d="M1.5 4.5a1 1 0 011-1h3.2l1.3 1.5h6.5a1 1 0 011 1v6a1 1 0 01-1 1h-11a1 1 0 01-1-1v-7.5z" />
          </svg>
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-400">
        서버가 떠 있는 컴퓨터의 폴더예요. 경로를 직접 적어도 됩니다.
      </p>
      {picking && <FolderPicker onSelect={pickFolder} onClose={() => setPicking(false)} />}
      {error && <p className="text-[12px] text-rose-300">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-2 text-[13px] text-zinc-300 hover:bg-white/5"
        >
          취소
        </button>
        <button
          type="submit"
          disabled={!name.trim() || !path.trim() || saving}
          className="rounded-lg bg-emerald-400/15 px-4 py-2 text-[13px] font-medium text-emerald-300 disabled:opacity-40"
        >
          추가
        </button>
      </div>
    </form>
    </div>,
    document.body,
  );
}

function ChatIcon({ selected }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`size-3.5 shrink-0 ${selected ? "text-emerald-300" : "text-zinc-400"}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d="M2.5 4a1.5 1.5 0 011.5-1.5h8A1.5 1.5 0 0113.5 4v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.5v-2.5a1.5 1.5 0 01-1.5-1.5V4z" />
    </svg>
  );
}

// 채팅방 줄 사이의 간격(space-y-0.5).
const ROW_GAP = 2;

function moved(list, from, to) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

// 채팅방을 끌어서 옮기는 손잡이. 손잡이를 잡았을 때만 끌리므로 목록 스크롤과 겹치지 않는다.
function DragHandle({ onStart, onMove, onEnd, onStep }) {
  return (
    <button
      type="button"
      data-drag-handle
      aria-label="순서 바꾸기"
      title="끌어서 순서 바꾸기"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        onStart(event.clientY);
      }}
      onPointerMove={(event) => onMove(event.clientY)}
      onPointerUp={() => onEnd(true)}
      onPointerCancel={() => onEnd(false)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        event.preventDefault();
        onStep(event.key === "ArrowUp" ? -1 : 1);
      }}
      className="grid size-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-zinc-100 active:cursor-grabbing"
    >
      <svg viewBox="0 0 16 16" className="size-3" fill="currentColor">
        <circle cx="5.5" cy="4" r="1.2" />
        <circle cx="10.5" cy="4" r="1.2" />
        <circle cx="5.5" cy="8" r="1.2" />
        <circle cx="10.5" cy="8" r="1.2" />
        <circle cx="5.5" cy="12" r="1.2" />
        <circle cx="10.5" cy="12" r="1.2" />
      </svg>
    </button>
  );
}

function RoomList({
  rooms,
  roomId,
  pendingRoomIds,
  onSelectRoom,
  onRenameRoom,
  onRemoveRoom,
  onReorder,
}) {
  const [renamingId, setRenamingId] = useState(null);
  // 끌고 있는 채팅방. from은 원래 자리, to는 지금 놓으면 갈 자리, dy는 움직인 거리(px).
  const [drag, setDrag] = useState(null);
  const listRef = useRef(null);

  function startDrag(index, y) {
    const row = listRef.current.querySelector(`[data-room-index="${index}"]`);
    setDrag({ from: index, to: index, dy: 0, startY: y, step: row.offsetHeight + ROW_GAP });
  }

  function moveDrag(y) {
    setDrag((prev) => {
      if (!prev) return prev;
      const dy = y - prev.startY;
      const to = Math.min(rooms.length - 1, Math.max(0, prev.from + Math.round(dy / prev.step)));
      return { ...prev, dy, to };
    });
  }

  function endDrag(commit) {
    if (drag && commit && drag.to !== drag.from) {
      onReorder(moved(rooms, drag.from, drag.to).map((room) => room.id));
    }
    setDrag(null);
  }

  // 키보드로는 손잡이에서 위아래 화살표로 한 칸씩 옮긴다.
  function step(index, direction) {
    const to = index + direction;
    if (to < 0 || to >= rooms.length) return;
    onReorder(moved(rooms, index, to).map((room) => room.id));
  }

  // 끄는 동안 각 줄이 있어야 할 자리. 끌리는 줄은 손가락을 따라가고, 사이의 줄은 한 칸씩 비킨다.
  function rowStyle(index) {
    if (!drag) return undefined;
    if (index === drag.from) return { transform: `translateY(${drag.dy}px)` };
    if (drag.from < drag.to && index > drag.from && index <= drag.to) {
      return { transform: `translateY(${-drag.step}px)` };
    }
    if (drag.from > drag.to && index >= drag.to && index < drag.from) {
      return { transform: `translateY(${drag.step}px)` };
    }
    return undefined;
  }

  return (
    <div ref={listRef} className="space-y-0.5 border-t border-white/5 p-1.5">
      {rooms.length === 0 && (
        <p className="px-2.5 py-1.5 text-[13px] text-zinc-400">아직 채팅이 없어요.</p>
      )}
      {rooms.map((room, index) => {
        const selected = room.id === roomId;
        const dragging = drag?.from === index;
        if (room.id === renamingId) {
          return (
            <NameForm
              key={room.id}
              initial={room.title}
              label="채팅방 이름"
              maxLength={200}
              onSubmit={async (title) => {
                await onRenameRoom(room.id, title);
                setRenamingId(null);
              }}
              onCancel={() => setRenamingId(null)}
            />
          );
        }
        return (
          // 버튼은 마우스를 올리면 나온다. 마우스가 없는 기기(폰)에서는 보고 있는 채팅방에만 나온다.
          <div
            key={room.id}
            data-room-index={index}
            style={rowStyle(index)}
            className={`group flex items-center rounded-lg pr-1 ${
              dragging
                ? "relative z-10 bg-surface text-zinc-100 shadow-lg shadow-black/40 ring-1 ring-white/10"
                : selected
                  ? "bg-white/[0.08] text-zinc-100"
                  : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200"
            } ${drag && !dragging ? "transition-transform duration-150" : ""}`}
          >
            <button
              type="button"
              onClick={() => onSelectRoom(room.id)}
              aria-current={selected ? "true" : undefined}
              className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-[13px]"
            >
              <ChatIcon selected={selected} />
              <span className="min-w-0 flex-1 truncate">{room.title}</span>
              {pendingRoomIds.includes(room.id) && (
                <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
              )}
              {/* 전체 허용인 채팅방에만 열린 자물쇠를 붙인다. 로고는 본래 색 그대로 둔다. */}
              {room.access === FULL && <UnlockedIcon />}
              <span
                className="grid size-5 shrink-0 place-items-center"
                title={`${engineLabel(room.engine)} · ${room.access === FULL ? "전체 허용" : "읽기 전용"}`}
              >
                <EngineIcon engine={room.engine} className="size-3.5" />
              </span>
            </button>
            <div
              className={`shrink-0 items-center group-hover:flex group-has-focus-visible:flex ${
                dragging ? "flex" : "hidden"
              } ${selected ? "[@media(hover:none)]:flex" : ""}`}
            >
              {rooms.length > 1 && (
                <DragHandle
                  onStart={(y) => startDrag(index, y)}
                  onMove={moveDrag}
                  onEnd={endDrag}
                  onStep={(direction) => step(index, direction)}
                />
              )}
              <EditButton label="채팅방 이름 바꾸기" onClick={() => setRenamingId(room.id)} />
              <RemoveButton label="채팅방 삭제" onClick={() => onRemoveRoom(room)} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const DEFAULT_WIDTH = 288;
const MIN_WIDTH = 220;
const MAX_WIDTH = 560;
const WIDTH_KEY = "ops.sidebarWidth";

function clampWidth(value) {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, value));
}

function savedWidth() {
  try {
    const value = Number(localStorage.getItem(WIDTH_KEY));
    return value ? clampWidth(value) : DEFAULT_WIDTH;
  } catch {
    return DEFAULT_WIDTH;
  }
}

// 사이드바 오른쪽 끝의 손잡이. 끌면 폭이 바뀌고, 두 번 누르면 기본 폭으로 돌아간다.
// 데스크톱 화면에서만 보인다.
function ResizeHandle({ onResize, onReset }) {
  const [dragging, setDragging] = useState(false);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="사이드바 폭 조절"
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={(event) => dragging && onResize(event.clientX)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      onDoubleClick={onReset}
      className={`absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize touch-none transition-colors md:block ${
        dragging ? "bg-emerald-400/30" : "hover:bg-white/10"
      }`}
    />
  );
}

export default function Sidebar({
  projects,
  roomsByProject,
  expandedIds,
  projectId,
  roomId,
  pendingRoomIds,
  onToggleProject,
  onSelectRoom,
  onNewChat,
  onAddProject,
  onRenameProject,
  onRemoveProject,
  onRenameRoom,
  onRemoveRoom,
  onReorderRooms,
  onLogout,
  open,
  onClose,
}) {
  const [adding, setAdding] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  // 삭제하기 전에 한 번 더 물어볼 내용. { title, message, action }
  const [confirming, setConfirming] = useState(null);
  const [width, setWidth] = useState(savedWidth);

  useEffect(() => {
    try {
      localStorage.setItem(WIDTH_KEY, String(width));
    } catch {
      // 저장하지 못해도 이번 화면에서는 폭이 그대로 적용된다.
    }
  }, [width]);

  async function addProject(values) {
    await onAddProject(values);
    setAdding(false);
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        style={{ "--sidebar-width": `${width}px` }}
        className={`fixed inset-y-0 left-0 z-30 flex w-72 shrink-0 flex-col border-r border-white/5 bg-base transition-transform duration-200 md:relative md:w-(--sidebar-width) md:translate-x-0 md:bg-base/60 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <ResizeHandle
          onResize={(x) => setWidth(clampWidth(x))}
          onReset={() => setWidth(DEFAULT_WIDTH)}
        />
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-300 to-emerald-500 font-mono text-xs font-bold text-zinc-950">
            {">_"}
          </div>
          <span className="font-semibold tracking-tight text-zinc-100">Ops Agent</span>
          <button
            type="button"
            onClick={onLogout}
            aria-label="로그아웃"
            title="로그아웃"
            className="ml-auto grid size-7 place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
          >
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2.5H3.5a1 1 0 00-1 1v9a1 1 0 001 1H6M10.5 11l3-3-3-3M13.5 8H6" />
            </svg>
          </button>
        </div>

        <div className="flex items-center justify-between px-5 pb-2">
          <span className="text-xs font-medium text-zinc-400">프로젝트</span>
          <button
            type="button"
            onClick={() => setAdding(true)}
            aria-label="프로젝트 추가"
            title="프로젝트 추가"
            className="grid size-6 place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
          >
            <PlusIcon />
          </button>
        </div>

        {adding && <ProjectForm onSubmit={addProject} onCancel={() => setAdding(false)} />}

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
          {projects.length === 0 && !adding && (
            <p className="px-2 py-3 text-[13px] leading-relaxed text-zinc-400">
              아직 프로젝트가 없어요. 위의 + 버튼으로 조사할 폴더를 추가하세요.
            </p>
          )}
          {projects.map((project) => {
            // selected는 지금 보고 있는 채팅의 프로젝트, expanded는 목록을 펼친 프로젝트다.
            const selected = project.id === projectId;
            const expanded = expandedIds.includes(project.id);
            const rooms = roomsByProject[project.id];
            const drafting = selected && roomId === null;
            return (
              // 프로젝트 하나가 상자 하나다. 펼치면 그 안에 채팅방들이 들어간다.
              <div
                key={project.id}
                className={`rounded-xl border border-white/10 transition-colors ${
                  expanded ? "bg-white/[0.025]" : ""
                }`}
              >
                {renamingId === project.id ? (
                  <NameForm
                    initial={project.name}
                    label="프로젝트 이름"
                    maxLength={100}
                    onSubmit={async (name) => {
                      await onRenameProject(project.id, name);
                      setRenamingId(null);
                    }}
                    onCancel={() => setRenamingId(null)}
                  />
                ) : (
                <div className="group flex items-center gap-0.5 rounded-xl pr-1.5 transition-colors hover:bg-white/[0.04]">
                  <button
                    type="button"
                    onClick={() => onToggleProject(project.id)}
                    aria-expanded={expanded}
                    className="flex min-w-0 flex-1 items-center gap-2.5 py-2.5 pr-1 pl-2 text-left"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      className={`size-3 shrink-0 text-zinc-400 transition-transform ${
                        expanded ? "rotate-90" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M6 3.5L10.5 8 6 12.5" />
                    </svg>
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg font-mono text-xs uppercase ${
                        selected ? "bg-emerald-400/15 text-emerald-300" : "bg-white/5 text-zinc-400"
                      }`}
                    >
                      {project.name.slice(0, 1)}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block truncate font-semibold ${
                          selected ? "text-zinc-100" : "text-zinc-300"
                        }`}
                      >
                        {project.name}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-zinc-400">
                        {project.path}
                      </span>
                    </span>
                  </button>
                  {/* 마우스를 올리면 나온다. 마우스가 없는 기기(폰)에서는 펼친 프로젝트에 나온다. */}
                  <div
                    className={`hidden shrink-0 items-center group-hover:flex group-has-focus-visible:flex ${
                      expanded ? "[@media(hover:none)]:flex" : ""
                    }`}
                  >
                    <EditButton label="이름 바꾸기" onClick={() => setRenamingId(project.id)} />
                    <RemoveButton
                      label="프로젝트 삭제"
                      onClick={() =>
                        setConfirming({
                          title: "프로젝트를 삭제할까요?",
                          message: `"${project.name}" 프로젝트와 그 채팅 기록이 삭제돼요. 폴더는 지워지지 않아요.`,
                          action: () => onRemoveProject(project.id),
                        })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onNewChat(project.id)}
                    aria-label="새 채팅"
                    title="새 채팅"
                    aria-current={drafting ? "true" : undefined}
                    className={`grid size-7 shrink-0 place-items-center rounded-md transition-colors ${
                      drafting
                        ? "bg-emerald-400/15 text-emerald-300"
                        : "text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
                    }`}
                  >
                    <PlusIcon />
                  </button>
                </div>
                )}
                {expanded && rooms && (
                  <RoomList
                    rooms={rooms}
                    roomId={selected ? roomId : undefined}
                    pendingRoomIds={pendingRoomIds}
                    onSelectRoom={(id) => onSelectRoom(project.id, id)}
                    onRenameRoom={onRenameRoom}
                    onReorder={(roomIds) => onReorderRooms(project.id, roomIds)}
                    onRemoveRoom={(room) =>
                      setConfirming({
                        title: "채팅방을 삭제할까요?",
                        message: `"${room.title}" 채팅방과 대화 기록이 삭제돼요.`,
                        action: () => onRemoveRoom(room.id),
                      })
                    }
                  />
                )}
              </div>
            );
          })}
        </nav>
      </aside>
      {confirming && (
        <ConfirmDialog
          title={confirming.title}
          message={confirming.message}
          onConfirm={() => {
            confirming.action();
            setConfirming(null);
          }}
          onCancel={() => setConfirming(null)}
        />
      )}
    </>
  );
}
