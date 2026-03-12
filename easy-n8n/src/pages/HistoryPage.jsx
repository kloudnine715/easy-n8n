import { useState, useCallback } from 'react';
import { Trash2, Download, GitBranch, ChevronRight, MessageCircle, Sparkles, Pencil, Check, X } from 'lucide-react';
import { save } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import { cn } from '@/lib/utils';
import { useAppStore } from '../store/appStore';
import { useChatSessionStore } from '../store/chatSessionStore';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { useNavigate } from 'react-router-dom';

function SessionCard({ session, isCurrent, onSwitch, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState(session.title);

  const commit = () => {
    const trimmed = editVal.trim();
    if (trimmed && trimmed !== session.title) onRename(session.id, trimmed);
    setEditing(false);
  };

  return (
    <Card padding={false} hover className="group" style={{ padding: '16px 28px' }}>
      <div className="flex items-center gap-5">
        <div
          className={cn(
            'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
            isCurrent
              ? session.mode === 'consult' ? 'bg-[#22d3a0]/15' : 'bg-[#6c63ff]/15'
              : 'bg-white/[0.04]',
          )}
        >
          {session.mode === 'consult'
            ? <MessageCircle size={18} className={isCurrent ? 'text-[#22d3a0]' : 'text-white/30'} />
            : <Sparkles size={18} className={isCurrent ? 'text-[#a78bfa]' : 'text-white/30'} />}
        </div>

        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => !editing && onSwitch(session.id)}>
          {editing ? (
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <input
                autoFocus
                className="bg-white/[0.06] border border-white/[0.15] rounded-lg px-3 py-1.5 text-[15px] text-white/85 outline-none focus:border-[#6c63ff]/50 w-full"
                value={editVal}
                onChange={(e) => setEditVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commit();
                  if (e.key === 'Escape') setEditing(false);
                }}
              />
              <button onClick={commit} className="text-green-400/70 hover:text-green-400 transition-colors">
                <Check size={16} />
              </button>
              <button onClick={() => setEditing(false)} className="text-white/30 hover:text-white/60 transition-colors">
                <X size={16} />
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="text-[16px] font-semibold text-white/85 truncate">
                  {session.title}
                </span>
                {isCurrent && <Badge variant="success">현재</Badge>}
                {session.messageCount > 0 && (
                  <span className="text-[12px] text-white/30">{session.messageCount}개 메시지</span>
                )}
              </div>
              <div className="text-[13px] text-white/35 mt-1">
                {formatDate(session.updatedAt || session.createdAt)}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); setEditVal(session.title); setEditing(true); }}
            className="p-2 rounded-lg hover:bg-white/[0.06] text-white/30 hover:text-white/60 transition-all"
            title="이름 변경"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(session.id); }}
            className="p-2 rounded-lg hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-all"
            title="삭제"
          >
            <Trash2 size={14} />
          </button>
        </div>

        <ChevronRight
          size={16}
          className="text-white/20 group-hover:text-white/40 transition-colors shrink-0 cursor-pointer"
          onClick={() => onSwitch(session.id)}
        />
      </div>
    </Card>
  );
}

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);

  if (diffMin < 1) return '방금 전';
  if (diffMin < 60) return `${diffMin}분 전`;
  if (diffHr < 24) return `${diffHr}시간 전`;
  return d.toLocaleDateString('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function HistoryPage() {
  const { history, clearHistory } = useAppStore();
  const { sessions, currentSessionId, switchSession, renameSession, deleteSession } = useChatSessionStore();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [tab, setTab] = useState('sessions');

  const handleExport = async (wf) => {
    const filePath = await save({
      defaultPath: `${wf.name || 'workflow'}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (!filePath) return;
    await writeTextFile(filePath, JSON.stringify(wf, null, 2));
  };

  const handleSessionSwitch = useCallback(async (id) => {
    const target = sessions.find((s) => s.id === id);
    await switchSession(id);
    navigate(target?.mode === 'consult' ? '/consult' : '/chat');
  }, [switchSession, navigate, sessions]);

  const handleSessionDelete = useCallback(async (id) => {
    await deleteSession(id);
  }, [deleteSession]);

  const sessionCount = sessions.length;
  const workflowCount = history.length;

  return (
    <div className="flex flex-col h-full" style={{ paddingBottom: 10 }}>
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between h-[72px] border-b border-white/[0.06] bg-[var(--bg-surface)] shrink-0"
        style={{ paddingLeft: 56, paddingRight: 56, marginTop: 6 }}
      >
        <div className="flex items-center gap-6">
          <h1 className="text-[22px] font-bold text-white">히스토리</h1>
          <div className="flex items-center gap-1 bg-white/[0.03] rounded-xl p-1 border border-white/[0.06]">
            <button
              onClick={() => setTab('sessions')}
              className={cn(
                'px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all',
                tab === 'sessions'
                  ? 'bg-[#6c63ff]/15 text-[#a78bfa]'
                  : 'text-white/40 hover:text-white/60',
              )}
            >
              채팅 세션 {sessionCount > 0 && <span className="ml-1 text-[11px] opacity-60">{sessionCount}</span>}
            </button>
            <button
              onClick={() => setTab('workflows')}
              className={cn(
                'px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all',
                tab === 'workflows'
                  ? 'bg-[#6c63ff]/15 text-[#a78bfa]'
                  : 'text-white/40 hover:text-white/60',
              )}
            >
              워크플로우 {workflowCount > 0 && <span className="ml-1 text-[11px] opacity-60">{workflowCount}</span>}
            </button>
          </div>
        </div>
        {tab === 'workflows' && history.length > 0 && (
          <Button
            size="xs"
            variant="danger"
            onClick={() => setConfirmClear(true)}
            icon={<Trash2 size={12} />}
          >
            전체 삭제
          </Button>
        )}
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto">
        {tab === 'sessions' ? (
          sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center gap-3 h-full">
              <div className="text-[48px] leading-none">💬</div>
              <div className="text-[20px] font-semibold text-white/55 mt-2">채팅 기록이 없어요</div>
              <div className="text-[16px] text-white/50">AI 채팅을 시작하면 자동으로 저장됩니다</div>
            </div>
          ) : (
            <div className="py-8" style={{ paddingLeft: 56, paddingRight: 56 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {sessions.map((s) => (
                  <SessionCard
                    key={s.id}
                    session={s}
                    isCurrent={s.id === currentSessionId}
                    onSwitch={handleSessionSwitch}
                    onRename={renameSession}
                    onDelete={handleSessionDelete}
                  />
                ))}
              </div>
            </div>
          )
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center gap-3 h-full">
            <div className="text-[48px] leading-none">📋</div>
            <div className="text-[20px] font-semibold text-white/55 mt-2">히스토리가 없어요</div>
            <div className="text-[16px] text-white/50">AI 채팅에서 워크플로우를 생성하면 여기에 기록됩니다</div>
          </div>
        ) : (
          <div className="py-10" style={{ paddingLeft: 56, paddingRight: 56 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {history.map((entry) => (
                <Card
                  key={entry.id}
                  padding={false}
                  hover
                  className="group"
                  style={{ padding: '18px 28px' }}
                  onClick={() => setSelected(entry)}
                >
                  <div className="flex items-center gap-5">
                    <div className="w-11 h-11 rounded-xl bg-[#6c63ff]/10 flex items-center justify-center shrink-0">
                      <GitBranch size={18} className="text-[#a78bfa]/70" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <span className="text-[17px] font-semibold text-white/85 truncate">{entry.name}</span>
                        <Badge variant="info">노드 {entry.nodeCount}개</Badge>
                      </div>
                      <div className="text-[15px] text-white/50 mt-2 truncate leading-relaxed">{entry.message}</div>
                    </div>
                    <div className="flex items-center gap-5">
                      <span className="text-[15px] text-white/50 tabular-nums whitespace-nowrap">
                        {formatDate(new Date(entry.createdAt).getTime())}
                      </span>
                      <ChevronRight size={16} className="text-white/35 group-hover:text-white/50 transition-colors" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Detail modal ── */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>닫기</Button>
            <Button
              variant="primary"
              onClick={() => selected && handleExport(selected.workflow)}
              icon={<Download size={14} />}
            >
              JSON 다운로드
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-5">
            <p className="text-[16px] text-white/50 leading-relaxed">{selected.message}</p>
            <pre className="text-[13px] text-white/50 bg-white/[0.03] rounded-xl p-5 overflow-auto max-h-[400px] leading-relaxed">
              {JSON.stringify(selected.workflow, null, 2)}
            </pre>
          </div>
        )}
      </Modal>

      {/* ── Confirm clear ── */}
      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="히스토리 초기화"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmClear(false)}>취소</Button>
            <Button
              variant="danger"
              onClick={() => {
                clearHistory();
                setConfirmClear(false);
              }}
            >
              전체 삭제
            </Button>
          </>
        }
      >
        <p className="text-[16px] text-white/55 leading-relaxed">
          모든 생성 히스토리를 삭제할까요?
          <br />이 작업은 되돌릴 수 없습니다.
        </p>
      </Modal>
    </div>
  );
}
