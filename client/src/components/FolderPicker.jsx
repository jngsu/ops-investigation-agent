import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { errorText } from "../api/errors.js";
import { listFolders } from "../api/folders.js";

function FolderIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-emerald-300/80" fill="currentColor">
      <path d="M2 5.5A1.5 1.5 0 0 1 3.5 4h3.9a1.5 1.5 0 0 1 1.06.44l1.1 1.06H16.5A1.5 1.5 0 0 1 18 7v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14.5v-9Z" />
    </svg>
  );
}

// 서버 컴퓨터의 폴더를 눌러서 고르는 창. 기기의 파일 선택 창은 서버의 폴더를 볼 수 없어 직접 그린다.
export default function FolderPicker({ onSelect, onClose }) {
  const [listing, setListing] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  function load(path) {
    setLoading(true);
    setError(null);
    listFolders(path)
      .then(setListing)
      .catch((failure) => setError(errorText(failure, "폴더를 불러오지 못했어요.")))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  const rowClass =
    "flex w-full items-center gap-3 px-4 py-3 text-left text-[14px] text-zinc-200 hover:bg-white/[0.06] disabled:opacity-50";

  // 사이드바 안에 그리면 사이드바 영역에 갇히므로 화면 전체(body)에 그린다.
  return createPortal(
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="폴더 선택"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[80dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface font-sans text-sm text-zinc-200 shadow-2xl"
      >
        <div className="border-b border-white/10 px-4 py-3">
          <div className="text-[13px] font-medium text-zinc-100">폴더 선택</div>
          <div className="mt-1 truncate font-mono text-[12px] text-zinc-400" dir="rtl">
            <bdi>{listing?.path ?? "…"}</bdi>
          </div>
        </div>

        <div className="min-h-40 flex-1 divide-y divide-white/5 overflow-y-auto">
          {listing?.parent && (
            <button
              type="button"
              disabled={loading}
              onClick={() => load(listing.parent)}
              className={rowClass}
            >
              <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 15V5M5.5 9.5 10 5l4.5 4.5" />
              </svg>
              상위 폴더
            </button>
          )}
          {listing?.folders.map((folder) => (
            <button
              key={folder.path}
              type="button"
              disabled={loading}
              onClick={() => load(folder.path)}
              className={rowClass}
            >
              <FolderIcon />
              <span className="min-w-0 flex-1 truncate">{folder.name}</span>
              <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 3 5 5-5 5" />
              </svg>
            </button>
          ))}
          {listing && listing.folders.length === 0 && (
            <p className="px-4 py-6 text-center text-[13px] text-zinc-400">
              하위 폴더가 없어요.
            </p>
          )}
          {!listing && !error && (
            <p className="px-4 py-6 text-center text-[13px] text-zinc-400">불러오는 중…</p>
          )}
          {error && <p className="px-4 py-6 text-center text-[13px] text-rose-300">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-white/10 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-[13px] text-zinc-400 hover:bg-white/5"
          >
            취소
          </button>
          <button
            type="button"
            disabled={!listing}
            onClick={() => onSelect(listing.path)}
            className="rounded-lg bg-emerald-400 px-4 py-2 text-[13px] font-medium text-zinc-950 transition-colors enabled:hover:bg-emerald-300 disabled:opacity-40"
          >
            이 폴더 선택
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
