import { toBase64 } from "../images.js";
import { http, notifyUnauthorized } from "./http.js";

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

// 프로젝트의 채팅방 전체를 보여 줄 순서대로 넘긴다.
export async function saveRoomOrder(projectId, roomIds) {
  await http.put(`/projects/${projectId}/rooms/order`, { room_ids: roomIds });
}

export async function renameRoom(roomId, title) {
  const { data } = await http.patch(`/rooms/${roomId}`, { title });
  return toRoom(data);
}

export async function deleteRoom(roomId) {
  await http.delete(`/rooms/${roomId}`);
}

export async function listMessages(roomId) {
  const { data } = await http.get(`/rooms/${roomId}/messages`);
  return data;
}

// 그 채팅방에서 AI가 아직 답변을 만들고 있는지.
export async function isRoomRunning(roomId) {
  const { data } = await http.get(`/rooms/${roomId}/status`);
  return data.running;
}

// 메시지에 붙은 이미지의 주소. 방금 보내서 아직 화면에만 있는 이미지는 data URL 그대로다.
export function imageUrl(roomId, image) {
  if (image.startsWith("data:")) return image;
  return `${http.defaults.baseURL}/rooms/${roomId}/images/${image}`;
}

export async function stopRoom(roomId) {
  await http.post(`/rooms/${roomId}/stop`);
}

// 서버는 조용한 동안에도 15초마다 ping 줄을 보낸다. 이만큼 아무것도 안 오면 끊긴 것으로 본다.
const SILENCE_LIMIT_MS = 45000;

// 질문을 보내고, 답변이 만들어지는 동안 서버가 한 줄씩 보내는 사건을 onEvent로 넘긴다.
// 사건 종류: text(답변 조각), activity(AI가 하는 일), done(저장된 답변), error(저장된 오류).
// 마지막 사건(done 또는 error)을 받았으면 true를 돌려준다. 도중에 끊기면 false이거나 오류가 난다.
// 서버가 요청 자체를 거절했으면 rejected가 true인 오류를 던진다.
// images는 data URL 목록이다.
// 줄 단위로 읽어야 해서 axios 대신 fetch를 쓴다.
export async function streamMessage(roomId, message, images, onEvent) {
  const controller = new AbortController();
  let timer = null;
  const watch = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), SILENCE_LIMIT_MS);
  };

  try {
    watch();
    const response = await fetch(`${http.defaults.baseURL}/rooms/${roomId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, images: images.map(toBase64) }),
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 401) notifyUnauthorized();
      const body = await response.json().catch(() => ({}));
      throw Object.assign(new Error("request failed"), { detail: body.detail, rejected: true });
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finished = false;

    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      watch();
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.type === "ping") continue;
        finished = finished || event.type === "done" || event.type === "error";
        onEvent(event);
      }
    }
    return finished;
  } finally {
    clearTimeout(timer);
  }
}
