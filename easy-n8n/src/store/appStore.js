import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAppStore = create(
  persist(
    (set, get) => ({
      // Settings
      settings: {
        openaiKey: "",
        openaiBase: "https://ai-gateway.neowiz.com/v1",
        n8nKey: "",
        n8nUrl: "https://n8n.corp.nwz.cloud",
        model: "claude-sonnet-4-6",
      },
      setSettings: (s) => set((st) => ({ settings: { ...st.settings, ...s } })),
      resetSettingsStore: () => set({
        settings: {
          openaiKey: "",
          openaiBase: "https://ai-gateway.neowiz.com/v1",
          n8nKey: "",
          n8nUrl: "https://n8n.corp.nwz.cloud",
          model: "claude-sonnet-4-6",
        },
      }),

      // Theme
      theme: "dark",
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),

      // Chat
      chatHistory: [],
      addMessage: (msg) =>
        set((s) => ({ chatHistory: [...s.chatHistory, msg] })),
      popLastMessage: () =>
        set((s) => ({ chatHistory: s.chatHistory.slice(0, -1) })),
      clearChat: () => set({ chatHistory: [] }),
      truncateChat: (toIndex) =>
        set((s) => ({ chatHistory: s.chatHistory.slice(0, toIndex + 1) })),

      // Last generated workflow
      lastWorkflow: null,
      setLastWorkflow: (wf) => set({ lastWorkflow: wf }),

      // Editing workflow (selected for quick edit)
      editingWorkflow: null,
      setEditingWorkflow: (wf) => set({ editingWorkflow: wf }),

      // Onboarding
      onboarded: false,
      setOnboarded: (v) => set({ onboarded: v }),
      onboardingEnabled: true,
      setOnboardingEnabled: (v) => set({ onboardingEnabled: v }),

      // Generation history
      history: [],
      addHistory: (entry) =>
        set((s) => ({
          history: [entry, ...s.history].slice(0, 50),
        })),
      clearHistory: () => set({ history: [] }),
    }),
    {
      name: "easy-n8n-store",
      partialize: (s) => ({
        settings: s.settings,
        theme: s.theme,
        onboarded: s.onboarded,
        onboardingEnabled: s.onboardingEnabled,
        history: s.history,
      }),
    }
  )
);
