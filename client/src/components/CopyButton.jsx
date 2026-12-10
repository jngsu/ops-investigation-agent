import { useState } from "react";

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // https가 아닌 주소에서는 clipboard가 없어서 예전 방식으로 복사한다.
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

// getText: 누르는 순간 복사할 글을 돌려주는 함수.
export default function CopyButton({ getText, label = "복사", className = "" }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await copyText(getText());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      title={label}
      className={`grid size-7 place-items-center rounded-md text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 ${className}`}
    >
      {copied ? (
        <svg viewBox="0 0 16 16" className="size-3.5 text-emerald-300" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
          <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
          <path d="M10.5 5.5V4A1.5 1.5 0 009 2.5H4A1.5 1.5 0 002.5 4v5A1.5 1.5 0 004 10.5h1.5" />
        </svg>
      )}
    </button>
  );
}
