"use client"

import { useState, useMemo } from "react"
import {
  Package,
  Coffee,
  Activity,
  Search,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import { cn } from "@/lib/utils"

const INITIAL_LIMIT = 8

export function OutletStockFeed({ stocks }: { stocks: any[] }) {
  const [activeOutlet, setActiveOutlet] = useState<"CAFE" | "CHAI">("CAFE")
  const [statusFilter, setStatusFilter] = useState<"ALL" | "HEALTHY" | "LOW" | "OUT">(
    "ALL"
  )
  const [searchTerm, setSearchTerm] = useState("")
  const [showAll, setShowAll] = useState(false)

  const outletStocks = useMemo(() => {
    return stocks.filter((s) =>
      s.Outlet.name.toUpperCase().includes(activeOutlet)
    )
  }, [stocks, activeOutlet])

  const counts = useMemo(() => {
    let out = 0
    let low = 0
    let healthy = 0
    outletStocks.forEach((s) => {
      if (s.quantity <= 0) out++
      else if (s.quantity <= (s.Item.minStock || 5)) low++
      else healthy++
    })
    return { all: outletStocks.length, healthy, low, out }
  }, [outletStocks])

  const filteredStocks = useMemo(() => {
    return outletStocks.filter((s) => {
      const matchesSearch = s.Item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
      if (!matchesSearch) return false
      if (statusFilter === "OUT") return s.quantity <= 0
      if (statusFilter === "LOW")
        return s.quantity > 0 && s.quantity <= (s.Item.minStock || 5)
      if (statusFilter === "HEALTHY")
        return s.quantity > (s.Item.minStock || 5)
      return true
    })
  }, [outletStocks, searchTerm, statusFilter])

  const displayedStocks =
    showAll || searchTerm.trim() ? filteredStocks : filteredStocks.slice(0, INITIAL_LIMIT)

  return (
    <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-border flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center shrink-0">
            {activeOutlet === "CAFE" ? (
              <Coffee className="w-5 h-5" />
            ) : (
              <Activity className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {activeOutlet === "CAFE" ? "Cafe Branch Stock" : "Chai Joint Stock"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {counts.all} items · {counts.low} low · {counts.out} out of stock
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search outlet stock..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-muted/40 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>

          <div className="inline-flex bg-muted p-1 rounded-lg shrink-0">
            <button
              onClick={() => {
                setActiveOutlet("CAFE")
                setShowAll(false)
              }}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
                activeOutlet === "CAFE"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Coffee className="w-3.5 h-3.5" /> Cafe
            </button>
            <button
              onClick={() => {
                setActiveOutlet("CHAI")
                setShowAll(false)
              }}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5",
                activeOutlet === "CHAI"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Activity className="w-3.5 h-3.5" /> Chai Joint
            </button>
          </div>
        </div>
      </div>

      {/* Status Filter Bar */}
      <div className="px-5 py-3 bg-muted/20 border-b border-border flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: "ALL", label: `All (${counts.all})` },
            { id: "HEALTHY", label: `In Stock (${counts.healthy})` },
            { id: "LOW", label: `Low Stock (${counts.low})` },
            { id: "OUT", label: `Out of Stock (${counts.out})` },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => {
                setStatusFilter(pill.id as any)
                setShowAll(false)
              }}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap border",
                statusFilter === pill.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {filteredStocks.length > INITIAL_LIMIT && !searchTerm.trim() && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            {showAll ? (
              <>
                Show less <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                View all {filteredStocks.length} items{" "}
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Clean Grid (No nested scroll!) */}
      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {displayedStocks.length === 0 ? (
          <div className="col-span-full py-12 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
            <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
            No stock items match your filter
          </div>
        ) : (
          displayedStocks.map((stock) => {
            const isCritical = stock.quantity <= 0
            const isLow = stock.quantity > 0 && stock.quantity <= (stock.Item.minStock || 5)

            return (
              <div
                key={stock.id}
                className="p-3.5 rounded-xl border border-border bg-card hover:border-primary/30 hover:shadow-2xs flex items-center justify-between gap-3 transition-all"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {stock.Item.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {stock.Item.category || "Uncategorized"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-semibold",
                      isCritical
                        ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                        : isLow
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    )}
                  >
                    {stock.quantity} {stock.Item.unit}
                  </span>
                  {isCritical || isLow ? (
                    <AlertCircle
                      className={cn(
                        "w-4 h-4",
                        isCritical ? "text-rose-500" : "text-amber-500"
                      )}
                    />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {filteredStocks.length > INITIAL_LIMIT && !searchTerm.trim() && (
        <div className="px-5 py-3 border-t border-border bg-muted/15 flex justify-center">
          <button
            onClick={() => setShowAll(!showAll)}
            className="px-4 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            {showAll ? (
              <>
                Show fewer items <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Show all {filteredStocks.length} items{" "}
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
