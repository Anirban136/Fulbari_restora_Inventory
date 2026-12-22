"use client"

import { useEffect, useState } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useTheme } from "next-themes"
import { Search, Bell, Sun, Moon, Store, Plus, ArrowLeftRight, PieChart } from "lucide-react"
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
        <header className="sticky top-0 z-40 h-16 bg-white dark:bg-[#120926]/95 border-b border-slate-200 dark:border-violet-500/20 shadow-2xs px-4 pl-16 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <form onSubmit={handleSearch} className="relative flex-1 max-w-xs hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, vendors..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#1D113A] border border-slate-200 dark:border-violet-500/25 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white transition-colors"
              />
            </form>

            {/* Quick 1-Click Action Pills */}
            <div className="hidden xl:flex items-center gap-2">
              <Link
                href="/dashboard/inventory/stock-in"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Stock In
              </Link>
              <Link
                href="/dashboard/inventory/dispatch"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Dispatch
              </Link>
              <Link
                href="/dashboard/cost-hub"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
              >
                <PieChart className="w-3.5 h-3.5" /> Cost Hub
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/dashboard/stores"
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-violet-200 dark:border-violet-500/25 bg-violet-50 dark:bg-card hover:bg-violet-100 text-xs font-semibold text-violet-700 dark:text-foreground transition-colors"
            >
              <Store className="w-3.5 h-3.5 text-violet-600" />
              Central Store
            </Link>

            {mounted && (
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="relative w-9 h-9 rounded-full border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-card hover:bg-slate-50 flex items-center justify-center text-slate-600 dark:text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Toggle theme"
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </button>
            )}

            <Link
              href="/dashboard/inventory"
              className="relative w-9 h-9 rounded-full border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-card hover:bg-slate-50 flex items-center justify-center text-slate-600 dark:text-muted-foreground hover:text-foreground transition-colors"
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
