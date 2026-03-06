import { FileJson, Upload } from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function ImportPreviewModal({
  open,
  onClose,
  workflow,
  deploying,
  onDeploy,
}) {
  if (!workflow) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="JSON 워크플로우 미리보기"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button
            variant="primary"
            onClick={onDeploy}
            loading={deploying}
            icon={<Upload size={14} />}
          >
            n8n에 배포
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <FileJson size={20} className="text-[#a78bfa] shrink-0" />
          <div>
            <div className="text-[17px] font-semibold text-white/90">
              {workflow.name || '이름 없는 워크플로우'}
            </div>
            <div className="text-[14px] text-white/50 mt-1">
              노드 {workflow.nodes?.length || 0}개
              {workflow.nodes?.some((n) =>
                /trigger|webhook|schedule/i.test(n.type || ''),
              ) &&
                ` · 트리거: ${workflow.nodes
                  .filter((n) =>
                    /trigger|webhook|schedule/i.test(n.type || ''),
                  )
                  .map((n) => n.name || n.type?.split('.').pop())
                  .join(', ')}`}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {workflow.nodes?.slice(0, 15).map((n, i) => (
            <span
              key={i}
              className="text-[12px] bg-white/[0.06] border border-white/[0.08] rounded-lg text-white/55 font-medium"
              style={{ padding: '4px 10px' }}
            >
              {n.name || n.type?.split('.').pop() || '?'}
            </span>
          ))}
          {(workflow.nodes?.length || 0) > 15 && (
            <span
              className="text-[12px] text-white/45"
              style={{ padding: '4px 10px' }}
            >
              +{workflow.nodes.length - 15}개
            </span>
          )}
        </div>
        <pre className="text-[12px] text-white/50 bg-white/[0.03] rounded-xl p-4 overflow-auto max-h-[250px] leading-relaxed border border-white/[0.06]">
          {JSON.stringify(workflow, null, 2).slice(0, 3000)}
          {JSON.stringify(workflow, null, 2).length > 3000 && '\n... (생략)'}
        </pre>
      </div>
    </Modal>
  );
}
