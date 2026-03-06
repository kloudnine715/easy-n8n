import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const variantClasses = {
  primary:
    "bg-primary hover:bg-[#7b74ff] active:bg-[#5a52ee] text-primary-foreground shadow-[0_2px_16px_rgba(108,99,255,0.35)] hover:shadow-[0_4px_24px_rgba(108,99,255,0.5)]",
  secondary:
    "bg-secondary hover:bg-white/[0.12] active:bg-white/[0.05] text-secondary-foreground border border-border hover:border-white/[0.22]",
  danger:
    "bg-destructive/[0.12] hover:bg-destructive/[0.22] active:bg-destructive/[0.08] text-[#fb7185] hover:text-[#fda4af] border border-destructive/[0.25] hover:border-destructive/[0.45]",
  success:
    "bg-success/[0.12] hover:bg-success/[0.22] text-[#34d9aa] border border-success/[0.25] hover:border-success/[0.45]",
  ghost:
    "hover:bg-accent text-muted-foreground hover:text-accent-foreground border border-transparent hover:border-white/[0.08]",
};

const sizeConfig = {
  xs:      { style: { height: 34, paddingLeft: 14, paddingRight: 14, minWidth: 64 },  cls: "text-[13px] rounded-lg" },
  sm:      { style: { height: 36, paddingLeft: 16, paddingRight: 16, minWidth: 72 }, cls: "text-[13px] rounded-xl" },
  md:      { style: { height: 46, paddingLeft: 30, paddingRight: 30, minWidth: 104 }, cls: "text-[15px] rounded-xl" },
  lg:      { style: { height: 50, paddingLeft: 36, paddingRight: 36, minWidth: 120 }, cls: "text-[15px] rounded-2xl" },
  icon_xs: { style: { height: 34, width: 34, padding: 0, minWidth: 0 }, cls: "rounded-lg" },
  icon_sm: { style: { height: 38, width: 38, padding: 0, minWidth: 0 }, cls: "rounded-xl" },
  icon_md: { style: { height: 46, width: 46, padding: 0, minWidth: 0 }, cls: "rounded-xl" },
  icon_lg: { style: { height: 50, width: 50, padding: 0, minWidth: 0 }, cls: "rounded-2xl" },
};

function Button({
  className,
  variant = "secondary",
  size = "md",
  loading = false,
  icon,
  asChild = false,
  children,
  disabled,
  style: styleProp,
  ...props
}) {
  const Comp = asChild ? Slot : "button";
  const iconOnly = !children && (icon || loading);
  const resolvedSize = iconOnly ? `icon_${size}` : size;
  const cfg = sizeConfig[resolvedSize];

  return (
    <Comp
      data-slot="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap font-medium transition-all duration-150 cursor-pointer select-none",
        "disabled:pointer-events-none disabled:opacity-40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0",
        variantClasses[variant],
        cfg.cls,
        className
      )}
      style={{ ...cfg.style, ...styleProp }}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 size={15} className="animate-spin" />
      ) : icon ? (
        <span className="flex items-center shrink-0">{icon}</span>
      ) : null}
      {children}
    </Comp>
  );
}

export { Button };
