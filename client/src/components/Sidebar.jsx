import { useEffect, useState } from "react";
import { FULL } from "../access.js";
import { errorText } from "../api/errors.js";
import { engineLabel } from "../engines.js";
import ConfirmDialog from "./ConfirmDialog.jsx";
import FolderPicker from "./FolderPicker.jsx";
import StatusPanel from "./StatusPanel.jsx";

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
        className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-base text-zinc-100 outline-none focus:border-emerald-400/40 md:text-[13px]"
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

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-base text-zinc-100 outline-none placeholder:text-zinc-400 focus:border-emerald-400/40 md:text-[13px]";

  return (
    <form onSubmit={submit} className="mx-3 mb-3 space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="이름"
        aria-label="프로젝트 이름"
        autoFocus
        className={inputClass}
      />
      <input
        value={path}
        onChange={(event) => setPath(event.target.value)}
        placeholder="/폴더/절대/경로"
        aria-label="폴더 경로"
        spellCheck={false}
        autoCapitalize="off"
        className={`${inputClass} font-mono`}
      />
      <button
        type="button"
        onClick={() => setPicking(true)}
        className="w-full rounded-lg border border-white/10 px-3 py-2 text-[13px] text-zinc-300 hover:bg-white/5"
      >
        폴더 찾아보기
      </button>
      <p className="text-[11px] leading-relaxed text-zinc-400">
        서버가 떠 있는 컴퓨터의 폴더예요. 경로를 직접 적어도 됩니다.
      </p>
      {picking && <FolderPicker onSelect={pickFolder} onClose={() => setPicking(false)} />}
      {error && <p className="text-[12px] text-rose-300">{error}</p>}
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
          disabled={!name.trim() || !path.trim() || saving}
          className="rounded-lg bg-emerald-400/15 px-3 py-1.5 text-[13px] text-emerald-300 disabled:opacity-40"
        >
          추가
        </button>
      </div>
    </form>
  );
}

function RoomList({ rooms, roomId, pendingRoomIds, onSelectRoom, onRenameRoom, onRemoveRoom }) {
  const [renamingId, setRenamingId] = useState(null);

  return (
    <div className="mt-1 mb-2 ml-[1.625rem] space-y-0.5 border-l border-white/10 pl-3">
      {rooms.length === 0 && (
        <p className="px-2.5 py-2 text-[13px] text-zinc-400">아직 채팅이 없어요.</p>
      )}
      {rooms.map((room) => {
        const selected = room.id === roomId;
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
          // 버튼은 마우스를 올리면 나온다. 마우스가 없는 기기에서는 보고 있는 채팅방에만 나온다.
          <div
            key={room.id}
            className={`group flex items-center rounded-lg pr-1 transition-colors ${
              selected
                ? "bg-white/[0.07] text-zinc-100"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectRoom(room.id)}
              aria-current={selected ? "true" : undefined}
              className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left text-[13px]"
            >
              <span className="min-w-0 flex-1 truncate">{room.title}</span>
              {pendingRoomIds.includes(room.id) && (
                <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
              )}
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                  room.access === FULL ? "bg-amber-400/10 text-amber-300" : "bg-white/5 text-zinc-400"
                }`}
                title={room.access === FULL ? "전체 허용" : "읽기 전용"}
              >
                {engineLabel(room.engine)}
              </span>
            </button>
            <div
              className={`shrink-0 items-center group-hover:flex group-focus-within:flex ${
                selected ? "flex" : "hidden"
              }`}
            >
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
        className={`fixed inset-y-0 left-0 z-30 flex w-72 shrink-0 flex-col border-r border-white/5 bg-zinc-950 transition-transform duration-200 md:relative md:w-(--sidebar-width) md:translate-x-0 md:bg-zinc-950/60 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <ResizeHandle
          onResize={(x) => setWidth(clampWidth(x))}
          onReset={() => setWidth(DEFAULT_WIDTH)}
        />
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 font-mono text-xs font-bold text-zinc-950">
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

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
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
              <div key={project.id}>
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
                <div
                  className={`flex items-center gap-1 rounded-xl pr-1.5 transition-colors ${
                    selected ? "bg-white/[0.04]" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleProject(project.id)}
                    aria-expanded={expanded}
                    className="flex min-w-0 flex-1 items-center gap-3 px-2.5 py-2.5 text-left"
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg font-mono text-xs uppercase ${
                        selected ? "bg-emerald-400/15 text-emerald-300" : "bg-white/5 text-zinc-400"
                      }`}
                    >
                      {project.name.slice(0, 1)}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block truncate font-medium ${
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
                  {expanded && (
                    <EditButton label="이름 바꾸기" onClick={() => setRenamingId(project.id)} />
                  )}
                  {expanded && (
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
                  )}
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

        <StatusPanel />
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
