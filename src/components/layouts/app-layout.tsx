"use client"

import { useEffect, useState } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useTheme } from "next-themes"
import { Search, Bell, Sun, Moon, Store } from "lucide-react"
import { UnifiedSidebar } from "@/components/navigation/unified-sidebar"

export default function AppLayout({
  children,
  user,
}: {
  children: React.ReactNode
  user: any
}) {
  const { status } = useSession()
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (status === "loading") return
    if (
      status === "authenticated" &&
      typeof window !== "undefined" &&
      sessionStorage.getItem("pin_verified") !== "true"
    ) {
      signOut({ callbackUrl: "/login" })
    }
  }, [status])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    router.push(`/dashboard/inventory?q=${encodeURIComponent(searchQuery.trim())}`)
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-violet-500/20">
      <UnifiedSidebar user={user} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#120926]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-violet-500/20 shadow-[0_1px_2px_rgba(15,23,42,0.03)] px-4 pl-16 lg:px-8 flex items-center justify-between gap-4">
          <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, outlets, vendors..."
              className="w-full h-9 pl-10 pr-14 rounded-xl bg-slate-50 dark:bg-[#1D113A] border border-slate-200 dark:border-violet-500/25 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:bg-card transition-colors"
            />
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-white dark:bg-white/10 border border-slate-200 dark:border-violet-500/20 text-[10px] font-medium text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              ⌘ K
            </span>
          </form>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/dashboard/stores"
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-violet-500/25 bg-card hover:bg-slate-50 dark:hover:bg-violet-500/15 text-xs font-semibold text-foreground transition-colors"
            >
              <Store className="w-3.5 h-3.5 text-primary" />
              Main Store
            </Link>

            {mounted && (
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="relative w-9 h-9 rounded-xl border border-slate-200 dark:border-violet-500/25 bg-card hover:bg-slate-50 dark:hover:bg-violet-500/15 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Toggle theme"
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </button>
            )}

            <Link
              href="/dashboard/inventory"
              className="relative w-9 h-9 rounded-xl border border-slate-200 dark:border-violet-500/25 bg-card hover:bg-slate-50 dark:hover:bg-violet-500/15 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Inventory alerts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-rose-500" />
            </Link>

            {user && (
              <div className="flex items-center gap-2.5 pl-2.5 border-l border-slate-200 dark:border-violet-500/20">
                <div className="w-8 h-8 rounded-full bg-[#5B21B6] dark:bg-[#7C3AED] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {user.name?.[0]?.toUpperCase() || "U"}
                </div>
                <div className="hidden sm:block leading-tight">
                  <p className="text-xs font-semibold text-foreground truncate max-w-[130px]">
                    {user.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground capitalize">
                    {user.role?.toLowerCase().replace("_", " ")}
                  </p>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-[1440px] mx-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
