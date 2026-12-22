"use client"

import { useState } from "react"
import { Crown, Coffee, Activity } from "lucide-react"
import { ProductSalesExportModal } from "./ProductSalesExportModal"
import { cn } from "@/lib/utils"

export type ItemStat = {
  name: string
  qty: number
  rev: number
}

interface Props {
  cafeItems: ItemStat[]
  chaiItems: ItemStat[]
}

export function ProductPerformanceBoard({ cafeItems, chaiItems }: Props) {
  const [tab, setTab] = useState<"CAFE" | "CHAI">("CAFE")
  const items = tab === "CAFE" ? cafeItems : chaiItems
  const maxRev = items.length > 0 ? Math.max(...items.slice(0, 5).map((i) => i.rev), 1) : 1

  return (
    <div className="bg-card border border-border rounded-xl p-6 shadow-2xs h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Top Selling Products
            </h3>
            <p className="text-xs text-muted-foreground">
              Best performers across outlets today
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex bg-muted p-1 rounded-lg">
            <button
              onClick={() => setTab("CAFE")}
              className={cn(
                "px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
                tab === "CAFE"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Coffee className="w-3.5 h-3.5" /> Cafe
            </button>
            <button
              onClick={() => setTab("CHAI")}
              className={cn(
                "px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
                tab === "CHAI"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Activity className="w-3.5 h-3.5" /> Chai
            </button>
          </div>
          <ProductSalesExportModal />
        </div>
      </div>

      <div className="space-y-3 flex-1">
        {items.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground border border-dashed border-border rounded-lg">
            No sales recorded for {tab === "CAFE" ? "Cafe Hub" : "Chai Hub"} yet
          </div>
        ) : (
          items.slice(0, 5).map((stats, idx) => {
            const pct = Math.round((stats.rev / maxRev) * 100)
            return (
              <div
                key={stats.name}
                className="p-3 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0",
                        idx === 0
                          ? "bg-violet-600 text-white"
                          : idx === 1
                          ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {stats.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stats.qty} sold
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-foreground shrink-0">
                    ₹{stats.rev.toFixed(0)}
                  </p>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      idx === 0 ? "bg-violet-600" : "bg-violet-400/70"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
