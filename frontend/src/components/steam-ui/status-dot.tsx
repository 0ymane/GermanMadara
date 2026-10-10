import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const dotVariants = cva("inline-block rounded-full shrink-0 transition-colors", {
  variants: {
    variant: {
      healthy: "bg-emerald-400 ring-2 ring-emerald-500/20",
      running: "bg-blue-400 ring-2 ring-blue-500/20 animate-pulse",
      warning: "bg-amber-400 ring-2 ring-amber-500/20",
      error: "bg-rose-400 ring-2 ring-rose-500/20",
      offline: "bg-zinc-600",
    },
    size: {
      sm: "h-1.5 w-1.5",
      default: "h-2 w-2",
      lg: "h-2.5 w-2.5",
    },
  },
  defaultVariants: {
    variant: "healthy",
    size: "default",
  },
})

export interface StatusDotProps extends VariantProps<typeof dotVariants> {
  label?: string
  className?: string
}

function StatusDot({ variant, size, label, className }: StatusDotProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn(dotVariants({ variant, size }), className)} />
      {label && <span className="text-xs text-zinc-400 font-medium">{label}</span>}
    </span>
  )
}

export { StatusDot, dotVariants }
