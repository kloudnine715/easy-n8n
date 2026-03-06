import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { save } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import {
  RefreshCw,
  Play,
  Pencil,
  Trash2,
  Power,
  PowerOff,
  Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getWorkflows,
  deleteWorkflow,
  toggleWorkflow,
  runWorkflow,
} from '../api/client';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { useAppStore } from '../store/appStore';
import { useNavigate } from 'react-router-dom';

export default function WorkflowsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { setEditingWorkflow } = useAppStore();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [runResult, setRunResult] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['workflows'],
    queryFn: getWorkflows,
  });
  const workflows = data?.data?.workflows || [];

  const deleteMut = useMutation({
    mutationFn: (id) => deleteWorkflow(id),
    onSuccess: () => {
      qc.invalidateQueries(['workflows']);
      setDeleteTarget(null);
    },
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, active }) => toggleWorkflow(id, active),
    onSuccess: () => qc.invalidateQueries(['workflows']),
  });

  const runMut = useMutation({
    mutationFn: (id) => runWorkflow(id),
    onSuccess: (d) => setRunResult(d.data?.execution || d.execution || {}),
  });

  const handleEdit = (wf) => {
    setEditingWorkflow(wf);
    navigate('/chat');
  };

  const handleExport = async (wf) => {
    const filePath = await save({
      defaultPath: `${wf.name || 'workflow'}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (!filePath) return;
    await writeTextFile(filePath, JSON.stringify(wf, null, 2));
  };

  return (
    <div className="flex flex-col h-full" style={{ paddingBottom: 6 }}>
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between h-[72px] border-b border-white/[0.06] bg-[var(--bg-surface)] shrink-0"
        style={{ paddingLeft: 56, paddingRight: 56, marginTop: 6 }}
      >
        <div className="flex items-baseline gap-3">
          <h1 className="text-[22px] font-bold text-white">워크플로우</h1>
          {!isLoading && workflows.length > 0 && (
            <span className="text-[15px] text-white/50 font-medium">
              {workflows.length}개
            </span>
          )}
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={refetch}
          icon={<RefreshCw size={14} />}
          loading={isLoading}
        >
          새로고침
        </Button>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div
            className="py-10 space-y-3"
            style={{ paddingLeft: 56, paddingRight: 56 }}
          >
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[72px] rounded-xl shimmer" />
            ))}
          </div>
        ) : workflows.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center gap-3 h-full">
            <div className="text-[48px] leading-none">📭</div>
            <div className="text-[20px] font-semibold text-white/55 mt-2">
              워크플로우가 없어요
            </div>
            <div className="text-[16px] text-white/50">
              AI 채팅에서 새 워크플로우를 만들어보세요
            </div>
          </div>
        ) : (
          <div className="py-10" style={{ paddingLeft: 56, paddingRight: 56 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Header row */}
              <div
                className="flex items-center text-white/55 font-bold"
                style={{ padding: '8px 32px', gap: 16, fontSize: 16 }}
              >
                <div style={{ width: 280 }}>이름</div>
                <div style={{ width: 100, textAlign: 'center' }}>활성 여부</div>
                <div style={{ width: 150, textAlign: 'left' }}>최근 수정</div>
                <div className="flex-1" style={{ textAlign: 'left' }}>
                  작업
                </div>
              </div>

              {workflows.map((wf) => (
                <Card
                  key={wf.id}
                  padding={false}
                  hover
                  className="flex items-center group"
                  style={{ padding: '18px 28px', gap: 16 }}
                >
                  {/* Name */}
                  <div
                    className="min-w-0 flex items-center"
                    style={{ width: 280, gap: 10 }}
                  >
                    <div
                      className={cn(
                        'rounded-full shrink-0 transition-all',
                        wf.active
                          ? 'bg-[#22d3a0] shadow-[0_0_6px_rgba(34,211,160,0.6)]'
                          : 'bg-white/15',
                      )}
                      style={{ width: 10, height: 10 }}
                    />
                    <span className="text-[17px] font-semibold text-white/90 truncate">
                      {wf.name}
                    </span>
                  </div>

                  {/* Active status */}
                  <div style={{ width: 100, textAlign: 'center' }}>
                    <Badge variant={wf.active ? 'success' : 'muted'}>
                      {wf.active ? '활성' : '비활성'}
                    </Badge>
                  </div>

                  {/* Date */}
                  <div
                    className="text-[15px] text-white/55 tabular-nums shrink-0"
                    style={{ width: 150, textAlign: 'left' }}
                  >
                    {wf.updatedAt
                      ? new Date(wf.updatedAt).toLocaleDateString('ko-KR', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </div>

                  {/* Actions */}
                  <div
                    className="flex-1 flex items-center justify-start flex-wrap"
                    style={{ gap: 6 }}
                  >
                    <Button
                      size="xs"
                      variant="success"
                      onClick={() => runMut.mutate(wf.id)}
                      loading={runMut.isPending}
                      icon={<Play size={13} />}
                    >
                      실행
                    </Button>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => handleEdit(wf)}
                      icon={<Pencil size={13} />}
                    >
                      수정
                    </Button>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => handleExport(wf)}
                      icon={<Download size={13} />}
                    >
                      다운로드
                    </Button>
                    <Button
                      size="xs"
                      variant={wf.active ? 'success' : 'secondary'}
                      onClick={() =>
                        toggleMut.mutate({ id: wf.id, active: !wf.active })
                      }
                      icon={
                        wf.active ? <PowerOff size={13} /> : <Power size={13} />
                      }
                    >
                      {wf.active ? '활성화 중' : '비활성화'}
                    </Button>
                    <Button
                      size="xs"
                      variant="danger"
                      onClick={() => setDeleteTarget(wf)}
                      icon={<Trash2 size={13} />}
                    >
                      삭제
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Delete confirm ── */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="워크플로우 삭제"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              취소
            </Button>
            <Button
              variant="danger"
              loading={deleteMut.isPending}
              onClick={() => deleteMut.mutate(deleteTarget.id)}
            >
              삭제
            </Button>
          </>
        }
      >
        <p className="text-[16px] text-white/55 leading-relaxed">
          <strong className="text-white/80">"{deleteTarget?.name}"</strong>을
          삭제할까요?
          <br />이 작업은 되돌릴 수 없습니다.
        </p>
      </Modal>

      {/* ── Run result ── */}
      <Modal
        open={!!runResult}
        onClose={() => setRunResult(null)}
        title="실행 결과"
        size="lg"
      >
        {runResult && (
          <div className="space-y-4">
            <Badge
              variant={
                runResult.status === 'success' || runResult.finished
                  ? 'success'
                  : 'error'
              }
            >
              {runResult.status === 'success' || runResult.finished
                ? '성공'
                : '실패'}
            </Badge>
            <pre className="text-[14px] text-white/55 bg-white/[0.03] rounded-xl p-5 overflow-auto max-h-80 leading-relaxed">
              {JSON.stringify(runResult, null, 2)}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
}
