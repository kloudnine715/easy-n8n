import { useState } from 'react';
import { Bug, Lightbulb, HelpCircle, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { sendFeedback } from '../../api/client';
import { toast } from '../../store/toastStore';

const CATEGORIES = [
  { id: 'bug', label: '버그 신고', icon: Bug, color: '#f43f5e' },
  { id: 'feature', label: '기능 제안', icon: Lightbulb, color: '#f5a623' },
  { id: 'question', label: '질문', icon: HelpCircle, color: '#6c63ff' },
  { id: 'other', label: '기타', icon: MessageCircle, color: '#22d3a0' },
];

export function FeedbackModal({ open, onClose }) {
  const [category, setCategory] = useState('bug');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [userName, setUserName] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const reset = () => {
    setCategory('bug');
    setTitle('');
    setBody('');
    setSending(false);
    setSent(false);
  };

  const handleClose = () => {
    onClose();
    setTimeout(reset, 300);
  };

  const handleSend = async () => {
    if (!body.trim()) {
      toast.warn('내용을 입력해주세요.');
      return;
    }
    setSending(true);
    try {
      await sendFeedback({ category, title, body, user_name: userName });
      setSent(true);
      setTimeout(handleClose, 1800);
    } catch (e) {
      toast.error('전송에 실패했어요: ' + e);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <Modal open={open} onClose={handleClose} title="피드백" size="sm">
        <div className="flex flex-col items-center justify-center py-10 gap-4">
          <div className="w-16 h-16 rounded-full bg-[#22d3a0]/15 flex items-center justify-center">
            <CheckCircle2 size={30} className="text-[#22d3a0]" />
          </div>
          <p className="text-[17px] font-semibold text-white/80">전송 완료!</p>
          <p className="text-[14px] text-white/45">소중한 의견 감사합니다.</p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="피드백 보내기"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>취소</Button>
          <Button
            variant="primary"
            onClick={handleSend}
            loading={sending}
            icon={<Send size={14} />}
          >
            보내기
          </Button>
        </>
      }
    >
      <div className="space-y-7">
        {/* Category */}
        <div>
          <label className="text-[13px] font-semibold text-white/50 mb-3 block">카테고리</label>
          <div className="flex gap-2.5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border text-[13px] font-semibold transition-all cursor-pointer',
                    active
                      ? 'shadow-sm'
                      : 'bg-white/[0.02] border-white/[0.08] text-white/45 hover:border-white/[0.16] hover:text-white/65',
                  )}
                  style={{
                    padding: '10px 18px',
                    ...(active
                      ? { background: `${cat.color}12`, borderColor: `${cat.color}40`, color: cat.color }
                      : {}),
                  }}
                >
                  <Icon size={14} />
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Name (optional) */}
        <div>
          <label className="text-[13px] font-semibold text-white/50 mb-2 block">이름 (선택)</label>
          <input
            type="text"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="익명으로 보내기"
            className={cn(
              'w-full rounded-xl text-[14px]',
              'bg-white/[0.04] border border-white/[0.1]',
              'text-white/90 placeholder:text-white/30',
              'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15',
              'transition-all',
            )}
            style={{ height: 44, paddingLeft: 16, paddingRight: 16 }}
          />
        </div>

        {/* Title */}
        <div>
          <label className="text-[13px] font-semibold text-white/50 mb-2 block">제목</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="간단한 제목을 입력하세요"
            className={cn(
              'w-full rounded-xl text-[14px]',
              'bg-white/[0.04] border border-white/[0.1]',
              'text-white/90 placeholder:text-white/30',
              'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15',
              'transition-all',
            )}
            style={{ height: 44, paddingLeft: 16, paddingRight: 16 }}
          />
        </div>

        {/* Body */}
        <div>
          <label className="text-[13px] font-semibold text-white/50 mb-2 block">내용 *</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="버그 상황, 원하는 기능, 궁금한 점 등을 자유롭게 작성해주세요"
            rows={5}
            className={cn(
              'w-full rounded-xl text-[14px] leading-relaxed resize-none',
              'bg-white/[0.04] border border-white/[0.1]',
              'text-white/90 placeholder:text-white/30',
              'focus:outline-none focus:border-[#6c63ff]/50 focus:ring-2 focus:ring-[#6c63ff]/15',
              'transition-all',
            )}
            style={{ padding: '12px 16px' }}
          />
        </div>

        {/* Hint */}
        <p className="text-[12px] text-white/25 leading-relaxed">
          보내신 내용은 개발팀 Google Chat 스페이스로 전달됩니다.
        </p>
      </div>
    </Modal>
  );
}
