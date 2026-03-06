import { cn } from "@/lib/utils";

function Card({
  className,
  children,
  hover = false,
  glow = false,
  padding = true,
  ...props
}) {
  return (
    <div
      data-slot="card"
      className={cn(
        "rounded-2xl border border-border bg-card/80 transition-all duration-200",
        padding && "p-6",
        hover && "hover:bg-[#171a24] hover:border-white/[0.15] cursor-pointer",
        glow && "shadow-[0_0_24px_rgba(108,99,255,0.08)] border-primary/15",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function CardHeader({ className, ...props }) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex flex-col gap-1.5 px-6 pt-6", className)}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }) {
  return (
    <div
      data-slot="card-title"
      className={cn("text-lg font-semibold leading-none tracking-tight text-white", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-6 pb-6", className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-6 pb-6", className)}
      {...props}
    />
  );
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
