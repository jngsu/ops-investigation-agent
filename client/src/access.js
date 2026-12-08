// 서버의 Access 값과 같아야 한다.
export const READ_ONLY = "read-only";
export const FULL = "full";

export const ACCESS_LEVELS = [
  { id: READ_ONLY, label: "읽기 전용" },
  { id: FULL, label: "전체 허용" },
];
