import { useState } from "react";
import { getHealth } from "./api/health.js";

export default function App() {
  const [health, setHealth] = useState({ status: "idle" });

  async function checkHealth() {
    setHealth({ status: "loading" });

    try {
      const data = await getHealth();
      setHealth({ status: "success", data });
    } catch {
      setHealth({ status: "error", message: "서버 응답을 읽을 수 없어요." });
    }
  }

  return (
    <main className="mx-auto max-w-[40rem] p-4 font-sans">
      <h1 className="my-3 text-xl font-bold">Ops Investigation Agent</h1>
      <button
        type="button"
        onClick={checkHealth}
        disabled={health.status === "loading"}
        className="rounded border border-slate-400 px-3 py-2 disabled:opacity-50"
      >
        서버 상태 확인
      </button>
      <div role="status" className="mt-3">
        {health.status === "loading" && <p>확인 중…</p>}
        {health.status === "success" && <pre>{JSON.stringify(health.data, null, 2)}</pre>}
        {health.status === "error" && <p>{health.message}</p>}
      </div>
    </main>
  );
}
