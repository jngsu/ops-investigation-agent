import axios from "axios";

export const http = axios.create({
  baseURL: "/api",
  timeout: 10_000,
  responseType: "json",
  transitional: { silentJSONParsing: false },
});
