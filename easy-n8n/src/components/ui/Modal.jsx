import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "max-w-lg",
  md: "max-w-2xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
};

function Modal({ open, onClose, title, children, size = "md", footer }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !v && onClose?.()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-black/70 backdrop-blur-md",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
          )}
        />
        <DialogPrimitive.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "w-[calc(100%-4rem)]",
            "rounded-2xl bg-[#14171f] border border-white/[0.10]",
            "shadow-[0_32px_80px_rgba(0,0,0,0.7),_0_0_1px_rgba(255,255,255,0.05)]",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
            "focus:outline-none",
            sizes[size]
          )}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between border-b border-white/[0.07]"
            style={{ padding: '24px 36px' }}
          >
            <DialogPrimitive.Title className="text-[20px] font-bold text-white">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-white/[0.07] text-white/50 hover:text-white/75 transition-all cursor-pointer">
              <X size={18} />
            </DialogPrimitive.Close>
          </div>

          {/* Body */}
          <div
            className="max-h-[65vh] overflow-y-auto leading-relaxed"
            style={{ padding: '32px 36px' }}
          >
            {children}
          </div>

          {/* Footer */}
          {footer && (
            <div
              className="flex items-center justify-end gap-3 border-t border-white/[0.07]"
              style={{ padding: '22px 36px' }}
            >
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export { Modal };
