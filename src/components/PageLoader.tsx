import { Boxes, Loader2 } from "lucide-react"

interface PageLoaderProps {
  title?: string
  subtitle?: string
  fullScreen?: boolean
}

export function PageLoader({
  title = "Loading page...",
  subtitle = "Fetching live data, please wait a moment",
  fullScreen = false,
}: PageLoaderProps) {
  return (
    <div
      className={
        fullScreen
          ? "min-h-screen w-full bg-background flex flex-col items-center justify-center p-6"
          : "min-h-[70vh] w-full flex flex-col items-center justify-center p-6"
      }
    >
      <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 shadow-xl flex flex-col items-center text-center space-y-5 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-violet-500/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 w-36 h-36 rounded-full bg-indigo-500/15 blur-2xl" />

        {/* Brand + Spinner */}
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#4F46E5] text-white flex items-center justify-center shadow-lg shadow-violet-500/30">
            <Boxes className="w-7 h-7" />
          </div>
          <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-background border border-border flex items-center justify-center shadow-sm">
            <Loader2 className="w-4 h-4 text-[#6D28D9] dark:text-violet-400 animate-spin" />
          </div>
        </div>

        {/* Loading Text */}
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-foreground tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">
            {subtitle}
          </p>
        </div>

        {/* Indeterminate Progress Bar */}
        <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#6D28D9] via-indigo-500 to-emerald-500 animate-pulse" />
        </div>

        <p className="text-xs font-medium text-muted-foreground/80">
          Fulbari ERP · Inventory &amp; POS
        </p>
      </div>
    </div>
  )
}
