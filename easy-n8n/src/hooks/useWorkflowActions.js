import { useState } from 'react';
import {
  getWorkflows,
  getWorkflow,
  updateWorkflow,
  toggleWorkflow,
  autoDebug,
} from '../api/client';

function extractWebhookUrls(wf, n8nUrl) {
  if (!wf?.nodes || !n8nUrl) return [];
  const base = n8nUrl.replace(/\/+$/, '');
  return wf.nodes
    .filter((n) => n.type?.toLowerCase().includes('webhook'))
    .map((n) => {
      const path = n.parameters?.path;
      return path ? `${base}/webhook/${path}` : null;
    })
    .filter(Boolean);
}

export function useWorkflowActions({
  selectedWfId,
  editingWorkflow,
  chatHistory,
  addMessage,
  truncateChat,
  setLocalEditing,
  setEditingWorkflow,
  setLastWorkflow,
  setSelectedWfId,
  setWorkflows,
  settings,
}) {
  const [deploying, setDeploying] = useState(false);
  const [debugging, setDebugging] = useState(false);
  const [reverting, setReverting] = useState(false);

  const refreshWorkflows = () =>
    getWorkflows()
      .then((r) => setWorkflows(r?.data?.workflows || []))
      .catch((e) => console.warn('워크플로우 새로고침 실패:', e));

  const handleDeploy = async () => {
    if (!selectedWfId || !editingWorkflow) {
      addMessage({
        type: 'ai',
        text: '⚠️ 반영할 워크플로우가 없어요. 수정 대상을 선택하거나 워크플로우를 생성해주세요.',
      });
      return;
    }
    setDeploying(true);
    try {
      await updateWorkflow(selectedWfId, {
        workflow_id: selectedWfId,
        workflow: editingWorkflow,
      });
      let actOk = false;
      let actErr = '';
      try {
        await toggleWorkflow(selectedWfId, false);
        await new Promise((r) => setTimeout(r, 300));
        await toggleWorkflow(selectedWfId, true);
        actOk = true;
      } catch (ae) {
        actErr = String(ae);
      }
      const webhookInfo = (() => {
        if (!actOk) return '';
        const urls = extractWebhookUrls(editingWorkflow, settings?.n8nUrl);
        if (urls.length === 0) return '';
        return '\n🔗 ' + urls.map((u) => `Webhook: ${u}`).join('\n🔗 ');
      })();
      const msg = actOk
        ? `✅ "${editingWorkflow.name || '워크플로우'}" n8n에 반영 및 활성화 완료${webhookInfo}`
        : `✅ "${editingWorkflow.name || '워크플로우'}" n8n에 반영 완료 (활성화 실패: ${actErr})`;
      addMessage({ type: 'ai', text: msg });
      refreshWorkflows();
    } catch (e) {
      addMessage({ type: 'ai', text: `⚠️ 반영 실패: ${e.message || e}` });
    } finally {
      setDeploying(false);
    }
  };

  const handleAutoDebug = async () => {
    if (!selectedWfId) {
      addMessage({
        type: 'ai',
        text: '⚠️ 디버깅할 워크플로우를 선택해주세요.',
      });
      return;
    }
    setDebugging(true);
    addMessage({
      type: 'ai',
      text: '🔍 자동 디버깅을 시작합니다... (최대 3회 반복)',
    });
    try {
      const resp = await autoDebug(selectedWfId);
      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          let data;
          try {
            data = JSON.parse(line.slice(6));
          } catch {
            continue;
          }
          if (data.step === 'done') {
            if (data.success) {
              addMessage({
                type: 'ai',
                text: `✅ 자동 디버깅 완료! ${data.attempts || 0}회 시도 후 성공`,
              });
              try {
                const d = await getWorkflow(selectedWfId);
                const wf = d.data?.workflow;
                if (wf) {
                  setLocalEditing(wf);
                  setEditingWorkflow(wf);
                }
              } catch (e) {
                console.warn('디버깅 후 워크플로우 재로드 실패:', e);
              }
            } else {
              addMessage({
                type: 'ai',
                text: `⚠️ 자동 디버깅 ${data.attempts || 0}회 시도했지만 해결하지 못했어요.`,
              });
            }
            refreshWorkflows();
          } else if (data.msg) {
            addMessage({ type: 'ai', text: data.msg });
          }
        }
      }
    } catch (e) {
      addMessage({ type: 'ai', text: `⚠️ 디버깅 오류: ${e.message || e}` });
    } finally {
      setDebugging(false);
    }
  };

  const handleRevert = async (msgIndex) => {
    const msg = chatHistory[msgIndex];
    if (!msg?.workflow) return;

    setReverting(true);
    const wf = msg.workflow;
    const deployTargetId = selectedWfId || msg.n8nWorkflowId;

    try {
      truncateChat(msgIndex);
      setLocalEditing(wf);
      setEditingWorkflow(wf);
      setLastWorkflow(wf);

      if (deployTargetId) {
        await updateWorkflow(deployTargetId, {
          workflow_id: deployTargetId,
          workflow: wf,
        });
        if (!selectedWfId && msg.n8nWorkflowId)
          setSelectedWfId(msg.n8nWorkflowId);
        let actOk = false;
        try {
          await toggleWorkflow(deployTargetId, false);
          await new Promise((r) => setTimeout(r, 300));
          await toggleWorkflow(deployTargetId, true);
          actOk = true;
        } catch (e) {
          console.warn('워크플로우 활성화 실패:', e);
        }
        const status = actOk
          ? 'n8n에 반영 및 활성화 완료'
          : 'n8n에 반영 완료 (활성화 실패)';
        addMessage({
          type: 'ai',
          text: `⏪ "${wf.name || '워크플로우'}" 버전으로 되돌렸어요.\n\n✅ ${status}`,
          isSystem: true,
        });
        refreshWorkflows();
      } else {
        addMessage({
          type: 'ai',
          text: `⏪ "${wf.name || '워크플로우'}" 버전으로 되돌렸어요.\n\n⚠️ 배포 대상이 없어 로컬만 복원했어요. "n8n 반영" 버튼으로 배포하세요.`,
          isSystem: true,
        });
      }
    } catch (e) {
      addMessage({
        type: 'ai',
        text: `⚠️ 되돌리기 실패: ${e.message || e}`,
        isError: true,
      });
    } finally {
      setReverting(false);
    }
  };

  return { deploying, debugging, reverting, handleDeploy, handleAutoDebug, handleRevert };
}
