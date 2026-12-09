import { useEffect, useState } from "react";
import { getAuthStatus, logIn, logOut, setUpPassword } from "../api/auth.js";
import { onUnauthorized } from "../api/http.js";
import LoginScreen from "./LoginScreen.jsx";

// 로그인 여부에 따라 비밀번호 설정 화면, 로그인 화면, 앱 중 하나를 보여 준다.
// children은 (logout) => 앱 화면 을 돌려주는 함수다.
export default function AuthGate({ children }) {
  // "checking" | "setup" | "login" | "in" | "offline"
  const [state, setState] = useState("checking");

  function check() {
    setState("checking");
    getAuthStatus()
      .then((status) => {
        if (status.setupRequired) setState("setup");
        else setState(status.loggedIn ? "in" : "login");
      })
      .catch(() => setState("offline"));
  }

  useEffect(() => {
    check();
    // 쓰는 도중 로그인이 풀리면(만료, 다른 곳에서 비밀번호 초기화) 로그인 화면으로 돌아간다.
    onUnauthorized(() => setState((prev) => (prev === "in" ? "login" : prev)));
  }, []);

  async function logout() {
    await logOut().catch(() => {});
    setState("login");
  }

  if (state === "in") return children(logout);

  if (state === "setup" || state === "login") {
    return (
      <LoginScreen
        mode={state}
        onSetUp={async (values) => {
          await setUpPassword(values);
          setState("in");
        }}
        onLogIn={async (password) => {
          await logIn(password);
          setState("in");
        }}
      />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-zinc-950 px-4 font-sans text-sm text-zinc-400 antialiased">
      {state === "checking" ? (
        "확인하는 중…"
      ) : (
        <>
          <span>서버에 연결하지 못했어요.</span>
          <button
            type="button"
            onClick={check}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-zinc-300 hover:bg-white/5"
          >
            다시 시도
          </button>
        </>
      )}
    </div>
  );
}
