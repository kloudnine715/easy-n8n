import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import ChatPage from "./pages/ChatPage";
import WorkflowsPage from "./pages/WorkflowsPage";
import HistoryPage from "./pages/HistoryPage";
import SettingsPage from "./pages/SettingsPage";
import GuidePage from "./pages/GuidePage";
import { useAppStore } from "./store/appStore";
import { saveSettings, waitForServer } from "./api/client";

export default function App() {
  const settings = useAppStore((s) => s.settings);

  useEffect(() => {
    if (!settings?.openaiKey && !settings?.n8nKey) return;
    waitForServer().then(() =>
      saveSettings({
        openai_api_key: settings.openaiKey || null,
        openai_api_base: settings.openaiBase || null,
        n8n_api_key: settings.n8nKey || null,
        n8n_base_url: settings.n8nUrl || null,
        llm_model: settings.model || null,
      }).catch(() => {})
    );
  }, []);

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/chat" replace />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/workflows" element={<WorkflowsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/guide" element={<GuidePage />} />
      </Routes>
    </Layout>
  );
}
