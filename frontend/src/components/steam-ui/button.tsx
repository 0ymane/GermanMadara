import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-xs font-semibold tracking-normal transition-all duration-150 select-none outline-none disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3.5 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white shadow-xs border border-blue-400/25 focus-visible:ring-2 focus-visible:ring-blue-500/40",
        success:
          "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white shadow-xs border border-emerald-400/25 focus-visible:ring-2 focus-visible:ring-emerald-500/40",
        secondary:
          "bg-white/[0.06] hover:bg-white/[0.1] active:bg-white/[0.04] text-zinc-200 border border-white/[0.08] focus-visible:ring-2 focus-visible:ring-white/20",
        ghost:
          "bg-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] active:bg-white/[0.03]",
        outline:
          "bg-transparent border border-white/[0.12] text-zinc-300 hover:text-white hover:bg-white/[0.04] active:bg-white/[0.02]",
        destructive:
          "bg-rose-600/90 hover:bg-rose-500 text-white shadow-xs border border-rose-400/20",
        link: "bg-transparent text-blue-400 underline-offset-4 hover:underline p-0 h-auto font-medium",
      },
      size: {
        default: "h-8.5 px-3.5 py-1.5",
        sm: "h-7.5 px-2.5 text-[11px]",
        lg: "h-10 px-5 text-sm",
        icon: "h-8 w-8 p-0 rounded-lg",
        iconSm: "h-7 w-7 p-0 rounded-md",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
