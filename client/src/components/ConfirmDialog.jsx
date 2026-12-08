import { useEffect } from "react";
import { createPortal } from "react-dom";

// 삭제처럼 되돌릴 수 없는 일을 하기 전에 화면 가운데에서 한 번 더 묻는다.
export default function ConfirmDialog({ title, message, confirmLabel = "삭제", onConfirm, onCancel }) {
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onCancel]);

  // 사이드바 안에 그리면 사이드바 영역에 갇히므로 화면 전체(body)에 그린다.
  return createPortal(
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-5 font-sans text-sm text-zinc-200 shadow-2xl"
      >
        <h2 className="font-semibold text-zinc-100">{title}</h2>
        {message && <p className="mt-2 leading-relaxed break-words text-zinc-300">{message}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-[13px] text-zinc-300 hover:bg-white/5"
          >
            취소
          </button>
          <button
            type="button"
            autoFocus
            onClick={onConfirm}
            className="rounded-lg bg-rose-500/90 px-4 py-2 text-[13px] font-medium text-white hover:bg-rose-500"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
