import React from "react"
import { cn } from "@/lib/utils"

interface HeroHeaderProps {
  title: string
  highlightedWord?: string
  subtitle: string
  badgeText?: string
  statusText?: string
  icon?: React.ReactNode
  colorGradient?: string
  sideComponent?: React.ReactNode
  className?: string
}

export function HeroHeader({
  title,
  highlightedWord,
  subtitle,
  badgeText,
  statusText,
  icon,
  sideComponent,
  className,
}: HeroHeaderProps) {
  return (
    <header
      className={cn(
        "relative overflow-hidden rounded-2xl bg-card border border-border px-5 py-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4",
        className
      )}
    >
      <svg
        className="pointer-events-none absolute -right-10 -top-10 w-[480px] h-[150px] opacity-35 dark:opacity-25"
        viewBox="0 0 480 150"
        fill="none"
      >
        <path
          d="M0 90C100 18 195 130 315 60C390 18 440 35 480 14V150H0V90Z"
          fill="url(#sharedHeroWave)"
        />
        <defs>
          <linearGradient id="sharedHeroWave" x1="0" y1="0" x2="480" y2="150" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8B5CF6" stopOpacity="0.28" />
            <stop offset="1" stopColor="#EC4899" stopOpacity="0.18" />
          </linearGradient>
        </defs>
      </svg>
      <div className="relative flex items-center gap-3.5 min-w-0">
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 dark:bg-gradient-to-br dark:from-violet-600 dark:to-fuchsia-500 dark:text-white flex items-center justify-center shrink-0 shadow-xs">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight leading-tight">
              {title}{" "}
              {highlightedWord && (
                <span className="text-primary">{highlightedWord}</span>
              )}
            </h1>
            {badgeText && (
              <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200 text-xs font-semibold">
                {badgeText}
              </span>
            )}
            {statusText && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {statusText}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 max-w-2xl">
            {subtitle}
          </p>
        </div>
      </div>

      {sideComponent && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {sideComponent}
        </div>
      )}
    </header>
  )
}
