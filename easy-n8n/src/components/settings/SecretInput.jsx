import { useState } from 'react';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

function maskSecret(val) {
  if (!val) return '';
  return '•'.repeat(16);
}

export function SecretInput({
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
  const [show, setShow] = useState(false);
  const hasSaved = !!savedValue;

  if (!editing && hasSaved) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="flex items-center gap-3">
          <div
            className="flex-1 flex items-center rounded-xl bg-white/[0.03] border border-[#22d3a0]/15"
            style={{ height: 48, paddingLeft: 16, paddingRight: 16 }}
          >
            <span className="text-[15px] text-white/50 font-mono tracking-wider">
              {maskSecret(savedValue)}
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
        <div className="relative flex-1">
          <input
            type={show ? 'text' : 'password'}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={cn(
              'w-full rounded-xl text-[16px]',
              'bg-white/[0.04] border border-white/[0.1]',
              'text-white/90 placeholder:text-white/50',
              'focus:outline-none focus:border-[#6c63ff]/50 focus:bg-white/[0.06]',
              'focus:ring-2 focus:ring-[#6c63ff]/15',
              'transition-all duration-200',
            )}
            style={{ height: 48, paddingLeft: 16, paddingRight: 48 }}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-white/50 hover:text-white/60 hover:bg-white/[0.06] transition-all"
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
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
