import { useEffect, useRef, useState } from "react";
import { ACCESS_LEVELS, FULL } from "../access.js";
import { imageUrl } from "../api/rooms.js";
import { ENGINES, engineLabel } from "../engines.js";
import { MAX_IMAGES, toDataUrl } from "../images.js";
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

function Message({ message, roomId }) {
  if (message.role === "user") {
    const images = message.images ?? [];
    return (
      <div className="flex flex-col items-end gap-1.5">
        {images.length > 0 && (
          <div className="flex max-w-[85%] flex-wrap justify-end gap-1.5">
            {images.map((image) => (
              <a key={image} href={imageUrl(roomId, image)} target="_blank" rel="noreferrer">
                <img
                  src={imageUrl(roomId, image)}
                  alt="첨부한 이미지"
                  className="max-h-48 max-w-full rounded-xl border border-white/10 object-contain"
                />
              </a>
            ))}
          </div>
        )}
        {message.text && (
          <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md border border-emerald-400/20 bg-emerald-400/15 px-4 py-2.5 leading-relaxed text-emerald-50">
            {message.text}
          </div>
        )}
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
  // 보낼 메시지에 붙인 이미지들의 data URL.
  const [images, setImages] = useState([]);
  const [imageError, setImageError] = useState(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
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
    if ((!text && images.length === 0) || pending || !project) return;
    const attached = images;
    setInput("");
    setImages([]);
    setImageError(null);
    // 채팅방을 만들지 못했으면 쓴 글과 붙인 이미지를 되돌려 놓는다.
    if (!(await onSend(text, attached))) {
      setInput(text);
      setImages(attached);
    }
  }

  // 갤러리에서 골랐거나 붙여 넣은 이미지 파일을 줄여서 붙인다.
  async function attach(files) {
    const free = MAX_IMAGES - images.length;
    const picked = files.filter((file) => file.type.startsWith("image/"));
    if (picked.length === 0) return;
    setImageError(picked.length > free ? `이미지는 한 번에 ${MAX_IMAGES}장까지 붙일 수 있어요.` : null);
    try {
      const added = await Promise.all(picked.slice(0, free).map(toDataUrl));
      setImages((prev) => [...prev, ...added].slice(0, MAX_IMAGES));
    } catch {
      setImageError("읽을 수 없는 이미지예요.");
    }
  }

  function handlePaste(event) {
    // 브라우저에 따라 붙여 넣은 이미지가 files에 없고 items에만 있다.
    let files = [...event.clipboardData.files];
    if (files.length === 0) {
      files = [...event.clipboardData.items]
        .filter((item) => item.kind === "file")
        .map((item) => item.getAsFile())
        .filter(Boolean);
    }
    if (!files.some((file) => file.type.startsWith("image/"))) return;
    event.preventDefault();
    attach(files);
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
                <Message key={message.id} message={message} roomId={room.id} />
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
          className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-surface/80 p-2 shadow-2xl shadow-black/40 backdrop-blur transition-colors focus-within:border-emerald-400/40"
        >
          {images.length > 0 && (
            <ul className="flex flex-wrap gap-2 px-1 pb-2 pt-1">
              {images.map((image, index) => (
                <li key={image} className="relative">
                  <img
                    src={image}
                    alt={`붙인 이미지 ${index + 1}`}
                    className="size-16 rounded-lg border border-white/10 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((item) => item !== image))}
                    aria-label={`붙인 이미지 ${index + 1} 빼기`}
                    className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full border border-white/15 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                  >
                    <svg viewBox="0 0 20 20" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M5 5l10 10M15 5L5 15" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {imageError && <p className="px-2 pb-2 text-[12px] text-rose-300">{imageError}</p>}
          <div className="flex items-end gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                attach([...event.target.files]);
                // 같은 사진을 다시 골라도 반응하도록 비운다.
                event.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current.click()}
              disabled={!project || images.length >= MAX_IMAGES}
              aria-label="이미지 붙이기"
              title="이미지 붙이기"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-zinc-400 transition-colors enabled:hover:bg-white/5 enabled:hover:text-zinc-200 disabled:opacity-30"
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="14" height="12" rx="2.5" />
                <circle cx="7.5" cy="8.5" r="1.2" />
                <path d="M3.5 14l4-4 3 3 2.5-2.5 3.5 3.5" />
              </svg>
            </button>
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={project ? `${engineLabel(engine)}에게 질문하기` : "프로젝트를 먼저 추가하세요"}
              disabled={!project}
              aria-label="질문"
              className="min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-base leading-6 text-zinc-100 outline-none placeholder:text-zinc-400 md:text-sm"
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
                disabled={(!input.trim() && images.length === 0) || !project}
                aria-label="전송"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400 text-zinc-950 transition-colors enabled:hover:bg-emerald-300 disabled:opacity-30"
              >
                <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 16V4M5 9l5-5 5 5" />
                </svg>
              </button>
            )}
          </div>
        </form>
        <p className="mx-auto mt-2 hidden max-w-3xl text-center text-[11px] text-zinc-400 md:block">
          Enter로 전송, Shift + Enter로 줄바꿈
        </p>
      </div>
    </main>
  );
}
