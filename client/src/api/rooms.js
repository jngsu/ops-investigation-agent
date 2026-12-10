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

// 질문을 보내고, 답변이 만들어지는 동안 서버가 한 줄씩 보내는 사건을 onEvent로 넘긴다.
// 사건 종류: text(답변 조각), activity(AI가 하는 일), done(저장된 답변), error(저장된 오류).
// 마지막 사건(done 또는 error)을 받았으면 true를 돌려준다. 도중에 끊기면 false다.
// 줄 단위로 읽어야 해서 axios 대신 fetch를 쓴다.
export async function streamMessage(roomId, message, onEvent) {
  const response = await fetch(`${http.defaults.baseURL}/rooms/${roomId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });

  if (!response.ok) {
    if (response.status === 401) notifyUnauthorized();
    const body = await response.json().catch(() => ({}));
    throw Object.assign(new Error("request failed"), { detail: body.detail });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line);
      finished = finished || event.type === "done" || event.type === "error";
      onEvent(event);
    }
  }
  return finished;
}
