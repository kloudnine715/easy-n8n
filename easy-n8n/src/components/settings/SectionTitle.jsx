import { cn } from '@/lib/utils';

export function SectionTitle({ children, danger = false }) {
  return (
    <div className="mb-8 flex items-center gap-5">
      <h3
        className={cn(
          'text-[22px] font-extrabold tracking-tight shrink-0',
          danger ? 'text-[#ff6b8a]' : 'text-white/90',
        )}
      >
        {children}
      </h3>
      <div
        className={cn(
          'flex-1 h-px',
          danger ? 'bg-[#f43f5e]/25' : 'bg-white/[0.08]',
        )}
      />
    </div>
  );
}

export function FieldLabel({ children, hint }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div className="text-[15px] font-medium text-white/60">{children}</div>
      {hint && (
        <div
          className="text-[14px] text-white/50 leading-relaxed"
          style={{ marginTop: 6 }}
        >
          {hint}
        </div>
      )}
    </div>
  );
}
