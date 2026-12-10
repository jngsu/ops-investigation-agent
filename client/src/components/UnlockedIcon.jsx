// 전체 허용 표시. AI가 승인 없이 모든 명령을 실행할 수 있는 채팅방에 붙는다.
export default function UnlockedIcon({ className = "size-3" }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`shrink-0 text-rose-400 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="전체 허용"
    >
      <title>전체 허용</title>
      <rect x="3" y="7.5" width="10" height="6.5" rx="1.5" />
      <path d="M5.5 7.5V5a2.5 2.5 0 014.9-.7" />
    </svg>
  );
}
