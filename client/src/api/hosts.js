import { http } from "./http.js";

// 접속을 실제로 시도하므로 대상마다 몇 초가 걸릴 수 있다.
const CHECK_TIMEOUT_MS = 30_000;

// 서버 컴퓨터의 SSH 설정(~/.ssh/config)에 이미 있는 이름들.
export async function listHostSuggestions() {
  const { data } = await http.get("/hosts/suggestions");
  return data;
}

export async function createHost(target) {
  const { data } = await http.post("/hosts", { target });
  return data;
}

export async function deleteHost(hostId) {
  await http.delete(`/hosts/${hostId}`);
}

// 등록된 SSH 대상마다 접속을 시도한 결과. state는 서버의 HostState 값이다.
export async function checkHosts() {
  const { data } = await http.get("/hosts/status", { timeout: CHECK_TIMEOUT_MS });
  return data;
}
