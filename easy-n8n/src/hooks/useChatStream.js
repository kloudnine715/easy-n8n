import { useState, useRef } from 'react';
import {
  streamChat,
  streamConsult,
  getWorkflows,
  getWorkflow,
  createWorkflow,
  updateWorkflow,
  toggleWorkflow,
  runWorkflow,
  deleteWorkflow,
} from '../api/client';

function extractStreamDisplay(raw) {
  const isAction =
    raw.includes('"action":"generate"') ||
    raw.includes('"action":"patch"') ||
    raw.includes('"action":"manage"');
  if (isAction) return null;

  const cntIdx = raw.indexOf('"content":"');
  if (cntIdx < 0) return null;
  const startStr = raw.substring(cntIdx).indexOf('":"') + 3;
  let text = raw.substring(cntIdx + startStr);
  let end = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\') {
      i++;
      continue;
    }
    if (text[i] === '"') {
      end = i;
      break;
    }
  }
  if (end >= 0) text = text.substring(0, end);
  return text
    .replace(/\\n/g, '\n')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

export function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const max = 1024;
        let { width, height } = img;
        if (width > max || height > max) {
          if (width > height) {
            height = (height * max) / width;
            width = max;
          } else {
            width = (width * max) / height;
            height = max;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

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

export function useChatStream({
  chatHistory,
  addMessage,
  settings,
  chatModel,
  editingWorkflow,
  selectedWfId,
  setLastWorkflow,
  setEditingWorkflow,
  setLocalEditing,
  addHistory,
  setSelectedWfId,
  setWorkflows,
  referenceWorkflows,
  mode = 'build',
}) {
  const [loading, setLoading] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [streamBubble, setStreamBubble] = useState(null);
  const [progressMsg, setProgressMsg] = useState('');
  const abortRef = useRef(null);
  const [sessionWorkflows, setSessionWorkflows] = useState([]);

  const activateWithRetry = async (toggleFn, id) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 1500));
        await toggleFn(id, false);
        await new Promise((r) => setTimeout(r, 300));
        await toggleFn(id, true);
        return { ok: true };
      } catch (e) {
        if (attempt === 0) continue;
        return { ok: false, error: String(e) };
      }
    }
    return { ok: false, error: '알 수 없는 오류' };
  };

  const refreshWorkflows = () =>
    getWorkflows()
      .then((r) => setWorkflows(r?.data?.workflows || []))
      .catch((e) => console.warn('워크플로우 새로고침 실패:', e));

  const handleDoneGenerate = async (result, loadedWf) => {
    const action = result.action;
    const wf =
      action === 'patch' ? { ...loadedWf, ...result } : result.workflow;
    if (!wf) return;

    setLastWorkflow(wf);
    setLocalEditing(wf);
    setEditingWorkflow(wf);

    let deployedWfId = selectedWfId || null;
    const fromPatch = !!result._from_patch;
    const isCompanion =
      action === 'generate' &&
      !fromPatch &&
      selectedWfId &&
      loadedWf &&
      wf.name &&
      loadedWf.name &&
      wf.name !== loadedWf.name;

    let deployStatus = '';
    let activated = false;

    try {
      if (selectedWfId && !isCompanion) {
        await updateWorkflow(selectedWfId, {
          workflow_id: selectedWfId,
          workflow: wf,
        });
        deployedWfId = selectedWfId;
        const act = await activateWithRetry(toggleWorkflow, selectedWfId);
        activated = act.ok;
        deployStatus = activated
          ? 'n8n에 업데이트 및 활성화 완료'
          : `n8n에 업데이트 완료 (활성화 실패: ${act.error})`;
      } else {
        const res = await createWorkflow({ workflow: wf, activate: false });
        const newId = res?.data?.workflow_id || res?.workflow_id;
        if (newId) {
          deployedWfId = newId;
          setSelectedWfId(newId);
          const act = await activateWithRetry(toggleWorkflow, newId);
          activated = act.ok;
          deployStatus = activated
            ? 'n8n에 배포 및 활성화 완료'
            : `n8n에 배포 완료 (활성화 실패: ${act.error})`;
          refreshWorkflows();
        }
      }
    } catch (deployErr) {
      deployStatus = `배포 실패: ${deployErr}`;
    }

    const diff = result._diff || {};
    const diffParts = [
      ...(diff.modified || []).map((n) => `수정:${n}`),
      ...(diff.added || []).map((n) => `추가:${n}`),
      ...(diff.removed || []).map((n) => `삭제:${n}`),
    ];
    const patchTag =
      diffParts.length > 0
        ? ` [${diffParts.slice(0, 5).join(', ')}]`
        : '';
    const webhookInfo = (() => {
      if (!activated) return '';
      const urls = extractWebhookUrls(wf, settings.n8nUrl);
      if (urls.length === 0) return '';
      return '\n🔗 ' + urls.map((u) => `Webhook: ${u}`).join('\n🔗 ');
    })();

    const msgText =
      (result.message || '워크플로우를 만들었어요.') +
      (deployStatus ? `\n\n✅ ${deployStatus}${webhookInfo}` : '');

    addMessage({
      type: 'ai',
      text: msgText,
      tip: result.tip,
      workflow: wf,
      n8nWorkflowId: deployedWfId,
      activated,
      summary: `[워크플로우 "${wf.name || ''}" — 노드 ${wf.nodes?.length || 0}개${patchTag}] ${result.message || ''}`,
    });
    addHistory({
      id: Date.now(),
      name: wf.name || 'Unnamed',
      nodeCount: wf.nodes?.length || 0,
      message: result.message || '',
      workflow: wf,
      createdAt: new Date().toISOString(),
    });

    if (deployedWfId) {
      const webhookUrls = extractWebhookUrls(wf, settings.n8nUrl);
      const nodeNames = (wf.nodes || []).map((n) => n.name || n.type).filter(Boolean);
      setSessionWorkflows((prev) => {
        const filtered = prev.filter((sw) => sw.id !== deployedWfId);
        return [...filtered, { id: deployedWfId, name: wf.name || '', webhookUrls, nodeNames }];
      });
    }
  };

  const handleDoneManage = async (result) => {
    const { operation, target_id, target_name } = result;
    const wfId = target_id || selectedWfId;
    let opResult = '';

    if (wfId) {
      try {
        if (operation === 'activate') {
          await toggleWorkflow(wfId, true);
          opResult = `✅ "${target_name || wfId}" 활성화 완료`;
        } else if (operation === 'deactivate') {
          await toggleWorkflow(wfId, false);
          opResult = `✅ "${target_name || wfId}" 비활성화 완료`;
        } else if (operation === 'run') {
          await runWorkflow(wfId);
          opResult = `✅ "${target_name || wfId}" 실행 요청 완료`;
        } else if (operation === 'delete') {
          await deleteWorkflow(wfId);
          opResult = `✅ "${target_name || wfId}" 삭제 완료`;
          if (wfId === selectedWfId) {
            setSelectedWfId('');
            setLocalEditing(null);
            setEditingWorkflow(null);
          }
        }
        refreshWorkflows();
      } catch (e) {
        opResult = `⚠️ 작업 실패: ${e.message || e}`;
      }
    } else {
      opResult = '⚠️ 대상 워크플로우 ID를 찾을 수 없어요.';
    }

    const msgText =
      (result.message || '') + (opResult ? `\n\n${opResult}` : '');
    addMessage({ type: 'ai', text: msgText, tip: result.tip });
  };

  const sendWithMeta = async (text, imgs, meta) => {
    if (!text && !imgs) return;
    if (loading) {
      abortRef.current?.abort();
      return;
    }

    setLoading(true);
    setStreamText('');
    setProgressMsg('');
    setStreamBubble({ id: Date.now(), streaming: true });

    addMessage({ type: 'user', text, images: imgs });

    const loadedWf = editingWorkflow;
    const wfCtx = loadedWf
      ? { ...loadedWf, _n8n_id: selectedWfId || null }
      : null;

    const isConsult = mode === 'consult';

    const body = isConsult
      ? {
          message: text,
          history: chatHistory.slice(-20).map((m) => ({
            role: m.type === 'user' ? 'user' : 'assistant',
            content: m.type === 'user' ? m.text : m.text || '',
          })),
          workflow_context: wfCtx,
          model: chatModel || settings.model || null,
          ...(referenceWorkflows?.length > 0 && { reference_workflows: referenceWorkflows }),
        }
      : {
          message: text,
          history: chatHistory.slice(-20).map((m) => ({
            role: m.type === 'user' ? 'user' : 'assistant',
            content: m.type === 'user' ? m.text : m.summary || m.text || '',
          })),
          workflow_context: wfCtx,
          model: chatModel || settings.model || null,
          image: imgs?.[0] || null,
          images: imgs || null,
          ...(meta?.workflow_name && { workflow_name: meta.workflow_name }),
          ...(meta?.trigger_type && { trigger_type: meta.trigger_type }),
          ...(sessionWorkflows.length > 0 && { session_workflows: sessionWorkflows }),
          ...(referenceWorkflows?.length > 0 && { reference_workflows: referenceWorkflows }),
        };

    const ac = new AbortController();
    abortRef.current = ac;
    let raw = '';

    try {
      const resp = await (isConsult ? streamConsult(body) : streamChat(body));
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '서버 오류');
        throw new Error(errText);
      }
      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let buf = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done || ac.signal.aborted) break;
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

          if (
            data.step === 'thinking' ||
            data.step === 'llm_calling' ||
            data.step === 'progress' ||
            data.step === 'validating'
          ) {
            setProgressMsg(data.msg || '');
          } else if (data.step === 'retrying') {
            setProgressMsg(data.msg || `재시도 중... (${data.attempt || ''})`);
            setStreamText('');
            raw = '';
          } else if (
            data.step === 'validation_error' ||
            data.step === 'scope_warning' ||
            data.step === 'diff'
          ) {
            addMessage({ type: 'ai', text: data.msg, isSystem: true });
          } else if (data.step === 'token') {
            raw += data.t;
            if (isConsult) {
              setStreamText(raw);
            } else {
              const display = extractStreamDisplay(raw);
              if (display !== null) setStreamText(display);
            }
          } else if (data.step === 'done') {
            setProgressMsg('');
            const result = data.result || {};
            const action = result.action;

            if (meta?.workflow_name && result.workflow) {
              result.workflow.name = meta.workflow_name;
            }

            if (action === 'generate' || action === 'patch') {
              await handleDoneGenerate(result, loadedWf);
            } else if (action === 'manage') {
              await handleDoneManage(result);
            } else {
              addMessage({
                type: 'ai',
                text: result.content || result.message || raw,
                tip: result.tip,
              });
            }
          } else if (data.step === 'error') {
            setProgressMsg('');
            addMessage({ type: 'ai', text: `⚠️ ${data.msg}`, isError: true });
          }
        }
      }
    } catch (e) {
      if (!ac.signal.aborted) {
        addMessage({
          type: 'ai',
          text: `오류: ${e.message || e}`,
          isError: true,
        });
      }
    } finally {
      setLoading(false);
      setStreamBubble(null);
      setStreamText('');
      setProgressMsg('');
    }
  };

  return {
    loading,
    streamText,
    streamBubble,
    progressMsg,
    sendWithMeta,
    abortRef,
    sessionWorkflows,
    clearSessionWorkflows: () => setSessionWorkflows([]),
  };
}
