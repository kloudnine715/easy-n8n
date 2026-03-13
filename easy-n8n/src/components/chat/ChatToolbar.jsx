import { useState, useRef, useEffect } from 'react';
import {
  Plus,
  FolderOpen,
  Bot,
  CloudUpload,
  Bug,
  MessageSquarePlus,
  Layers,
  X,
  Pencil,
  ChevronDown,
  Search,
  Loader2,
  MessageCircle,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

const MAX_MULTI = 5;

function MultiWorkflowSelect({ workflows, selectedIds, onToggle }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center gap-2 rounded-xl font-medium',
          'bg-input/50 border border-input',
          'hover:bg-white/[0.08] hover:border-white/[0.18] transition-all',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30',
          open && 'border-primary/50 bg-white/[0.07] ring-2 ring-ring/30',
          selectedIds.length > 0 ? 'text-foreground/80' : 'text-muted-foreground',
        )}
        style={{ height: 36, paddingLeft: 12, paddingRight: 12, fontSize: 13 }}
      >
        <Layers size={14} className="text-[#6c63ff]/70" />
        <span>{selectedIds.length > 0 ? `${selectedIds.length}/${MAX_MULTI}` : '추가'}</span>
        <ChevronDown
          size={14}
          className={cn('text-muted-foreground transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          className={cn(
            'absolute z-50 mt-1.5 rounded-xl overflow-hidden',
            'bg-popover border border-white/[0.12]',
            'shadow-[0_16px_48px_rgba(0,0,0,0.6)]',
          )}
          style={{ minWidth: 320, paddingTop: 4, paddingBottom: 4 }}
        >
          <div className="px-4 py-2 text-[12px] text-white/40 font-medium">
            참고 워크플로우 수동 추가 (최대 {MAX_MULTI}개)
          </div>
          <div className="border-t border-white/[0.06] mx-3 mb-1" />
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {workflows.map((w) => {
              const checked = selectedIds.includes(w.id);
              const disabled = !checked && selectedIds.length >= MAX_MULTI;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => !disabled && onToggle(w.id)}
                  className={cn(
                    'flex items-center gap-3 w-full text-left transition-colors px-4 py-2.5 text-[14px]',
                    disabled
                      ? 'text-white/20 cursor-not-allowed'
                      : checked
                        ? 'bg-primary/[0.1] text-[#a78bfa]'
                        : 'text-foreground/70 hover:bg-accent hover:text-foreground/90',
                  )}
                >
                  <div
                    className={cn(
                      'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                      checked ? 'bg-[#6c63ff] border-[#6c63ff]' : 'border-white/20',
                    )}
                  >
                    {checked && (
                      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                        <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <span className="truncate">{w.name || `ID: ${w.id}`}</span>
                  {w.active && (
                    <span className="ml-auto text-[11px] text-green-400/60 shrink-0">활성</span>
                  )}
                </button>
              );
            })}
            {workflows.length === 0 && (
              <div className="text-muted-foreground text-center py-4 text-[14px]">
                워크플로우가 없어요
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SessionDropdown({ sessions, currentSessionId, onSwitch, onNewChat, onDelete, disabled }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = sessions.find((s) => s.id === currentSessionId);
  const others = sessions.filter((s) => s.id !== currentSessionId).slice(0, 15);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          'flex items-center gap-2 rounded-xl font-medium',
          'bg-white/[0.03] border border-white/[0.08]',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30',
          open && 'border-primary/40 bg-white/[0.06]',
          disabled
            ? 'opacity-40 cursor-not-allowed'
            : 'hover:bg-white/[0.06] hover:border-white/[0.15] transition-all text-white/60',
        )}
        style={{ height: 36, paddingLeft: 12, paddingRight: 12, fontSize: 13, maxWidth: 200 }}
      >
        <MessageCircle size={13} className="text-[#6c63ff]/60 shrink-0" />
        <span className="truncate">{current?.title || '새 채팅'}</span>
        <ChevronDown
          size={13}
          className={cn('text-white/30 transition-transform duration-200 shrink-0', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          className={cn(
            'absolute right-0 z-50 mt-1.5 rounded-xl overflow-hidden',
            'bg-popover border border-white/[0.12]',
            'shadow-[0_16px_48px_rgba(0,0,0,0.6)]',
          )}
          style={{ minWidth: 340, maxWidth: 420, paddingTop: 4, paddingBottom: 4 }}
        >
          <button
            type="button"
            onClick={() => { onNewChat(); setOpen(false); }}
            className="flex items-center gap-2.5 w-full text-left px-4 py-2.5 text-[13px] text-[#a78bfa] hover:bg-[#6c63ff]/10 transition-colors"
          >
            <MessageSquarePlus size={14} />
            <span className="font-medium">새 채팅</span>
          </button>
          <div className="border-t border-white/[0.06] mx-3 my-1" />
          <div className="px-4 py-1.5 text-[11px] text-white/30 font-medium">최근 대화</div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {others.length === 0 ? (
              <div className="text-white/25 text-center py-3 text-[13px]">다른 대화가 없어요</div>
            ) : (
              others.map((s) => (
                <div
                  key={s.id}
                  className="group/item flex items-center hover:bg-accent transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => { onSwitch(s.id); setOpen(false); }}
                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left px-4 py-2.5 text-[13px] text-white/55 hover:text-white/80 transition-colors"
                  >
                    <MessageCircle size={13} className="text-white/25 shrink-0" />
                    <span className="truncate flex-1">{s.title}</span>
                    {s.messageCount > 0 && (
                      <span className="text-[11px] text-white/20 shrink-0">{s.messageCount}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onDelete?.(s.id); }}
                    className="opacity-0 group-hover/item:opacity-100 px-3 py-2.5 text-white/25 hover:text-red-400 transition-all shrink-0"
                    title="삭제"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ChatToolbar({
  mode = 'build',
  onNewWorkflow,
  onImportFile,
  selectedWfId,
  onSelectWorkflow,
  onFindRelated,
  scanningRelated,
  selectedWfIds,
  onToggleWf,
  onSetActiveWf,
  onRemoveWf,
  workflows,
  chatModel,
  onChatModelChange,
  modelOptions,
  onDeploy,
  deploying,
  editingWorkflow,
  onAutoDebug,
  debugging,
  onNewChat,
  sessionTitle,
  sessions,
  currentSessionId,
  onSwitchSession,
  onDeleteSession,
  streaming,
}) {
  const isConsult = mode === 'consult';

  return (
    <div className="border-b border-white/[0.06] bg-[var(--bg-surface)] shrink-0" style={{ marginTop: 6 }}>
      <div
        className="flex items-center gap-2 h-[60px]"
        style={{ paddingLeft: 24, paddingRight: 24 }}
      >
        {!isConsult && (
          <>
            <Button
              size="sm"
              variant="primary"
              onClick={onNewWorkflow}
              icon={<Plus size={14} />}
            >
              새 워크플로우
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={onImportFile}
              icon={<FolderOpen size={14} />}
            >
              JSON 불러오기
            </Button>

            <div
              style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.08)', margin: '0 2px' }}
            />
          </>
        )}

        <span className="text-[13px] font-medium text-white/50 shrink-0">{isConsult ? '참고 대상' : '수정 대상'}</span>
        <Select
          value={selectedWfId}
          onChange={onSelectWorkflow}
          options={workflows.map((w) => ({ value: w.id, label: w.name }))}
          placeholder="선택"
          size="sm"
          className="w-[180px]"
        />
        <button
          type="button"
          onClick={onFindRelated}
          disabled={!selectedWfId || scanningRelated}
          title="연관 워크플로우 찾기"
          className={cn(
            'flex items-center gap-1 rounded-lg font-medium text-[12px] transition-all',
            'border px-2.5',
            selectedWfId && !scanningRelated
              ? 'bg-[#6c63ff]/10 border-[#6c63ff]/30 text-[#a78bfa] hover:bg-[#6c63ff]/20 hover:border-[#6c63ff]/50'
              : 'bg-white/[0.03] border-white/[0.06] text-white/25 cursor-not-allowed',
          )}
          style={{ height: 36 }}
        >
          {scanningRelated
            ? <Loader2 size={12} className="animate-spin" />
            : <Search size={12} />
          }
          <span>{scanningRelated ? '검색 중' : '연관 찾기'}</span>
        </button>

        <div
          style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.08)', margin: '0 2px' }}
        />

        <span className="text-[13px] font-medium text-white/50 shrink-0">{isConsult ? '멀티 참고' : '멀티 수정'}</span>
        <MultiWorkflowSelect
          workflows={workflows}
          selectedIds={selectedWfIds}
          onToggle={onToggleWf}
        />

        <div
          style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.08)', margin: '0 2px' }}
        />
        <Bot size={14} className="text-white/55 shrink-0" />
        <Select
          value={chatModel}
          onChange={onChatModelChange}
          options={modelOptions}
          placeholder="모델"
          size="sm"
          className="w-[200px]"
        />

        <div className="flex-1" />

        <SessionDropdown
          sessions={sessions || []}
          currentSessionId={currentSessionId}
          onSwitch={onSwitchSession}
          onNewChat={onNewChat}
          onDelete={onDeleteSession}
          disabled={streaming}
        />

        {!isConsult && (
          <>
            <Button
              size="sm"
              variant="secondary"
              onClick={onDeploy}
              disabled={deploying || !editingWorkflow}
              icon={<CloudUpload size={14} />}
            >
              {deploying ? '반영 중...' : 'n8n 반영'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={onAutoDebug}
              disabled={debugging || !selectedWfId}
              icon={<Bug size={14} />}
            >
              {debugging ? '디버깅 중...' : '자동 디버깅'}
            </Button>
          </>
        )}
        <Button
          size="sm"
          variant="accent"
          onClick={onNewChat}
          disabled={streaming}
          icon={<MessageSquarePlus size={14} />}
        >
          새 채팅
        </Button>
      </div>

      {selectedWfIds.length > 0 && (
        <div
          className="flex items-center gap-2 pb-3 flex-wrap"
          style={{ paddingLeft: 24, paddingRight: 24 }}
        >
          <span className="text-[12px] text-white/30 mr-1">참조 중:</span>
          {selectedWfIds.map((id) => {
            const wf = workflows.find((w) => w.id === id);
            const isActive = id === selectedWfId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSetActiveWf(id)}
                className={cn(
                  'group flex items-center gap-1.5 rounded-lg text-[13px] font-medium transition-all',
                  'border px-3 py-1.5',
                  isActive
                    ? 'bg-[#6c63ff]/15 border-[#6c63ff]/40 text-[#a78bfa]'
                    : 'bg-white/[0.03] border-white/[0.08] text-white/50 hover:text-white/70 hover:border-white/[0.15]',
                )}
              >
                {isActive && <Pencil size={11} className="shrink-0" />}
                <span className="truncate max-w-[140px]">{wf?.name || id}</span>
                <span
                  role="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveWf(id);
                  }}
                  className="ml-0.5 opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity"
                >
                  <X size={12} />
                </span>
              </button>
            );
          })}
          {selectedWfIds.length > 1 && (
            <span className="text-[12px] text-white/30 ml-1">
              클릭하여 {isConsult ? '참고' : '수정'} 대상 전환
            </span>
          )}
        </div>
      )}
    </div>
  );
}
