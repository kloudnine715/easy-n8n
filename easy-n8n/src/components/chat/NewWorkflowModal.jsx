import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

const TRIGGER_OPTIONS = [
  { value: '', label: '자동 감지' },
  { value: 'schedule', label: '스케줄 (정기 실행)' },
  { value: 'webhook', label: '웹훅 (외부 요청)' },
  { value: 'manual', label: '수동 실행' },
];

export function NewWorkflowModal({ open, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState('');
  const [desc, setDesc] = useState('');

  const handleSubmit = () => {
    if (!desc.trim()) return;
    onSubmit({ name, trigger, desc });
    setName('');
    setTrigger('');
    setDesc('');
  };

  const handleClose = () => {
    onClose();
    setName('');
    setTrigger('');
    setDesc('');
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="새 워크플로우 만들기"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>
            취소
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={!desc.trim()}
            icon={<Sparkles size={14} />}
          >
            AI로 생성
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        {/* 워크플로우 이름 */}
        <div>
          <label className="text-[15px] font-medium text-white/60 block" style={{ marginBottom: 12 }}>
            워크플로우 이름 (선택)
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 매일 아침 뉴스 요약 메일"
            className="w-full rounded-xl text-[16px] bg-white/[0.04] border border-white/[0.1] text-white/90 placeholder:text-white/35 focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15 transition-all"
            style={{ height: 52, paddingLeft: 20, paddingRight: 20 }}
          />
        </div>

        {/* 트리거 타입 */}
        <div>
          <label className="text-[15px] font-medium text-white/60 block" style={{ marginBottom: 12 }}>
            트리거 타입 (선택)
          </label>
          <div className="flex gap-3 flex-wrap">
            {TRIGGER_OPTIONS.map((t) => (
              <button
                key={t.value}
                onClick={() => setTrigger(t.value)}
                className={cn(
                  'rounded-xl text-[15px] font-medium border transition-all',
                  trigger === t.value
                    ? 'bg-[#6c63ff]/15 border-[#6c63ff]/40 text-[#a78bfa]'
                    : 'bg-white/[0.03] border-white/[0.08] text-white/50 hover:border-white/[0.18] hover:text-white/70',
                )}
                style={{ padding: '14px 28px' }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 워크플로우 설명 */}
        <div>
          <label className="text-[15px] font-medium text-white/60 block" style={{ marginBottom: 12 }}>
            어떤 워크플로우를 만들까요?{' '}
            <span className="text-[#fb7185]">*</span>
          </label>
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="자연어로 설명하세요. 예: 매일 아침 9시에 AI 뉴스를 크롤링해서 요약한 뒤 이메일로 보내줘"
            rows={5}
            className="w-full rounded-xl text-[16px] bg-white/[0.04] border border-white/[0.1] text-white/90 placeholder:text-white/35 focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15 transition-all resize-none leading-relaxed"
            style={{ padding: '18px 20px' }}
          />
        </div>
      </div>
    </Modal>
  );
}
