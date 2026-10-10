import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium tracking-normal whitespace-nowrap select-none",
  {
    variants: {
      variant: {
        default:
          "bg-white/[0.06] text-zinc-300 border border-white/[0.08]",
        primary:
          "bg-blue-500/10 text-blue-400 border border-blue-500/20",
        success:
          "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
        warning:
          "bg-amber-500/10 text-amber-400 border border-amber-500/20",
        danger:
          "bg-rose-500/10 text-rose-400 border border-rose-500/20",
        neutral:
          "bg-zinc-800/80 text-zinc-400 border border-zinc-700/50",
        outline:
          "bg-transparent text-zinc-400 border border-white/[0.1]",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
