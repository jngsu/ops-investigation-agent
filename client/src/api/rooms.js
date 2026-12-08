import { http } from "./http.js";

// AI 응답은 조사 내용에 따라 몇 분이 걸릴 수 있어 기본 10초 제한을 쓰지 않는다.
const REPLY_TIMEOUT_MS = 10 * 60 * 1000;

function toRoom(data) {
  return {
    id: data.id,
    projectId: data.project_id,
    title: data.title,
    engine: data.engine,
    access: data.access,
  };
}

export async function listRooms(projectId) {
  const { data } = await http.get(`/projects/${projectId}/rooms`);
  return data.map(toRoom);
}

export async function createRoom(projectId, { title, engine, access }) {
  const { data } = await http.post(`/projects/${projectId}/rooms`, { title, engine, access });
  return toRoom(data);
}

export async function deleteRoom(roomId) {
  await http.delete(`/rooms/${roomId}`);
}

export async function listMessages(roomId) {
  const { data } = await http.get(`/rooms/${roomId}/messages`);
  return data;
}

// 질문을 보내고 AI의 답변 메시지를 받는다.
export async function sendMessage(roomId, message) {
  const { data } = await http.post(
    `/rooms/${roomId}/messages`,
    { message },
    { timeout: REPLY_TIMEOUT_MS },
  );
  return data;
}
