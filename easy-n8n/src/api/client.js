import axios from "axios";

const DEFAULT_PORT = 18765;
const MAX_PORT_SCAN = 10;

let _resolvedBase = import.meta.env.VITE_API_BASE || "";

const _sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function _detectServer() {
  const MAX_RETRIES = 15;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    for (let i = 0; i < MAX_PORT_SCAN; i++) {
      const url = `http://127.0.0.1:${DEFAULT_PORT + i}`;
      try {
        const r = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1000) });
        if (r.ok) return url;
      } catch { /* next port */ }
    }
    await _sleep(1000);
  }
  return `http://127.0.0.1:${DEFAULT_PORT}`;
}

const _ready = _resolvedBase
  ? Promise.resolve()
  : _detectServer().then((url) => { _resolvedBase = url; });

export const waitForServer = () => _ready;
export const getApiBase = () => _resolvedBase || `http://127.0.0.1:${DEFAULT_PORT}`;

let _settingsSyncResolve;
const _settingsSyncPromise = new Promise((r) => { _settingsSyncResolve = r; });
export const waitForSettingsSync = () => _settingsSyncPromise;
export const notifySettingsSynced = () => _settingsSyncResolve?.();

export const api = axios.create({ timeout: 30_000 });

api.interceptors.request.use(async (config) => {
  await _ready;
  config.baseURL = _resolvedBase;
  return config;
});

api.interceptors.response.use(
  (r) => r.data,
  (e) => Promise.reject(e.response?.data?.detail?.error || e.message || "Unknown error")
);

export const API_BASE = `http://127.0.0.1:${DEFAULT_PORT}`;

// Workflows
export const getWorkflows = () => api.get("/workflows");
export const getWorkflow = (id) => api.get(`/workflows/${id}`);
export const getRelatedWorkflows = (id) => api.get(`/workflows/${id}/related`);
export const deleteWorkflow = (id) => api.delete(`/workflows/${id}`);
export const toggleWorkflow = (id, active) =>
  api.post(`/workflows/${id}/activate`, null, { params: { active } });
export const createWorkflow = (wf) => api.post("/deploy", wf);
export const updateWorkflow = (id, wf) => api.put(`/deploy/${id}`, wf);
export const runWorkflow = (id) => api.post(`/workflows/${id}/run`);
export const autoDebug = async (id) => {
  await _ready;
  return fetch(`${_resolvedBase}/workflows/${id}/auto-debug`, { method: "POST" });
};

// Credentials
export const scanCredentials = () => api.get("/credentials/scan");
export const getAllCredentials = () => api.get("/credentials/all");
export const getManualCredentials = () => api.get("/credentials/manual");
export const addManualCredential = (cred) => api.post("/credentials/manual", cred);
export const deleteManualCredential = (type, name) =>
  api.delete("/credentials/manual", { params: { type, name } });

// n8n Native Credentials (service connections)
export const listN8nCredentials = () => api.get("/n8n-credentials");
export const getCredentialSchema = (type) => api.get(`/n8n-credentials/schema/${type}`);
export const createN8nCredential = (data) => api.post("/n8n-credentials", data);
export const deleteN8nCredential = (id) => api.delete(`/n8n-credentials/${id}`);

// Settings
export const getHealth = () => api.get("/health");
export const saveSettings = (data) => api.put("/settings", data);
export const resetSettings = () => api.post("/settings/reset");

// Models
export const getModels = () => api.get("/models");

// Executions
export const getExecution = (id) => api.get(`/executions/${id}`);

// Feedback
export const sendFeedback = (data) => api.post("/feedback", data);

// Chat stream (returns native fetch for SSE)
export const streamChat = async (body) => {
  await _ready;
  return fetch(`${_resolvedBase}/stream/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
};

// Consult stream (advisory, no workflow generation)
export const streamConsult = async (body) => {
  await _ready;
  return fetch(`${_resolvedBase}/stream/consult`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
};
