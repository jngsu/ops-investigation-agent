import { useEffect, useRef, useState } from "react";
import { ACCESS_LEVELS, FULL } from "../access.js";
import { ENGINES, engineLabel } from "../engines.js";
import CopyButton from "./CopyButton.jsx";
import EngineIcon from "./EngineIcon.jsx";
import Markdown from "./Markdown.jsx";
import UnlockedIcon from "./UnlockedIcon.jsx";

const SUGGESTIONS = [
  "최근 에러 로그의 원인을 찾아 줘",
  "어제 배포 이후 달라진 점을 정리해 줘",
  "이 서비스의 요청 흐름을 설명해 줘",
];

const MAX_INPUT_HEIGHT = 200;

function Message({ message }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md border border-emerald-400/20 bg-emerald-400/15 px-4 py-2.5 leading-relaxed text-emerald-50">
          {message.text}
        </div>
      </div>
    );
  }

  if (message.role === "error") {
    return (
      <div className="whitespace-pre-wrap break-words rounded-xl border border-rose-400/20 bg-rose-400/5 px-4 py-2.5 text-rose-300">
        {message.text}
      </div>
    );
  }

  return (
    <div>
      <Markdown>{message.text}</Markdown>
      <CopyButton label="답변 복사" getText={() => message.text} className="mt-1 -ml-1.5" />
    </div>
  );
}

// 답변이 만들어지는 동안 보이는 자리. AI가 하는 일과, 지금까지 쓴 글을 보여 준다.
function StreamingReply({ stream, engine }) {
  return (
    <div role="status" className="space-y-2">
      {stream.text && <Markdown>{stream.text}</Markdown>}
      <div className="flex items-center gap-2 text-zinc-400">
        <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
        {stream.waiting ? (
          "답변을 만드는 중이에요. 끝나면 불러올게요…"
        ) : stream.activity ? (
          <span className="min-w-0 truncate font-mono text-[12px]">{stream.activity}</span>
        ) : (
          `${engineLabel(engine)}가 ${stream.text ? "답변을 쓰는 중…" : "조사하는 중…"}`
        )}
      </div>
    </div>
  );
}

function Picker({ label, options, value, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1"
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={option.disabled}
            onClick={() => onChange(option.id)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              selected ? "bg-white/10 text-zinc-100" : "text-zinc-400 enabled:hover:text-zinc-300"
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function FullAccessBadge() {
  return (
    <span className="flex shrink-0 items-center gap-1 rounded-md border border-rose-400/25 bg-rose-400/10 px-2 py-0.5 text-[11px] text-rose-300">
      <UnlockedIcon className="size-2.5" />
      전체 허용
    </span>
  );
}

export default function ChatPanel({
  project,
  room,
  messages,
  stream,
  draftEngine,
  onDraftEngineChange,
  draftAccess,
  onDraftAccessChange,
  draftError,
  fullAccessEnabled,
  onSend,
  onStop,
  onOpenSidebar,
}) {
  const [input, setInput] = useState("");
  const inputRef = useRef(null);
  const bottomRef = useRef(null);

  const engine = room?.engine ?? draftEngine;
  const pending = stream !== null;
  const access = room?.access ?? draftAccess;
  const accessOptions = ACCESS_LEVELS.map((level) => ({
    ...level,
    disabled: level.id === FULL && !fullAccessEnabled,
  }));

  // 입력한 줄 수에 맞춰 입력창 높이를 늘린다.
  useEffect(() => {
    const element = inputRef.current;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [input]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [room?.id, messages?.length, stream?.text, stream?.activity]);

  async function send() {
    const text = input.trim();
    if (!text || pending || !project) return;
    setInput("");
    // 채팅방을 만들지 못했으면 쓴 글을 되돌려 놓는다.
    if (!(await onSend(text))) setInput(text);
  }

  function handleKeyDown(event) {
    // 한글 조합 중의 Enter는 글자 확정이므로 전송하지 않는다.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    // 폰 키보드에는 Shift + Enter가 없다. 터치 기기에서는 Enter를 줄바꿈으로 두고 버튼으로 보낸다.
    if (window.matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    send();
  }

  function useSuggestion(text) {
    setInput(text);
    inputRef.current.focus();
  }

  return (
    <main className="relative flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-white/5 px-4 py-3 md:px-6">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="프로젝트 목록 열기"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-white/5 md:hidden"
        >
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M3 6h14M3 10h14M3 14h14" />
          </svg>
        </button>
        {project ? (
          <>
            <span className="shrink-0 font-semibold tracking-tight text-zinc-100">
              {project.name}
            </span>
            <span className="min-w-0 truncate rounded-md bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              {project.path}
            </span>
          </>
        ) : (
          <span className="text-zinc-400">프로젝트 없음</span>
        )}
        {room && (
          <span className="ml-auto flex shrink-0 items-center gap-1.5">
            {access === FULL && <FullAccessBadge />}
            <span className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300">
              <EngineIcon engine={engine} className="size-3" />
              {engineLabel(engine)}
            </span>
          </span>
        )}
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col px-4 py-6 md:px-6">
          {!project ? (
            <div className="my-auto py-10 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 md:text-3xl">
                조사할 프로젝트를 추가하세요
              </h1>
              <p className="mt-2 text-zinc-400">
                왼쪽 목록의 + 버튼으로 서버 컴퓨터의 폴더를 등록하면 채팅을 시작할 수 있어요.
              </p>
            </div>
          ) : room ? (
            <div className="space-y-4">
              {!messages && <p className="text-zinc-400">대화를 불러오는 중…</p>}
              {messages?.map((message) => (
                <Message key={message.id} message={message} />
              ))}
              {stream && <StreamingReply stream={stream} engine={engine} />}
            </div>
          ) : (
            <div className="my-auto py-10 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 md:text-3xl">
                무엇을 조사할까요?
              </h1>
              <p className="mt-2 text-zinc-400">
                <span className="font-mono text-zinc-400">{project.name}</span>의 코드와 로그를 읽고
                원인을 찾습니다.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Picker
                  label="AI 엔진"
                  options={ENGINES.map((item) => ({
                    ...item,
                    icon: <EngineIcon engine={item.id} />,
                  }))}
                  value={draftEngine}
                  onChange={onDraftEngineChange}
                />
                <Picker
                  label="권한"
                  options={accessOptions}
                  value={draftAccess}
                  onChange={onDraftAccessChange}
                />
              </div>
              {draftAccess === FULL ? (
                <p className="mx-auto mt-3 max-w-md rounded-xl border border-rose-400/20 bg-white/[0.03] px-4 py-2.5 text-[12px] leading-relaxed text-zinc-300">
                  <UnlockedIcon className="mr-1.5 inline size-3 align-[-1px]" />
                  이 채팅의 AI는 이 컴퓨터에서 승인 없이 모든 명령을 실행할 수 있어요. 파일 수정과
                  삭제, 원격 서버와 DB 접속이 포함됩니다.
                </p>
              ) : (
                <p className="mx-auto mt-3 max-w-md text-[11px] leading-relaxed text-zinc-400">
                  읽기 전용은 폴더의 코드만 읽어요. 엔진과 권한은 채팅을 시작한 뒤에는 바꿀 수 없어요.
                </p>
              )}
              {draftError && (
                <p className="mx-auto mt-3 max-w-md rounded-xl border border-rose-400/20 bg-rose-400/5 px-4 py-2.5 text-[12px] text-rose-300">
                  {draftError}
                </p>
              )}
              <div className="mt-8 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => useSuggestion(text)}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[13px] text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-zinc-100"
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-white/10 bg-surface/80 p-2 shadow-2xl shadow-black/40 backdrop-blur transition-colors focus-within:border-emerald-400/40"
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={project ? `${engineLabel(engine)}에게 질문하기` : "프로젝트를 먼저 추가하세요"}
            disabled={!project}
            aria-label="질문"
            className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-base leading-6 text-zinc-100 outline-none placeholder:text-zinc-400 md:text-sm"
          />
          {pending ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="답변 중지"
              title="답변 중지"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-zinc-100 transition-colors hover:bg-white/15"
            >
              <svg viewBox="0 0 20 20" className="size-4" fill="currentColor">
                <rect x="5" y="5" width="10" height="10" rx="2" />
              </svg>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || !project}
              aria-label="전송"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400 text-zinc-950 transition-colors enabled:hover:bg-emerald-300 disabled:opacity-30"
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 16V4M5 9l5-5 5 5" />
              </svg>
            </button>
          )}
        </form>
        <p className="mx-auto mt-2 hidden max-w-3xl text-center text-[11px] text-zinc-400 md:block">
          Enter로 전송, Shift + Enter로 줄바꿈
        </p>
      </div>
    </main>
  );
}
