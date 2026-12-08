import { http } from "./http.js";

export async function getSettings() {
  const { data } = await http.get("/settings");
  return { fullAccessEnabled: data.full_access_enabled };
}
