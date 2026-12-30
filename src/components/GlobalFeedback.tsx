"use client"

import { useEffect, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { Toaster } from "sonner"
import { Loader2 } from "lucide-react"

export function GlobalFeedback() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [navigating, setNavigating] = useState(false)

  // Clear navigating state whenever route or query params finish changing
  useEffect(() => {
    setNavigating(false)
  }, [pathname, searchParams])

  // Detect internal link clicks to show immediate loading feedback
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return
      }
      const target = e.target as HTMLElement | null
      const anchor = target?.closest("a") as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.hasAttribute("download") || anchor.target === "_blank") return

      const href = anchor.getAttribute("href")
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return

      try {
        const url = new URL(anchor.href, window.location.href)
        if (url.origin !== window.location.origin) return
        if (url.pathname === window.location.pathname && url.search === window.location.search) return
        setNavigating(true)
      } catch {
        // ignore invalid URLs
      }
    }

    document.addEventListener("click", handleClick, true)
    return () => document.removeEventListener("click", handleClick, true)
  }, [])

  // Safety timeout so indicator never gets stuck
  useEffect(() => {
    if (!navigating) return
    const timer = setTimeout(() => setNavigating(false), 12000)
    return () => clearTimeout(timer)
  }, [navigating])

  return (
    <>
      <Toaster
        position="top-center"
        richColors
        closeButton
        expand
        toastOptions={{
          style: {
            zIndex: 99999,
            fontSize: "14px",
            fontWeight: 600,
          },
        }}
      />

      {navigating && (
        <>
          <div className="fixed top-0 left-0 right-0 h-1 z-[99998] bg-violet-200/40 overflow-hidden pointer-events-none">
            <div className="h-full w-1/2 bg-gradient-to-r from-[#6D28D9] via-indigo-500 to-emerald-500 animate-pulse" />
          </div>
          <div className="fixed bottom-5 right-5 z-[99998] flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#6D28D9] text-white shadow-xl shadow-violet-600/30 border border-white/20 text-xs font-bold tracking-wide pointer-events-none animate-in fade-in slide-in-from-bottom-2 duration-150">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading page...</span>
          </div>
        </>
      )}
    </>
  )
}
