import * as React from "react"
import { Search, X } from "lucide-react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-8.5 w-full rounded-lg bg-[#161822] border border-white/[0.08] px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none transition-all focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
)
Input.displayName = "Input"

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void
}

const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, value, onChange, onClear, placeholder = "Suchen...", ...props }, ref) => {
    return (
      <div className={cn("relative flex items-center w-full", className)}>
        <Search className="absolute left-2.5 h-3.5 w-3.5 text-zinc-400 pointer-events-none" />
        <input
          ref={ref}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="h-8.5 w-full rounded-lg bg-[#161822] border border-white/[0.08] pl-8 pr-14 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none transition-all focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30"
          {...props}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {Boolean(value) && onClear && (
            <button
              type="button"
              onClick={onClear}
              className="p-0.5 text-zinc-500 hover:text-zinc-300 rounded"
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-mono text-zinc-500 select-none">
            Ctrl K
          </kbd>
        </div>
      </div>
    )
  }
)
SearchInput.displayName = "SearchInput"

export { Input, SearchInput }
