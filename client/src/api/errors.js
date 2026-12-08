// 서버가 보낸 오류 문구가 있으면 그것을, 없으면 기본 문구를 돌려준다.
export function errorText(error, fallback) {
  const detail = error.response?.data?.detail ?? error.detail;
  return typeof detail === "string" ? detail : fallback;
}
