import axios from "axios";

export const http = axios.create({
  baseURL: "/api",
  timeout: 10_000,
  responseType: "json",
  transitional: { silentJSONParsing: false },
});

// 로그인이 풀렸을 때(401) 부를 함수. 로그인 화면으로 돌려보내는 쪽에서 등록한다.
let unauthorizedHandler = () => {};

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized() {
  unauthorizedHandler();
}

http.interceptors.response.use(undefined, (error) => {
  // 로그인 API의 401은 "비밀번호가 틀렸다"는 뜻이라 그 화면에서 직접 보여 준다.
  const isAuthCall = error.config?.url?.startsWith("/auth/");
  if (error.response?.status === 401 && !isAuthCall) notifyUnauthorized();
  return Promise.reject(error);
});
