import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  timeout: 60000,
});

export const scanUrl = (url, useAi = true) =>
  api.post("/scan/url", { url, use_ai: useAi }).then((r) => r.data);

export const scanEmail = (content, useAi = true) =>
  api.post("/scan/email", { content, use_ai: useAi }).then((r) => r.data);

export const listScans = (limit = 50, kind) =>
  api
    .get("/scans", { params: { limit, ...(kind ? { kind } : {}) } })
    .then((r) => r.data);

export const clearScans = () => api.delete("/scans").then((r) => r.data);

export const getStats = () => api.get("/stats").then((r) => r.data);
