const isTauri = !!(window.__TAURI_INTERNALS__ || window.__TAURI__);

// ── Tauri filesystem backend ──
async function tauriBackend() {
  const { mkdir, readTextFile, writeTextFile, remove } = await import('@tauri-apps/plugin-fs');
  const { appDataDir, join } = await import('@tauri-apps/api/path');

  const DIR_NAME = 'chat-sessions';
  let _dir = null;

  async function dir() {
    if (_dir) return _dir;
    const base = await appDataDir();
    _dir = await join(base, DIR_NAME);
    await mkdir(_dir, { recursive: true }).catch(() => {});
    return _dir;
  }

  return {
    async loadSessionIndex() {
      const d = await dir();
      const fp = await join(d, '_index.json');
      try {
        const raw = await readTextFile(fp);
        return JSON.parse(raw);
      } catch {
        return [];
      }
    },
    async saveSessionIndex(index) {
      const d = await dir();
      const fp = await join(d, '_index.json');
      await writeTextFile(fp, JSON.stringify(index));
    },
    async loadSession(sessionId) {
      const d = await dir();
      const fp = await join(d, `${sessionId}.json`);
      try {
        const raw = await readTextFile(fp);
        return JSON.parse(raw);
      } catch {
        return null;
      }
    },
    async saveSession(sessionId, data) {
      const d = await dir();
      const fp = await join(d, `${sessionId}.json`);
      await writeTextFile(fp, JSON.stringify(data));
    },
    async deleteSessionFile(sessionId) {
      const d = await dir();
      const fp = await join(d, `${sessionId}.json`);
      await remove(fp).catch(() => {});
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
    _backend = await tauriBackend();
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
