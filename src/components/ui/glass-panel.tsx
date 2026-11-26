import React from "react"
import { cn } from "@/lib/utils"

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  variant?: "default" | "card" | "subtle"
}

export function GlassPanel({
  children,
  variant = "default",
  className,
  ...props
}: GlassPanelProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-card border border-border transition-all duration-200",
        variant === "default" && "p-5 lg:p-6 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)]",
        variant === "card" && "p-5 rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]",
        variant === "subtle" && "p-4 rounded-lg bg-muted/40 border-border/80 shadow-none",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
