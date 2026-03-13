import { create } from 'zustand';
import {
  loadSessionIndex,
  saveSessionIndex,
  loadSession,
  saveSession,
  deleteSessionFile,
} from '../lib/chatStorage';

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function titleFromMessages(msgs, mode) {
  const first = msgs.find((m) => m.type === 'user');
  const fallback = mode === 'consult' ? '새 상담' : '새 채팅';
  if (!first) return fallback;
  const text = first.text || '';
  return text.length > 40 ? text.slice(0, 40) + '…' : text || fallback;
}

export const useChatSessionStore = create((set, get) => ({
  sessions: [],
  currentSessionId: null,
  activeMode: 'build',
  messages: [],
  hydrated: false,

  _saveTimer: null,

  init: async (mode = 'build') => {
    try {
      const index = await loadSessionIndex();
      const migrated = index.map((s) => (s.mode ? s : { ...s, mode: 'build' }));
      const sorted = migrated.sort((a, b) => b.updatedAt - a.updatedAt);

      const modeFiltered = sorted.filter((s) => s.mode === mode);

      if (modeFiltered.length > 0) {
        const latest = modeFiltered[0];
        const data = await loadSession(latest.id);
        set({
          sessions: sorted,
          currentSessionId: latest.id,
          activeMode: mode,
          messages: data?.messages || [],
          hydrated: true,
        });
      } else {
        const id = newId();
        const now = Date.now();
        const fallback = mode === 'consult' ? '새 상담' : '새 채팅';
        const entry = { id, title: fallback, createdAt: now, updatedAt: now, mode, messageCount: 0 };
        const updated = [entry, ...sorted];
        await saveSessionIndex(updated).catch(() => {});
        await saveSession(id, { messages: [] }).catch(() => {});
        set({
          sessions: updated,
          currentSessionId: id,
          activeMode: mode,
          messages: [],
          hydrated: true,
        });
      }
    } catch (e) {
      console.warn('Session init failed:', e);
      const id = newId();
      const now = Date.now();
      const fallback = mode === 'consult' ? '새 상담' : '새 채팅';
      set({
        sessions: [{ id, title: fallback, createdAt: now, updatedAt: now, mode, messageCount: 0 }],
        currentSessionId: id,
        activeMode: mode,
        messages: [],
        hydrated: true,
      });
    }
  },

  activateMode: async (mode) => {
    const { currentSessionId, messages, sessions, activeMode } = get();
    if (mode === activeMode && currentSessionId) return;

    if (currentSessionId && messages.length > 0) {
      await saveSession(currentSessionId, { messages });
    }

    const modeFiltered = sessions.filter((s) => s.mode === mode).sort((a, b) => b.updatedAt - a.updatedAt);

    if (modeFiltered.length > 0) {
      const latest = modeFiltered[0];
      const data = await loadSession(latest.id);
      set({
        currentSessionId: latest.id,
        activeMode: mode,
        messages: data?.messages || [],
      });
    } else {
      const id = newId();
      const now = Date.now();
      const fallback = mode === 'consult' ? '새 상담' : '새 채팅';
      const entry = { id, title: fallback, createdAt: now, updatedAt: now, mode, messageCount: 0 };
      const updated = [entry, ...sessions];
      set({
        sessions: updated,
        currentSessionId: id,
        activeMode: mode,
        messages: [],
      });
      await saveSessionIndex(updated);
      await saveSession(id, { messages: [] });
    }
  },

  addMessage: (msg) => {
    set((s) => {
      const msgs = [...s.messages, msg];
      get()._scheduleSave(msgs);
      return { messages: msgs };
    });
  },

  popLastMessage: () => {
    set((s) => {
      const msgs = s.messages.slice(0, -1);
      get()._scheduleSave(msgs);
      return { messages: msgs };
    });
  },

  truncateMessages: (toIndex) => {
    set((s) => {
      const msgs = s.messages.slice(0, toIndex + 1);
      get()._scheduleSave(msgs);
      return { messages: msgs };
    });
  },

  _scheduleSave: (msgs) => {
    const st = get();
    if (st._saveTimer) clearTimeout(st._saveTimer);
    const timer = setTimeout(() => get()._flushSave(msgs), 800);
    set({ _saveTimer: timer });
  },

  _flushSave: async (msgs) => {
    const { currentSessionId, sessions, activeMode } = get();
    if (!currentSessionId) return;
    await saveSession(currentSessionId, { messages: msgs });

    const title = titleFromMessages(msgs, activeMode);
    const updated = sessions.map((s) =>
      s.id === currentSessionId
        ? { ...s, title, updatedAt: Date.now(), messageCount: msgs.length }
        : s,
    );
    set({ sessions: updated });
    await saveSessionIndex(updated);
  },

  newChat: async (mode) => {
    const resolvedMode = mode || get().activeMode;
    const { currentSessionId, messages } = get();
    if (currentSessionId && messages.length > 0) {
      await saveSession(currentSessionId, { messages });
    }

    const id = newId();
    const now = Date.now();
    const fallback = resolvedMode === 'consult' ? '새 상담' : '새 채팅';
    const entry = { id, title: fallback, createdAt: now, updatedAt: now, mode: resolvedMode, messageCount: 0 };
    const updated = [entry, ...get().sessions];
    set({ sessions: updated, currentSessionId: id, activeMode: resolvedMode, messages: [] });
    await saveSessionIndex(updated);
    await saveSession(id, { messages: [] });
    return id;
  },

  switchSession: async (sessionId) => {
    const { currentSessionId, messages, sessions } = get();
    if (sessionId === currentSessionId) return;

    if (currentSessionId && messages.length > 0) {
      await saveSession(currentSessionId, { messages });
    }

    const data = await loadSession(sessionId);
    const target = sessions.find((s) => s.id === sessionId);
    set({
      currentSessionId: sessionId,
      activeMode: target?.mode || get().activeMode,
      messages: data?.messages || [],
    });
  },

  renameSession: async (sessionId, newTitle) => {
    const updated = get().sessions.map((s) =>
      s.id === sessionId ? { ...s, title: newTitle, updatedAt: Date.now() } : s,
    );
    set({ sessions: updated });
    await saveSessionIndex(updated);
  },

  deleteSession: async (sessionId) => {
    const { sessions, currentSessionId, activeMode } = get();
    const remaining = sessions.filter((s) => s.id !== sessionId);
    await deleteSessionFile(sessionId);

    if (sessionId === currentSessionId) {
      const modeRemaining = remaining.filter((s) => s.mode === activeMode);
      if (modeRemaining.length > 0) {
        const next = modeRemaining[0];
        const data = await loadSession(next.id);
        set({
          sessions: remaining,
          currentSessionId: next.id,
          messages: data?.messages || [],
        });
      } else {
        const id = newId();
        const now = Date.now();
        const fallback = activeMode === 'consult' ? '새 상담' : '새 채팅';
        const entry = { id, title: fallback, createdAt: now, updatedAt: now, mode: activeMode, messageCount: 0 };
        const newRemaining = [...remaining, entry];
        set({
          sessions: newRemaining,
          currentSessionId: id,
          messages: [],
        });
        await saveSession(id, { messages: [] });
        await saveSessionIndex(newRemaining);
        return;
      }
    } else {
      set({ sessions: remaining });
    }
    await saveSessionIndex(remaining);
  },

  getCurrentTitle: () => {
    const { sessions, currentSessionId, activeMode } = get();
    const fallback = activeMode === 'consult' ? '새 상담' : '새 채팅';
    return sessions.find((s) => s.id === currentSessionId)?.title || fallback;
  },

  getSessionsForMode: (mode) => {
    return get().sessions.filter((s) => s.mode === mode).sort((a, b) => b.updatedAt - a.updatedAt);
  },
}));
