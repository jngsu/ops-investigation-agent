import { useEffect, useState } from "react";
import { errorText } from "../api/errors.js";
import { getHealth } from "../api/health.js";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { checkHosts, createHost, deleteHost, listHostSuggestions } from "../api/hosts.js";

const CHECK_INTERVAL_MS = 30_000;

const DOT = {
  green: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]",
  yellow: "bg-amber-400",
  red: "bg-rose-400",
  gray: "bg-zinc-500",
};

// 서버의 HostState 값마다 보여 줄 색, 짧은 말, 해결 방법.
const HOST_STATES = {
  connected: { color: "green", label: "연결됨" },
  auth_required: {
    color: "yellow",
    label: "인증 필요",
    help: (target) => [
      "서버는 응답하지만 키 인증이 거부됐어요.",
      "앱 서버가 떠 있는 컴퓨터의 터미널에서 ssh-add 로 키를 등록하세요.",
      `비밀번호로만 접속하던 서버라면 ssh-copy-id ${target} 로 키를 먼저 올려야 해요.`,
      "키를 등록한 그 터미널에서 앱 서버를 다시 띄워야 반영될 수 있어요.",
    ],
  },
  unknown_host: {
    color: "yellow",
    label: "처음 접속",
    help: (target) => [
      "이 컴퓨터에서 한 번도 접속한 적 없는 서버예요.",
      `터미널에서 ssh ${target} 로 한 번 접속해 호스트 키를 수락하세요.`,
    ],
  },
  host_key_changed: {
    color: "red",
    label: "호스트 키 변경",
    help: () => [
      "서버의 호스트 키가 이전에 수락한 것과 달라요.",
      "서버를 다시 설치한 것이 아니라면 접속하지 말고 원인을 먼저 확인하세요.",
      "다시 설치한 것이 맞다면 ssh-keygen -R 로 예전 키를 지운 뒤 다시 접속하세요.",
    ],
  },
  unreachable: {
    color: "red",
    label: "연결 안 됨",
    help: () => ["서버에 닿지 않아요. 주소, 네트워크(VPN, Tailscale), 서버 전원을 확인하세요."],
  },
};

// 한 줄의 칸 배치: 점 | 이름 | 상태 | 삭제 버튼 자리. 모든 줄이 같은 칸을 써서 세로로 줄이 맞는다.
function StatusRow({ color, name, label, mono, onClick, expanded, onRemove }) {
  const Tag = onClick ? "button" : "div";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_1.5rem] items-center gap-1">
      <Tag
        type={onClick ? "button" : undefined}
        onClick={onClick}
        aria-expanded={onClick ? expanded : undefined}
        className={`grid h-8 grid-cols-[0.375rem_minmax(0,1fr)_4.5rem] items-center gap-2 rounded-md px-2 text-left text-xs ${
          onClick ? "hover:bg-white/5" : ""
        }`}
      >
        <span className={`size-1.5 rounded-full ${DOT[color]}`} />
        <span className={`truncate text-zinc-300 ${mono ? "font-mono" : ""}`}>{name}</span>
        <span className="truncate text-right text-zinc-400">{label}</span>
      </Tag>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${name} 삭제`}
          title="삭제"
          className="grid size-6 place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-rose-300"
        >
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      )}
    </div>
  );
}

function AppServerRow() {
  const [up, setUp] = useState(null);

  useEffect(() => {
    let cancelled = false;
    function check() {
      getHealth()
        .then(() => !cancelled && setUp(true))
        .catch(() => !cancelled && setUp(false));
    }
    check();
    const timer = setInterval(check, CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  if (up === null) return <StatusRow color="gray" name="앱 서버" label="확인 중" />;
  return up ? (
    <StatusRow color="green" name="앱 서버" label="연결됨" />
  ) : (
    <StatusRow color="red" name="앱 서버" label="연결 안 됨" />
  );
}

function HostForm({ registered, onSubmit, onCancel }) {
  const [target, setTarget] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  // 서버 컴퓨터의 SSH 설정에서 찾은 이름 중 아직 등록하지 않은 것을 고를 수 있게 보여 준다.
  useEffect(() => {
    listHostSuggestions()
      .then(setSuggestions)
      .catch(() => {});
  }, []);

  const choices = suggestions.filter((name) => !registered.includes(name));

  async function add(value) {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(value);
      setTarget("");
      setSaving(false);
    } catch (failure) {
      setError(errorText(failure, "추가하지 못했어요. user@host 또는 host:포트 형식으로 적어 주세요."));
      setSaving(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    add(target.trim());
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-3">
      {choices.length > 0 && (
        <div>
          <p className="pb-1.5 text-[11px] text-zinc-400">SSH 설정에서 찾은 서버</p>
          <div className="grid grid-cols-2 gap-1.5">
            {choices.map((name) => (
              <button
                key={name}
                type="button"
                disabled={saving}
                onClick={() => add(name)}
                title={name}
                className="truncate rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-left font-mono text-[12px] text-zinc-200 hover:border-emerald-400/40 hover:bg-emerald-400/5 disabled:opacity-40"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
      <input
        value={target}
        onChange={(event) => setTarget(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onCancel()}
        placeholder={choices.length > 0 ? "직접 입력: user@host" : "user@host"}
        aria-label="SSH 대상"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 font-mono text-base text-zinc-100 outline-none placeholder:text-zinc-400 focus:border-emerald-400/40 md:text-[13px]"
      />
      <p className="text-[11px] leading-relaxed text-zinc-400">
        터미널에서 ssh 뒤에 적는 그대로 적어요. 포트는 host:2222 처럼 붙입니다.
      </p>
      {error && <p className="text-[12px] text-rose-300">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-1.5 text-[13px] text-zinc-400 hover:bg-white/5"
        >
          닫기
        </button>
        <button
          type="submit"
          disabled={!target.trim() || saving}
          className="rounded-lg bg-emerald-400/15 px-3 py-1.5 text-[13px] text-emerald-300 disabled:opacity-40"
        >
          추가
        </button>
      </div>
    </form>
  );
}

function HostRow({ host, expanded, onToggle, onRemove }) {
  const state = HOST_STATES[host.state] ?? HOST_STATES.unreachable;

  return (
    <div>
      <StatusRow
        color={state.color}
        name={host.target}
        label={state.label}
        mono
        onClick={onToggle}
        expanded={expanded}
        onRemove={onRemove}
      />
      {expanded && (
        <div className="mt-1 mb-2 space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-[12px] leading-relaxed text-zinc-300">
          {state.help?.(host.target).map((line) => (
            <p key={line}>{line}</p>
          ))}
          {host.detail && (
            <p className="break-words font-mono text-[11px] text-zinc-400">{host.detail}</p>
          )}
          {!state.help && !host.detail && <p>정상적으로 접속돼요.</p>}
        </div>
      )}
    </div>
  );
}

// 사이드바 맨 아래의 연결 상태. 앱 서버와, 등록한 SSH 대상을 주기적으로 확인한다.
// 접속 가능 여부는 이 컴퓨터와 그 서버 사이의 일이라 프로젝트 선택과 무관하게 항상 보인다.
export default function StatusPanel() {
  const [hosts, setHosts] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  // 삭제하기 전에 한 번 더 물어볼 대상.
  const [removing, setRemoving] = useState(null);

  useEffect(() => {
    let cancelled = false;
    function check() {
      checkHosts()
        .then((loaded) => !cancelled && setHosts(loaded))
        .catch(() => {});
    }
    check();
    const timer = setInterval(check, CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refreshKey]);

  async function addHost(target) {
    const created = await createHost(target);
    // 접속 결과가 오기 전까지는 회색 "확인 중"으로 보여 준다.
    // 여러 개를 이어서 고를 수 있게 추가 양식은 닫지 않는다.
    setHosts((prev) => [...(prev ?? []), { ...created, state: null, detail: "" }]);
    setRefreshKey((key) => key + 1);
  }

  async function removeHost(id) {
    setRemoving(null);
    await deleteHost(id);
    setHosts((prev) => prev.filter((host) => host.id !== id));
    setExpandedId(null);
  }

  return (
    <div className="max-h-[45dvh] space-y-0.5 overflow-y-auto border-t border-white/5 px-3 py-3">
      <AppServerRow />

      <div className="grid grid-cols-[minmax(0,1fr)_1.5rem] items-center gap-1 pt-2 pb-1">
        <span className="px-2 text-[11px] font-medium text-zinc-400">원격 서버 (SSH)</span>
        <button
          type="button"
          onClick={() => setAdding(true)}
          aria-label="원격 서버 추가"
          title="원격 서버 추가"
          className="grid size-6 place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
        >
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M8 3v10M3 8h10" />
          </svg>
        </button>
      </div>

      {hosts?.map((host) =>
        host.state === null ? (
          <StatusRow
            key={host.id}
            color="gray"
            name={host.target}
            label="확인 중"
            mono
            onRemove={() => setRemoving(host)}
          />
        ) : (
          <HostRow
            key={host.id}
            host={host}
            expanded={expandedId === host.id}
            onToggle={() => setExpandedId(expandedId === host.id ? null : host.id)}
            onRemove={() => setRemoving(host)}
          />
        ),
      )}
      {hosts?.length === 0 && !adding && (
        <p className="px-2 py-1 text-[11px] leading-relaxed text-zinc-400">
          등록한 서버가 없어요. + 로 추가하면 접속 가능 여부를 계속 확인해요.
        </p>
      )}
      {adding && (
        <HostForm
          registered={(hosts ?? []).map((host) => host.target)}
          onSubmit={addHost}
          onCancel={() => setAdding(false)}
        />
      )}

      {removing && (
        <ConfirmDialog
          title="원격 서버를 목록에서 삭제할까요?"
          message={removing.target}
          onConfirm={() => removeHost(removing.id)}
          onCancel={() => setRemoving(null)}
        />
      )}
    </div>
  );
}
