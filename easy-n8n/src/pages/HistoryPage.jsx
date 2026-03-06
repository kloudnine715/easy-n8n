import { useState } from 'react';
import { Trash2, Download, GitBranch, Clock, ChevronRight } from 'lucide-react';
import { save } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import { cn } from '@/lib/utils';
import { useAppStore } from '../store/appStore';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';

export default function HistoryPage() {
  const { history, clearHistory } = useAppStore();
  const [selected, setSelected] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleExport = async (wf) => {
    const filePath = await save({
      defaultPath: `${wf.name || 'workflow'}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (!filePath) return;
    await writeTextFile(filePath, JSON.stringify(wf, null, 2));
  };

  const formatDate = (iso) => {
    const d = new Date(iso);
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
  };

  return (
    <div className="flex flex-col h-full" style={{ paddingBottom: 10 }}>
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between h-[72px] border-b border-white/[0.06] bg-[var(--bg-surface)] shrink-0"
        style={{ paddingLeft: 56, paddingRight: 56, marginTop: 6 }}
      >
        <div className="flex items-baseline gap-3">
          <h1 className="text-[22px] font-bold text-white">히스토리</h1>
          {history.length > 0 && (
            <span className="text-[15px] text-white/50 font-medium">
              {history.length}개
            </span>
          )}
        </div>
        {history.length > 0 && (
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
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center gap-3 h-full">
            <div className="text-[48px] leading-none">📋</div>
            <div className="text-[20px] font-semibold text-white/55 mt-2">
              히스토리가 없어요
            </div>
            <div className="text-[16px] text-white/50">
              AI 채팅에서 워크플로우를 생성하면 여기에 기록됩니다
            </div>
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
                        <span className="text-[17px] font-semibold text-white/85 truncate">
                          {entry.name}
                        </span>
                        <Badge variant="info">노드 {entry.nodeCount}개</Badge>
                      </div>
                      <div className="text-[15px] text-white/50 mt-2 truncate leading-relaxed">
                        {entry.message}
                      </div>
                    </div>

                    <div className="flex items-center gap-5">
                      <span className="text-[15px] text-white/50 tabular-nums whitespace-nowrap">
                        {formatDate(entry.createdAt)}
                      </span>
                      <ChevronRight
                        size={16}
                        className="text-white/35 group-hover:text-white/50 transition-colors"
                      />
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
            <Button variant="secondary" onClick={() => setSelected(null)}>
              닫기
            </Button>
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
            <p className="text-[16px] text-white/50 leading-relaxed">
              {selected.message}
            </p>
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
            <Button variant="secondary" onClick={() => setConfirmClear(false)}>
              취소
            </Button>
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
