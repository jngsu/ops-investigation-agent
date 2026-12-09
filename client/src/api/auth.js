import { http } from "./http.js";

// setupRequired: 아직 비밀번호가 없어 처음 정해야 하는 상태. loggedIn: 이 브라우저가 로그인된 상태.
export async function getAuthStatus() {
  const { data } = await http.get("/auth/status");
  return { setupRequired: data.setup_required, loggedIn: data.logged_in };
}

// 설정 코드는 서버를 띄운 터미널에 찍힌다. 성공하면 바로 로그인된다.
export async function setUpPassword({ setupCode, password }) {
  await http.post("/auth/setup", { setup_code: setupCode, password });
}

export async function logIn(password) {
  await http.post("/auth/login", { password });
}

export async function logOut() {
  await http.post("/auth/logout");
}
