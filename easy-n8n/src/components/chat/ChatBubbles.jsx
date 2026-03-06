import { cn } from '@/lib/utils';
import { Sparkles, History } from 'lucide-react';
import { WorkflowCard } from '../WorkflowCard';

export function UserBubble({ text, images }) {
  const imgList = images || [];
  return (
    <div className="flex justify-end animate-in">
      <div className="max-w-[70%] space-y-2.5">
        {imgList.length > 0 && (
          <div className="flex gap-2 justify-end flex-wrap">
            {imgList.map((img, i) => (
              <img
                key={i}
                src={img}
                alt=""
                className="rounded-2xl max-h-56 object-cover border border-white/[0.08]"
              />
            ))}
          </div>
        )}
        <div
          className="bg-[#6c63ff]/[0.18] border border-[#6c63ff]/[0.22] rounded-2xl rounded-tr-md text-[17px] text-white/90 leading-[1.85] whitespace-pre-wrap"
          style={{ padding: '16px 24px' }}
        >
          {text}
        </div>
      </div>
    </div>
  );
}

export function AiBubble({
  text,
  streaming = false,
  workflow,
  tip,
  n8nWorkflowId,
  activated,
  onRevert,
  canRevert,
  reverting,
}) {
  return (
    <div className="flex gap-4 animate-in max-w-[85%]">
      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6c63ff] to-[#a78bfa] flex items-center justify-center shrink-0 mt-1 shadow-[0_0_12px_rgba(108,99,255,0.35)]">
        <Sparkles size={14} className="text-white" />
      </div>
      <div className="flex-1 min-w-0 space-y-4">
        <div
          className={cn(
            'text-[17px] text-white/80 leading-[1.85] whitespace-pre-wrap',
            streaming && 'cursor-blink',
          )}
        >
          {text || (streaming ? '' : '...')}
        </div>
        {tip && (
          <div className="flex gap-3 px-4 py-3.5 rounded-xl bg-[#f5a623]/[0.07] border border-[#f5a623]/[0.15] text-[15px] text-[#fbbf3a]/90 leading-relaxed">
            <span className="shrink-0 mt-0.5">💡</span>
            <span>{tip}</span>
          </div>
        )}
        {workflow && (
          <WorkflowCard
            workflow={workflow}
            n8nWorkflowId={n8nWorkflowId}
            activated={activated}
          />
        )}
        {workflow && canRevert && (
          <button
            onClick={onRevert}
            disabled={reverting}
            className={cn(
              'flex items-center gap-2 rounded-lg text-[15px] font-medium border transition-all',
              'bg-white/[0.03] border-white/[0.08] text-white/50',
              'hover:bg-amber-500/[0.08] hover:border-amber-500/[0.25] hover:text-amber-400',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
            style={{ padding: '8px 18px' }}
          >
            <History size={13} />
            {reverting ? '되돌리는 중...' : '이 버전으로 되돌리기'}
          </button>
        )}
      </div>
    </div>
  );
}
