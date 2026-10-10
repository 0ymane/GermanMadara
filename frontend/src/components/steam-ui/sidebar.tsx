import * as React from "react"
import { cn } from "@/lib/utils"
import { StatusDot } from "./status-dot"

interface SidebarProps extends React.HTMLAttributes<HTMLElement> {}

function Sidebar({ className, children, ...props }: SidebarProps) {
  return (
    <aside
      className={cn(
        "w-64 shrink-0 bg-[#191c26] border-r border-white/[0.06] flex flex-col justify-between overflow-hidden select-none",
        className
      )}
      {...props}
    >
      {children}
    </aside>
  )
}

interface SidebarSectionProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string
  action?: React.ReactNode
}

function SidebarSection({ title, action, children, className, ...props }: SidebarSectionProps) {
  return (
    <div className={cn("flex flex-col gap-0.5 px-3 py-2", className)} {...props}>
      {title && (
        <div className="flex items-center justify-between px-2.5 py-1 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            {title}
          </span>
          {action}
        </div>
      )}
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  )
}

interface SidebarItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  icon?: React.ReactNode
  badge?: string | number
  statusVariant?: "healthy" | "running" | "warning" | "error" | "offline"
}

function SidebarItem({
  className,
  active,
  icon,
  badge,
  statusVariant,
  children,
  ...props
}: SidebarItemProps) {
  return (
    <button
      type="button"
      className={cn(
        "w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-150 text-left outline-none cursor-pointer",
        active
          ? "bg-white/[0.08] text-white shadow-xs border border-white/[0.08]"
          : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]",
        className
      )}
      {...props}
    >
      {icon && (
        <span
          className={cn(
            "shrink-0 transition-colors",
            active ? "text-blue-400" : "text-zinc-500 group-hover:text-zinc-300"
          )}
        >
          {icon}
        </span>
      )}
      <span className="flex-1 truncate">{children}</span>
      {statusVariant && <StatusDot variant={statusVariant} size="sm" />}
      {badge !== undefined && (
        <span
          className={cn(
            "shrink-0 rounded px-1.5 py-0.5 text-[11px] font-mono font-medium leading-none tabular-nums",
            active
              ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
              : "bg-white/[0.05] text-zinc-400 border border-white/[0.04]"
          )}
        >
          {badge}
        </span>
      )}
    </button>
  )
}

interface SidebarFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

function SidebarFooter({ className, children, ...props }: SidebarFooterProps) {
  return (
    <div
      className={cn(
        "p-3 border-t border-white/[0.06] bg-[#161821] flex flex-col gap-2",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { Sidebar, SidebarSection, SidebarItem, SidebarFooter }
