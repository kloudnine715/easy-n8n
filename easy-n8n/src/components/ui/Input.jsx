import { cn } from "@/lib/utils";

function Input({ label, hint, error, icon, className, ...props }) {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="text-sm font-semibold text-muted-foreground">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/45">
            {icon}
          </span>
        )}
        <input
          data-slot="input"
          className={cn(
            "w-full h-12 rounded-xl px-4 text-[15px]",
            "bg-input/50 border border-input",
            "text-foreground placeholder:text-muted-foreground",
            "focus:outline-none focus:border-primary/60 focus:bg-white/[0.07]",
            "focus-visible:ring-2 focus-visible:ring-ring/30",
            "transition-all duration-200",
            error && "border-destructive/50 focus:border-destructive/70",
            icon && "pl-11",
            className
          )}
          {...props}
        />
      </div>
      {hint && !error && (
        <p className="text-[13px] text-muted-foreground leading-relaxed">{hint}</p>
      )}
      {error && (
        <p className="text-[13px] text-[#fb7185] font-medium">{error}</p>
      )}
    </div>
  );
}

function Textarea({ label, hint, rows = 3, className, ...props }) {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="text-sm font-semibold text-muted-foreground">
          {label}
        </label>
      )}
      <textarea
        data-slot="textarea"
        rows={rows}
        className={cn(
          "w-full rounded-xl px-4 py-3.5 text-[15px] resize-none",
          "bg-input/50 border border-input",
          "text-foreground placeholder:text-muted-foreground",
          "focus:outline-none focus:border-primary/60 focus:bg-white/[0.07]",
          "focus-visible:ring-2 focus-visible:ring-ring/30",
          "transition-all duration-200",
          className
        )}
        {...props}
      />
      {hint && (
        <p className="text-[13px] text-muted-foreground leading-relaxed">{hint}</p>
      )}
    </div>
  );
}

export { Input, Textarea };
