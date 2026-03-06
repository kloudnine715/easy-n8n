import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

function Select({
  value,
  onChange,
  options = [],
  placeholder = "-- 선택 --",
  className,
  size = "md",
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const sizeMap = {
    sm: { height: 36, paddingLeft: 14, paddingRight: 14, fontSize: 13 },
    md: { height: 48, paddingLeft: 24, paddingRight: 24, fontSize: 14 },
    lg: { height: 52, paddingLeft: 28, paddingRight: 28, fontSize: 15 },
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center justify-between gap-3 w-full rounded-xl font-medium",
          "bg-input/50 border border-input",
          "hover:bg-white/[0.08] hover:border-white/[0.18] transition-all",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
          open && "border-primary/50 bg-white/[0.07] ring-2 ring-ring/30",
          selected ? "text-foreground/80" : "text-muted-foreground",
        )}
        style={sizeMap[size]}
      >
        <span className="truncate">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          className={cn(
            "absolute z-50 w-full mt-1.5 rounded-xl overflow-hidden",
            "bg-popover border border-white/[0.12]",
            "shadow-[0_16px_48px_rgba(0,0,0,0.6)]",
            "animate-in"
          )}
          style={{ minWidth: 260, paddingTop: 4, paddingBottom: 4 }}
        >
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className="flex items-center w-full text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors px-5 py-2.5 text-[14px]"
          >
            {placeholder}
          </button>

          {options.length > 0 && (
            <div className="border-t border-white/[0.06] mx-3.5 my-0.5" />
          )}

          <div style={{ maxHeight: 400, overflowY: "auto" }}>
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex items-center justify-between w-full text-left transition-colors px-5 py-2.5 text-[14px]",
                  value === opt.value
                    ? "bg-primary/[0.12] text-[#a78bfa] font-semibold"
                    : "text-foreground/70 hover:bg-accent hover:text-foreground/90"
                )}
              >
                <span className="truncate pr-2">{opt.label}</span>
                {value === opt.value && (
                  <Check size={15} className="shrink-0 text-[#a78bfa]" />
                )}
              </button>
            ))}
          </div>

          {options.length === 0 && (
            <div className="text-muted-foreground text-center py-4 text-[14px]">
              목록이 없어요
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export { Select };
