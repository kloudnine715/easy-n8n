import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function TextInput({
  value,
  savedValue,
  onChange,
  onSave,
  onCancel,
  placeholder,
  hint,
  saving,
  editing,
  onStartEdit,
}) {
  const hasSaved = !!savedValue;

  if (!editing && hasSaved) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="flex items-center gap-3">
          <div
            className="flex-1 flex items-center rounded-xl bg-white/[0.03] border border-[#22d3a0]/15"
            style={{ height: 48, paddingLeft: 16, paddingRight: 16 }}
          >
            <span className="text-[15px] text-white/60 truncate">
              {savedValue}
            </span>
          </div>
          <button
            type="button"
            onClick={onStartEdit}
            className="shrink-0 rounded-xl text-[14px] font-semibold border border-white/[0.1] bg-white/[0.05] text-white/50 hover:text-white/80 hover:bg-white/[0.08] hover:border-white/[0.18] transition-all"
            style={{ height: 48, padding: '0 24px' }}
          >
            수정
          </button>
        </div>
        {hint && (
          <p className="text-[14px] text-white/50 leading-relaxed pl-0.5">
            {hint}
          </p>
        )}
        <p className="text-[14px] text-[#22d3a0]/70 flex items-center gap-1.5 font-medium pl-0.5">
          <CheckCircle2 size={13} /> 설정됨
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            'flex-1 rounded-xl text-[16px]',
            'bg-white/[0.04] border border-white/[0.1]',
            'text-white/90 placeholder:text-white/50',
            'focus:outline-none focus:border-[#6c63ff]/50 focus:bg-white/[0.06]',
            'focus:ring-2 focus:ring-[#6c63ff]/15',
            'transition-all duration-200',
          )}
          style={{ height: 48, paddingLeft: 16, paddingRight: 16 }}
        />
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSave}
            disabled={saving || !value}
            className={cn(
              'rounded-xl text-[14px] font-semibold transition-all',
              'bg-[#6c63ff]/20 border border-[#6c63ff]/30 text-[#a78bfa]',
              'hover:bg-[#6c63ff]/30',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
            style={{ height: 48, padding: '0 24px' }}
          >
            {saving ? '저장 중...' : '저장'}
          </button>
          {hasSaved && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl text-[14px] font-medium border border-white/[0.08] bg-white/[0.04] text-white/50 hover:text-white/70 hover:bg-white/[0.08] transition-all"
              style={{ height: 48, padding: '0 20px' }}
            >
              취소
            </button>
          )}
        </div>
      </div>
      {hint && (
        <p className="text-[14px] text-white/50 leading-relaxed pl-0.5">
          {hint}
        </p>
      )}
    </div>
  );
}
