import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-full whitespace-nowrap font-semibold border leading-none min-w-[72px] px-4 py-1.5 text-[13px]",
  {
    variants: {
      variant: {
        success: "bg-success/[0.12] text-[#34d9aa] border-success/[0.25]",
        error: "bg-destructive/[0.12] text-[#fb7185] border-destructive/[0.25]",
        warning: "bg-warning/[0.12] text-[#fbbf3a] border-warning/[0.25]",
        info: "bg-primary/[0.12] text-[#a78bfa] border-primary/[0.25]",
        muted: "bg-white/[0.06] text-muted-foreground border-white/[0.10]",
      },
    },
    defaultVariants: {
      variant: "muted",
    },
  }
);

function Badge({ variant = "muted", children, className }) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
    >
      {children}
    </span>
  );
}

export { Badge };
