import { http } from "./http.js";

export async function listProjects() {
  const { data } = await http.get("/projects");
  return data;
}

export async function createProject({ name, path }) {
  const { data } = await http.post("/projects", { name, path });
  return data;
}

export async function renameProject(projectId, name) {
  const { data } = await http.patch(`/projects/${projectId}`, { name });
  return data;
}

export async function deleteProject(projectId) {
  await http.delete(`/projects/${projectId}`);
}
