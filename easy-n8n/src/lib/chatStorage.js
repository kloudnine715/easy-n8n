const isTauri = !!(window.__TAURI_INTERNALS__ || window.__TAURI__);

const DIR = 'chat-sessions';
const INDEX_FILE = `${DIR}/_index.json`;

function sessionFile(id) {
  return `${DIR}/${id}.json`;
}

// ── Tauri filesystem backend (uses BaseDirectory.AppData with relative paths) ──
async function tauriBackend() {
  const fs = await import('@tauri-apps/plugin-fs');
  const { BaseDirectory } = fs;
  const opts = { baseDir: BaseDirectory.AppData };

  try {
    await fs.mkdir(DIR, { ...opts, recursive: true });
  } catch { /* already exists */ }

  return {
    async loadSessionIndex() {
      try {
        const raw = await fs.readTextFile(INDEX_FILE, opts);
        return JSON.parse(raw);
      } catch {
        return [];
      }
    },
    async saveSessionIndex(index) {
      try {
        await fs.writeTextFile(INDEX_FILE, JSON.stringify(index), opts);
      } catch (e) {
        console.warn('saveSessionIndex failed:', e);
      }
    },
    async loadSession(sessionId) {
      try {
        const raw = await fs.readTextFile(sessionFile(sessionId), opts);
        return JSON.parse(raw);
      } catch {
        return null;
      }
    },
    async saveSession(sessionId, data) {
      try {
        await fs.writeTextFile(sessionFile(sessionId), JSON.stringify(data), opts);
      } catch (e) {
        console.warn('saveSession failed:', e);
      }
    },
    async deleteSessionFile(sessionId) {
      try {
        await fs.remove(sessionFile(sessionId), opts);
      } catch { /* ignore */ }
    },
  };
}

// ── localStorage fallback (browser dev mode) ──
function localStorageBackend() {
  const PREFIX = 'chat-sessions:';
  const INDEX_KEY = PREFIX + '_index';

  return {
    async loadSessionIndex() {
      try {
        return JSON.parse(localStorage.getItem(INDEX_KEY) || '[]');
      } catch {
        return [];
      }
    },
    async saveSessionIndex(index) {
      localStorage.setItem(INDEX_KEY, JSON.stringify(index));
    },
    async loadSession(sessionId) {
      try {
        const raw = localStorage.getItem(PREFIX + sessionId);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    async saveSession(sessionId, data) {
      localStorage.setItem(PREFIX + sessionId, JSON.stringify(data));
    },
    async deleteSessionFile(sessionId) {
      localStorage.removeItem(PREFIX + sessionId);
    },
  };
}

let _backend = null;

async function getBackend() {
  if (_backend) return _backend;
  if (isTauri) {
    try {
      _backend = await tauriBackend();
    } catch (e) {
      console.warn('Tauri FS init failed, falling back to localStorage:', e);
      _backend = localStorageBackend();
    }
  } else {
    _backend = localStorageBackend();
  }
  return _backend;
}

export async function loadSessionIndex() {
  return (await getBackend()).loadSessionIndex();
}

export async function saveSessionIndex(index) {
  return (await getBackend()).saveSessionIndex(index);
}

export async function loadSession(sessionId) {
  return (await getBackend()).loadSession(sessionId);
}

export async function saveSession(sessionId, data) {
  return (await getBackend()).saveSession(sessionId, data);
}

export async function deleteSessionFile(sessionId) {
  return (await getBackend()).deleteSessionFile(sessionId);
}
