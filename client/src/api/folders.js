import { http } from "./http.js";

// 서버 컴퓨터의 폴더 목록을 가져온다. path를 비우면 탐색할 수 있는 가장 위 폴더다.
export async function listFolders(path) {
  const { data } = await http.get("/folders", { params: path ? { path } : {} });
  return data;
}
