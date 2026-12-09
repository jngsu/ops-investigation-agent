import { useState } from "react";
import { errorText } from "../api/errors.js";

const MIN_PASSWORD_LENGTH = 8;

const inputClass =
  "w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-base text-zinc-100 outline-none transition-colors placeholder:text-zinc-400 focus:border-emerald-400/40 md:text-sm";

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-medium text-zinc-300">{label}</span>
      {children}
      {hint && <span className="block text-[12px] leading-relaxed text-zinc-400">{hint}</span>}
    </label>
  );
}

// 처음 설치한 뒤 비밀번호를 정하는 양식. 설정 코드는 서버 터미널에만 찍혀서,
// 주소만 아는 다른 사람이 먼저 비밀번호를 정하지 못한다.
function SetupForm({ onSubmit }) {
  const [setupCode, setSetupCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const tooShort = password.length > 0 && password.length < MIN_PASSWORD_LENGTH;
  const mismatch = confirm.length > 0 && confirm !== password;
  const ready =
    setupCode.trim() && password.length >= MIN_PASSWORD_LENGTH && confirm === password;

  async function submit(event) {
    event.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ setupCode: setupCode.trim(), password });
    } catch (failure) {
      setError(errorText(failure, "비밀번호를 정하지 못했어요."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-100">비밀번호 정하기</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
          처음 쓰는 설치예요. 이 앱에 들어올 때 쓸 비밀번호를 정하세요.
        </p>
      </div>
      <Field
        label="설정 코드"
        hint="서버를 띄운 터미널에 찍힌 8자리 코드예요. 서버를 다시 띄우면 새 코드가 나와요."
      >
        <input
          value={setupCode}
          onChange={(event) => setSetupCode(event.target.value)}
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          className={`${inputClass} font-mono`}
        />
      </Field>
      <Field label="비밀번호" hint={tooShort ? `${MIN_PASSWORD_LENGTH}자 이상으로 정하세요.` : null}>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>
      <Field label="비밀번호 확인" hint={mismatch ? "비밀번호와 같지 않아요." : null}>
        <input
          type="password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>
      {error && <ErrorBox>{error}</ErrorBox>}
      <SubmitButton disabled={!ready || saving}>
        {saving ? "저장하는 중…" : "비밀번호 정하기"}
      </SubmitButton>
    </form>
  );
}

function LoginForm({ onSubmit }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!password || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit(password);
    } catch (failure) {
      setError(errorText(failure, "로그인하지 못했어요."));
      setPassword("");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-100">로그인</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
          비밀번호를 입력하세요.
        </p>
      </div>
      <Field label="비밀번호">
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          autoFocus
          className={inputClass}
        />
      </Field>
      {error && <ErrorBox>{error}</ErrorBox>}
      <SubmitButton disabled={!password || saving}>
        {saving ? "확인하는 중…" : "로그인"}
      </SubmitButton>
    </form>
  );
}

function ErrorBox({ children }) {
  return (
    <p className="rounded-xl border border-rose-400/20 bg-rose-400/5 px-3.5 py-2.5 text-[13px] text-rose-300">
      {children}
    </p>
  );
}

function SubmitButton({ disabled, children }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="w-full rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 px-4 py-2.5 font-medium text-zinc-950 transition-opacity disabled:opacity-30"
    >
      {children}
    </button>
  );
}

// mode: "setup"(비밀번호를 처음 정함) 또는 "login".
export default function LoginScreen({ mode, onSetUp, onLogIn }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-zinc-950 px-4 font-sans text-sm text-zinc-200 antialiased">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-48 h-96 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.13),transparent_70%)]"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 font-mono text-xs font-bold text-zinc-950">
            {">_"}
          </div>
          <span className="font-semibold tracking-tight text-zinc-100">Ops Agent</span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 shadow-2xl shadow-black/40 backdrop-blur">
          {mode === "setup" ? <SetupForm onSubmit={onSetUp} /> : <LoginForm onSubmit={onLogIn} />}
        </div>
      </div>
    </div>
  );
}
