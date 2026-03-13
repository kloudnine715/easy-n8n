import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, StopCircle, X, Sparkles, ArrowRight } from 'lucide-react';
import { open as openFile } from '@tauri-apps/plugin-dialog';
import { readTextFile } from '@tauri-apps/plugin-fs';
import { toast } from '../store/toastStore';
import { cn } from '@/lib/utils';
import { useAppStore } from '../store/appStore';
import { useChatSessionStore } from '../store/chatSessionStore';
import { getWorkflows, getWorkflow, getModels, createWorkflow, getRelatedWorkflows } from '../api/client';
import { Button } from '../components/ui/Button';
import { UserBubble, AiBubble } from '../components/chat/ChatBubbles';
import { ChatToolbar } from '../components/chat/ChatToolbar';
import { NewWorkflowModal } from '../components/chat/NewWorkflowModal';
import { ImportPreviewModal } from '../components/chat/ImportPreviewModal';
import { useChatStream, compressImage } from '../hooks/useChatStream';
import { useWorkflowActions } from '../hooks/useWorkflowActions';

const BUILD_SUGGESTIONS = [
  '매일 아침 AI 뉴스 요약해서 이메일로 보내줘',
  'Slack 메시지를 ChatGPT로 자동 분석하는 워크플로우',
  '구글 시트 변경 시 자동으로 알림 보내기',
  '웹훅 데이터를 DB에 자동으로 저장하는 플로우',
];

const CONSULT_SUGGESTIONS = [
  '이 워크플로우 구조를 분석해서 설명해줘',
  'Notion과 Slack을 연동하는 자동화 가능할까?',
  '워크플로우 에러가 자주 나는 원인이 뭘까?',
  '이 워크플로우의 상세 문서를 작성해줘',
];

export default function ChatPage({ mode = 'build' }) {
  const {
    settings,
    setLastWorkflow,
    setEditingWorkflow,
    addHistory,
  } = useAppStore();

  const {
    messages: chatHistory,
    addMessage,
    popLastMessage,
    truncateMessages: truncateChat,
    hydrated: sessionHydrated,
    init: initSessions,
    activateMode,
    newChat,
    sessions,
    currentSessionId,
    switchSession,
    deleteSession,
    getCurrentTitle,
    getSessionsForMode,
  } = useChatSessionStore();

  const [input, setInput] = useState('');
  const [attachedImages, setAttachedImages] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [selectedWfId, setSelectedWfId] = useState('');
  const [selectedWfIds, setSelectedWfIds] = useState([]);
  const [loadedWfs, setLoadedWfs] = useState({});
  const [localEditing, setLocalEditing] = useState(null);
  const [chatModel, setChatModel] = useState(settings.model || 'claude-sonnet-4-6');
  const [modelOptions, setModelOptions] = useState([]);
  const [newWfOpen, setNewWfOpen] = useState(false);
  const [importedWf, setImportedWf] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importDeploying, setImportDeploying] = useState(false);
  const [pendingWfMeta, setPendingWfMeta] = useState(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const referenceWorkflows = selectedWfIds
    .filter((id) => id !== selectedWfId && loadedWfs[id])
    .map((id) => ({ id, name: loadedWfs[id]?.name || '', workflow: loadedWfs[id] }));

  const clearChat = useCallback(() => {
    const { messages, _flushSave, currentSessionId } = useChatSessionStore.getState();
    useChatSessionStore.setState({ messages: [] });
    _flushSave([]);
  }, []);

  const isConsult = mode === 'consult';
  const SUGGESTIONS = isConsult ? CONSULT_SUGGESTIONS : BUILD_SUGGESTIONS;

  // ── Hooks ──
  const stream = useChatStream({
    chatHistory,
    addMessage,
    settings,
    chatModel,
    editingWorkflow: localEditing,
    selectedWfId,
    setLastWorkflow,
    setEditingWorkflow,
    setLocalEditing,
    addHistory,
    setSelectedWfId,
    setWorkflows,
    referenceWorkflows,
    mode,
  });

  const actions = useWorkflowActions({
    selectedWfId,
    editingWorkflow: localEditing,
    chatHistory,
    addMessage,
    truncateChat,
    setLocalEditing,
    setEditingWorkflow,
    setLastWorkflow,
    setSelectedWfId,
    setWorkflows,
    settings,
  });

  const modeSessions = getSessionsForMode(mode);

  // ── Init sessions ──
  useEffect(() => {
    if (!sessionHydrated) {
      initSessions(mode);
    } else {
      activateMode(mode);
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Init workflows & models (retry while empty) ──
  useEffect(() => {
    let cancelled = false;
    let wfTimer, modelTimer;

    const loadWorkflows = () => {
      getWorkflows()
        .then((d) => {
          if (cancelled) return;
          const list = d.data?.workflows || [];
          setWorkflows(list);
          if (list.length === 0) wfTimer = setTimeout(loadWorkflows, 3000);
        })
        .catch((e) => {
          if (cancelled) return;
          console.warn('워크플로우 목록 로드 실패:', e);
          wfTimer = setTimeout(loadWorkflows, 3000);
        });
    };

    const loadModels = () => {
      getModels()
        .then((d) => {
          if (cancelled) return;
          const ids = d.data?.models || [];
          setModelOptions(ids.map((id) => ({ value: id, label: id })));
          if (ids.length === 0) modelTimer = setTimeout(loadModels, 3000);
        })
        .catch((e) => {
          if (cancelled) return;
          console.warn('모델 목록 로드 실패:', e);
          modelTimer = setTimeout(loadModels, 3000);
        });
    };

    loadWorkflows();
    loadModels();

    return () => { cancelled = true; clearTimeout(wfTimer); clearTimeout(modelTimer); };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, stream.streamText]);

  const [scanningRelated, setScanningRelated] = useState(false);

  // ── New Chat (replaces reset) ──
  const handleNewChat = useCallback(async () => {
    if (chatHistory.length === 0 && !stream.streamBubble) return;
    await newChat(mode);
    stream.clearSessionWorkflows();
    setSelectedWfIds([]);
    setLoadedWfs({});
    setSelectedWfId('');
    setLocalEditing(null);
    setEditingWorkflow(null);
    setChatModel(settings.model || 'claude-sonnet-4-6');
  }, [newChat, mode, stream, setEditingWorkflow, settings.model, chatHistory]);

  // ── Session switch ──
  const handleSwitchSession = useCallback(async (sessionId) => {
    await switchSession(sessionId);
    stream.clearSessionWorkflows();
    setSelectedWfIds([]);
    setLoadedWfs({});
    setSelectedWfId('');
    setLocalEditing(null);
    setEditingWorkflow(null);
  }, [switchSession, stream, setEditingWorkflow]);

  // ── Workflow selection (primary target) ──
  const selectWorkflow = useCallback(
    async (id) => {
      setSelectedWfId(id);
      if (!id) {
        setLocalEditing(null);
        setEditingWorkflow(null);
        setSelectedWfIds([]);
        setLoadedWfs({});
        return;
      }
      try {
        const d = await getWorkflow(id);
        const wf = d.data?.workflow;
        setLocalEditing(wf);
        setEditingWorkflow(wf);

        if (wf) {
          const nodes = wf.nodes || [];
          const nodeTypes = [...new Set(nodes.map((n) => n.type?.replace('n8n-nodes-base.', '') || n.name))];
          const triggers = nodes.filter(
            (n) =>
              n.type?.includes('Trigger') ||
              n.type?.includes('trigger') ||
              n.type?.includes('webhook'),
          );
          const triggerNames = triggers
            .map((n) => n.name || n.type?.replace('n8n-nodes-base.', ''))
            .join(', ');

          addMessage({
            type: 'ai',
            text: [
              `📋 **${wf.name || '워크플로우'}** 분석 완료`,
              '',
              `• 노드: ${nodes.length}개 (${nodeTypes.slice(0, 6).join(', ')}${nodeTypes.length > 6 ? ` 외 ${nodeTypes.length - 6}개` : ''})`,
              triggers.length > 0 ? `• 트리거: ${triggerNames}` : '• 트리거: 없음',
              `• 상태: ${wf.active ? '활성화 중' : '비활성화'}`,
              '',
              isConsult ? '궁금한 점을 질문해주세요!' : '수정할 내용을 알려주세요!',
            ].join('\n'),
          });
        }

        setLoadedWfs({ [id]: wf });
        setSelectedWfIds([id]);
      } catch (e) {
        console.warn('워크플로우 로드 실패:', e);
      }
    },
    [setEditingWorkflow, addMessage],
  );

  // ── Find related workflows (on-demand) ──
  const findRelatedWorkflows = useCallback(
    async () => {
      if (!selectedWfId) return;
      setScanningRelated(true);
      addMessage({ type: 'ai', text: '🔍 관련 워크플로우를 검색하고 있어요...' });
      try {
        const rel = await getRelatedWorkflows(selectedWfId);
        const related = rel.data?.related || [];
        const newLoadedWfs = { ...loadedWfs };
        const newSelectedIds = [...selectedWfIds];

        for (const r of related.slice(0, 4)) {
          if (newLoadedWfs[r.id]) continue;
          try {
            const rd = await getWorkflow(r.id);
            const rwf = rd.data?.workflow;
            if (rwf) {
              newLoadedWfs[r.id] = rwf;
              if (!newSelectedIds.includes(r.id)) newSelectedIds.push(r.id);
            }
          } catch (e) {
            console.warn(`연관 워크플로우 ${r.id} 로드 실패:`, e);
          }
        }

        popLastMessage();

        if (related.length > 0) {
          const lines = related.slice(0, 4).map((r) => {
            const dir = r.direction === 'outgoing' ? '→ 호출하는' : '← 호출받는';
            return `  • ${r.name || r.id} (${dir} 워크플로우)`;
          });
          addMessage({
            type: 'ai',
            text: [`🔗 연결된 워크플로우 ${related.length}개 감지:`, ...lines].join('\n'),
          });
        } else {
          addMessage({ type: 'ai', text: '연결된 워크플로우가 없습니다.' });
        }

        setLoadedWfs(newLoadedWfs);
        setSelectedWfIds(newSelectedIds);
      } catch (e) {
        popLastMessage();
        addMessage({ type: 'ai', text: '⚠️ 관련 워크플로우 검색에 실패했어요.' });
      } finally {
        setScanningRelated(false);
      }
    },
    [selectedWfId, selectedWfIds, loadedWfs, addMessage, popLastMessage],
  );

  // ── Multi-select: switch active target ──
  const setActiveWf = useCallback(
    async (id) => {
      if (id === selectedWfId) return;
      setSelectedWfId(id);
      if (loadedWfs[id]) {
        setLocalEditing(loadedWfs[id]);
        setEditingWorkflow(loadedWfs[id]);
      } else {
        try {
          const d = await getWorkflow(id);
          const wf = d.data?.workflow;
          setLocalEditing(wf);
          setEditingWorkflow(wf);
          setLoadedWfs((prev) => ({ ...prev, [id]: wf }));
        } catch (e) {
          console.warn('워크플로우 로드 실패:', e);
        }
      }
    },
    [selectedWfId, loadedWfs, setEditingWorkflow],
  );

  // ── Multi-select: toggle workflow ──
  const toggleWf = useCallback(
    async (id) => {
      if (selectedWfIds.includes(id)) {
        const remaining = selectedWfIds.filter((wid) => wid !== id);
        setSelectedWfIds(remaining);
        setLoadedWfs((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        if (id === selectedWfId) {
          if (remaining.length > 0) {
            setActiveWf(remaining[0]);
          } else {
            setSelectedWfId('');
            setLocalEditing(null);
            setEditingWorkflow(null);
          }
        }
      } else {
        if (selectedWfIds.length >= 5) return;
        try {
          const d = await getWorkflow(id);
          const wf = d.data?.workflow;
          setLoadedWfs((prev) => ({ ...prev, [id]: wf }));
          setSelectedWfIds((prev) => [...prev, id]);
          if (!selectedWfId) {
            setSelectedWfId(id);
            setLocalEditing(wf);
            setEditingWorkflow(wf);
          }
        } catch (e) {
          console.warn('워크플로우 로드 실패:', e);
        }
      }
    },
    [selectedWfIds, selectedWfId, setActiveWf, setEditingWorkflow],
  );

  // ── Multi-select: remove workflow ──
  const removeWf = useCallback(
    (id) => {
      const remaining = selectedWfIds.filter((wid) => wid !== id);
      setSelectedWfIds(remaining);
      setLoadedWfs((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      if (id === selectedWfId) {
        if (remaining.length > 0) {
          setActiveWf(remaining[0]);
        } else {
          setSelectedWfId('');
          setLocalEditing(null);
          setEditingWorkflow(null);
        }
      }
    },
    [selectedWfIds, selectedWfId, setActiveWf, setEditingWorkflow],
  );

  // ── Image paste ──
  const onPaste = async (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) =>
      i.type.startsWith('image/'),
    );
    if (!item) return;
    e.preventDefault();
    if (attachedImages.length >= 3) return;
    const file = item.getAsFile();
    if (!file) return;
    const b64 = await compressImage(file);
    setAttachedImages((prev) => (prev.length >= 3 ? prev : [...prev, b64]));
  };

  // ── Send ──
  const send = () => {
    const text = input.trim();
    const imgs =
      attachedImages.length > 0 ? attachedImages : null;
    if (!text && !imgs) return;
    setInput('');
    setAttachedImages([]);
    stream.sendWithMeta(text, imgs, pendingWfMeta);
    setPendingWfMeta(null);
  };

  // ── New workflow submit ──
  const handleNewWfSubmit = async ({ name, trigger, desc }) => {
    await newChat();
    stream.clearSessionWorkflows();
    setLocalEditing(null);
    setEditingWorkflow(null);
    setSelectedWfId('');
    setSelectedWfIds([]);
    setLoadedWfs({});
    setChatModel(settings.model || 'claude-sonnet-4-6');
    setNewWfOpen(false);

    const prompt = [
      name && `워크플로우 이름: ${name}`,
      trigger && `트리거: ${trigger}`,
      desc,
    ]
      .filter(Boolean)
      .join('\n');

    setTimeout(() => {
      stream.sendWithMeta(prompt, null, {
        workflow_name: name,
        trigger_type: trigger,
      });
    }, 100);
  };

  // ── Import ──
  const handleImportFile = async () => {
    const filePath = await openFile({
      filters: [{ name: 'JSON', extensions: ['json'] }],
      multiple: false,
    });
    if (!filePath) return;
    try {
      const text = await readTextFile(filePath);
      let json = JSON.parse(text);
      if (json.workflow) json = json.workflow;
      if (Array.isArray(json)) json = json[0];
      if (!json || !json.nodes) {
        toast.warn('유효한 n8n 워크플로우 JSON이 아니에요.');
        return;
      }
      setImportedWf(json);
      setImportOpen(true);
    } catch {
      toast.error('JSON 파싱에 실패했어요. 파일을 확인해 주세요.');
    }
  };

  const handleDeployImported = async () => {
    if (!importedWf) return;
    setImportDeploying(true);
    try {
      await createWorkflow({ workflow: importedWf, activate: false });
      setImportOpen(false);
      setImportedWf(null);
      getWorkflows()
        .then((d) => setWorkflows(d.data?.workflows || []))
        .catch((e) => console.warn('워크플로우 새로고침 실패:', e));
      toast.success(`"${importedWf.name || '워크플로우'}" 배포 완료!`);
    } catch (err) {
      toast.error('배포 실패: ' + err);
    } finally {
      setImportDeploying(false);
    }
  };

  // ── Derived ──
  const isEmpty = chatHistory.length === 0 && !stream.streamBubble;

  const lastWorkflowIdx = (() => {
    for (let i = chatHistory.length - 1; i >= 0; i--) {
      if (chatHistory[i].workflow) return i;
    }
    return -1;
  })();

  if (!sessionHydrated) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-6 h-6 rounded-full border-2 border-[#6c63ff]/60 border-t-transparent animate-spin" />
      </div>
    );
  }

  // ── Render ──
  return (
    <div className="flex flex-col h-full">
      {/* ── Top bar ── */}
      <ChatToolbar
        mode={mode}
        onNewWorkflow={() => setNewWfOpen(true)}
        onImportFile={handleImportFile}
        selectedWfId={selectedWfId}
        onSelectWorkflow={selectWorkflow}
        onFindRelated={findRelatedWorkflows}
        scanningRelated={scanningRelated}
        selectedWfIds={selectedWfIds}
        onToggleWf={toggleWf}
        onSetActiveWf={setActiveWf}
        onRemoveWf={removeWf}
        workflows={workflows}
        chatModel={chatModel}
        onChatModelChange={setChatModel}
        modelOptions={modelOptions}
        onDeploy={actions.handleDeploy}
        deploying={actions.deploying}
        editingWorkflow={localEditing}
        onAutoDebug={actions.handleAutoDebug}
        debugging={actions.debugging}
        onNewChat={handleNewChat}
        sessionTitle={getCurrentTitle()}
        sessions={modeSessions}
        currentSessionId={currentSessionId}
        onSwitchSession={handleSwitchSession}
        onDeleteSession={deleteSession}
        streaming={stream.loading}
      />

      {/* ── Messages area ── */}
      <div className="flex-1 overflow-y-auto" style={{ paddingTop: 12 }}>
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center h-full px-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6c63ff] to-[#a78bfa] flex items-center justify-center shadow-[0_0_40px_rgba(108,99,255,0.35)] mb-6">
              <Sparkles size={28} className="text-white" />
            </div>
            <h2 className="text-[22px] font-bold text-white mb-2">
              {isConsult ? '무엇이 궁금하세요?' : '무엇을 만들까요?'}
            </h2>
            <p className="text-[17px] text-white/50 mb-10 text-center max-w-md">
              {isConsult
                ? 'n8n 워크플로우에 대해 질문하거나 분석·조언을 받아보세요'
                : '자연어로 설명하면 n8n 워크플로우를 자동으로 만들어드려요'}
            </p>
            <div
              className="grid grid-cols-2 gap-3 w-full max-w-[820px]"
              style={{ gridAutoRows: '1fr' }}
            >
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setInput(s);
                    inputRef.current?.focus();
                  }}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl text-left',
                    'bg-white/[0.03] hover:bg-white/[0.06]',
                    'border border-white/[0.07] hover:border-white/[0.14]',
                    'transition-all duration-200',
                  )}
                  style={{
                    paddingLeft: 24,
                    paddingRight: 24,
                    paddingTop: 20,
                    paddingBottom: 20,
                  }}
                >
                  <ArrowRight
                    size={14}
                    className="text-[#6c63ff]/60 group-hover:text-[#6c63ff] shrink-0 transition-colors"
                  />
                  <span className="text-[14px] text-white/50 group-hover:text-white/80 transition-colors">
                    {s}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div
            className="py-10"
            style={{
              paddingLeft: 56,
              paddingRight: 56,
              display: 'flex',
              flexDirection: 'column',
              gap: 48,
            }}
          >
            {chatHistory.map((msg, i) =>
              msg.type === 'user' ? (
                <UserBubble
                  key={i}
                  text={msg.text}
                  images={msg.images || (msg.image ? [msg.image] : [])}
                />
              ) : (
                <AiBubble
                  key={i}
                  text={msg.text}
                  workflow={msg.workflow}
                  tip={msg.tip}
                  n8nWorkflowId={msg.n8nWorkflowId}
                  activated={msg.activated}
                  canRevert={!!msg.workflow && i !== lastWorkflowIdx}
                  onRevert={() => actions.handleRevert(i)}
                  reverting={actions.reverting}
                />
              ),
            )}
            {stream.progressMsg && !stream.streamText && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06] animate-pulse">
                <div className="w-5 h-5 rounded-full border-2 border-[#6c63ff]/60 border-t-transparent animate-spin shrink-0" />
                <span className="text-[15px] text-white/50">
                  {stream.progressMsg}
                </span>
              </div>
            )}
            {stream.streamBubble && (
              <AiBubble text={stream.streamText} streaming />
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* ── Input area ── */}
      <div
        className="shrink-0 border-t border-white/[0.06] bg-[var(--bg-surface)]"
        style={{ marginBottom: 6 }}
      >
        <div
          style={{
            paddingLeft: 56,
            paddingRight: 56,
            paddingTop: 16,
            paddingBottom: 0,
          }}
        >
          {attachedImages.length > 0 && (
            <div className="mb-4 flex items-center gap-3">
              {attachedImages.map((img, idx) => (
                <div key={idx} className="relative">
                  <img
                    src={img}
                    alt=""
                    className="h-20 w-20 object-cover rounded-xl border border-white/[0.1]"
                  />
                  <button
                    onClick={() =>
                      setAttachedImages((prev) =>
                        prev.filter((_, i) => i !== idx),
                      )
                    }
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[var(--bg-base)] border border-white/20 flex items-center justify-center text-white/50 hover:text-white hover:bg-[#f43f5e]/70 transition-all"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              {attachedImages.length < 3 && (
                <span className="text-[13px] text-white/30 ml-1">
                  {attachedImages.length}/3
                </span>
              )}
            </div>
          )}

          <div className="flex gap-3 items-stretch">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                rows={1}
                className={cn(
                  'w-full px-5 rounded-xl text-[16px] leading-relaxed resize-none',
                  'bg-white/[0.04] border border-white/[0.1]',
                  'text-white/90 placeholder:text-white/35',
                  'focus:outline-none focus:border-[#6c63ff]/50 focus:bg-white/[0.06]',
                  'focus:ring-2 focus:ring-[#6c63ff]/15',
                  'transition-all duration-200',
                )}
                style={{
                  minHeight: 48,
                  maxHeight: 180,
                  overflowY: 'auto',
                  paddingTop: 13,
                  paddingBottom: 13,
                  paddingLeft: 18,
                }}
                placeholder={isConsult ? 'n8n에 대해 질문하거나 워크플로우 분석을 요청하세요...' : '워크플로우를 설명하거나 질문하세요...'}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height =
                    Math.min(e.target.scrollHeight, 180) + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                onPaste={onPaste}
              />
            </div>
            <Button
              variant={stream.loading ? 'danger' : 'primary'}
              size="lg"
              onClick={stream.loading ? () => stream.abortRef.current?.abort() : send}
              icon={
                stream.loading ? (
                  <StopCircle size={18} />
                ) : (
                  <Send size={18} />
                )
              }
              className="shrink-0"
            >
              {stream.loading ? '취소' : '전송'}
            </Button>
          </div>
        </div>
        <div
          className="flex items-center gap-4 text-[15px] text-white/50 select-none"
          style={{
            paddingLeft: 56,
            paddingRight: 56,
            paddingTop: 2,
            paddingBottom: 10,
          }}
        >
          <span>
            <kbd className="text-white/50 font-medium">Enter</kbd> 전송
          </span>
          <span>
            <kbd className="text-white/50 font-medium">Shift+Enter</kbd>{' '}
            줄바꿈
          </span>
          <span>
            <kbd className="text-white/50 font-medium">Ctrl+V</kbd> 이미지
            (최대 3장)
          </span>
        </div>
      </div>

      {/* ── Modals (build mode only) ── */}
      {!isConsult && (
        <>
          <NewWorkflowModal
            open={newWfOpen}
            onClose={() => setNewWfOpen(false)}
            onSubmit={handleNewWfSubmit}
          />
          <ImportPreviewModal
            open={importOpen}
            onClose={() => {
              setImportOpen(false);
              setImportedWf(null);
            }}
            workflow={importedWf}
            deploying={importDeploying}
            onDeploy={handleDeployImported}
          />
        </>
      )}
    </div>
  );
}
