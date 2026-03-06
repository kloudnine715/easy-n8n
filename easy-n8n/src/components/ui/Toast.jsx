import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToastStore } from '../../store/toastStore';

const ICONS = {
  success: <CheckCircle2 size={18} />,
  error: <XCircle size={18} />,
  warning: <AlertTriangle size={18} />,
  info: <Info size={18} />,
};

const STYLES = {
  success: 'border-[#22d3a0]/25 bg-[#22d3a0]/[0.08] text-[#22d3a0]',
  error: 'border-[#fb7185]/25 bg-[#fb7185]/[0.08] text-[#fb7185]',
  warning: 'border-[#f59e0b]/25 bg-[#f59e0b]/[0.08] text-[#f59e0b]',
  info: 'border-[#6c63ff]/25 bg-[#6c63ff]/[0.08] text-[#a78bfa]',
};

function ToastItem({ id, type, message }) {
  const removeToast = useToastStore((s) => s.removeToast);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => removeToast(id), 200);
  };

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border backdrop-blur-lg shadow-lg transition-all duration-200',
        STYLES[type] || STYLES.info,
        visible
          ? 'opacity-100 translate-x-0'
          : 'opacity-0 translate-x-8',
      )}
      style={{
        padding: '14px 18px',
        minWidth: 300,
        maxWidth: 460,
      }}
    >
      <span className="shrink-0 mt-0.5">{ICONS[type] || ICONS.info}</span>
      <span className="flex-1 text-[14px] text-white/85 leading-relaxed font-medium">
        {message}
      </span>
      <button
        onClick={handleClose}
        className="shrink-0 mt-0.5 p-0.5 rounded-md text-white/30 hover:text-white/60 transition-colors"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed z-[100] flex flex-col gap-3"
      style={{ bottom: 24, right: 24 }}
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} />
      ))}
    </div>
  );
}
