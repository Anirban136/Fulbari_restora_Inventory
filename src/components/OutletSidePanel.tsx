"use client"

import { useState } from "react"
import { PackageOpen, Search, Truck, TrendingUp, Boxes } from "lucide-react"
import { DateRangePicker } from "@/components/DateRangePicker"
import { cn } from "@/lib/utils"

export interface OutletItemStat {
  name: string
  qty: number
  amount?: number
}

export interface OutletStockItem {
  id: string
  name: string
  quantity: number
  unit: string
  piecesPerBox?: number | null
}

export interface OutletDispatchItem {
  id: string
  timeLabel: string
  itemName: string
  quantity: number
  unit?: string
}

interface OutletSidePanelProps {
  reportRangeLabel: string
  start?: string
  end?: string
  itemStats: OutletItemStat[]
  localStock: OutletStockItem[]
  incomingDispatches: OutletDispatchItem[]
}

export function OutletSidePanel({
  reportRangeLabel,
  start,
  end,
  itemStats,
  localStock,
  incomingDispatches,
}: OutletSidePanelProps) {
  const [activeTab, setActiveTab] = useState<"SALES" | "STOCK" | "DELIVERIES">("SALES")
  const [stockSearch, setStockSearch] = useState("")

  const filteredStock = stockSearch.trim()
    ? localStock.filter((s) =>
        s.name.toLowerCase().includes(stockSearch.trim().toLowerCase())
      )
    : localStock

  return (
    <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* Tab Switcher */}
      <div className="p-2 bg-slate-100/80 dark:bg-white/[0.04] border-b border-border grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab("SALES")}
          className={cn(
            "py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
            activeTab === "SALES"
              ? "bg-[#6D28D9] text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground hover:bg-background/60"
          )}
        >
          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Monthly Sales</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("STOCK")}
          className={cn(
            "py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
            activeTab === "STOCK"
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground hover:bg-background/60"
          )}
        >
          <Boxes className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Stock ({localStock.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("DELIVERIES")}
          className={cn(
            "py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
            activeTab === "DELIVERIES"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-muted-foreground hover:text-foreground hover:bg-background/60"
          )}
        >
          <Truck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Deliveries ({incomingDispatches.length})</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-4 sm:p-5">
        {activeTab === "SALES" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-foreground">Item-wise Performance</h3>
                <p className="text-xs text-muted-foreground">{itemStats.length} items sold</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 text-[11px] font-semibold">
                {reportRangeLabel}
              </span>
            </div>

            <DateRangePicker initialStart={start} initialEnd={end} />

            {itemStats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Search className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-sm">No sales in this date range</p>
              </div>
            ) : (
              <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2">
                {itemStats.map((item, idx) => (
                  <div
                    key={item.name}
                    className={cn(
                      "flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition-colors",
                      idx % 2 === 0
                        ? "bg-violet-50/40 dark:bg-violet-500/[0.04] border-border/70"
                        : "bg-background border-border/60"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-3">
                      <span
                        className={cn(
                          "w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0",
                          idx === 0
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                            : idx === 1
                            ? "bg-slate-200 text-slate-700 dark:bg-slate-500/25 dark:text-slate-200"
                            : idx === 2
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
                            : "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                        )}
                      >
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-foreground truncate">
                        {item.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-xs font-bold">
                        {item.qty} sold
                      </span>
                      {typeof item.amount === "number" && (
                        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400 min-w-[60px] text-right">
                          ₹{item.amount.toFixed(0)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "STOCK" && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-sm font-bold text-foreground">Live Outlet Stock</h3>
              </div>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 rounded-full">
                {localStock.length} available
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search stock item..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-border bg-background text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            {filteredStock.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <PackageOpen className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-sm">No stock items found</p>
              </div>
            ) : (
              <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2">
                {filteredStock.map((stock, idx) => (
                  <div
                    key={stock.id}
                    className={cn(
                      "flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition-colors",
                      idx % 2 === 0
                        ? "bg-emerald-50/40 dark:bg-emerald-500/[0.04] border-border/70"
                        : "bg-background border-border/60"
                    )}
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {stock.name}
                      </p>
                      {stock.piecesPerBox && (
                        <p className="text-[11px] text-muted-foreground">
                          {(stock.quantity / stock.piecesPerBox).toFixed(1)} {stock.unit}
                        </p>
                      )}
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 text-xs font-bold tabular-nums shrink-0">
                      {stock.quantity} {stock.piecesPerBox ? "pcs" : stock.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "DELIVERIES" && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Deliveries from Warehouse</h3>
              <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 rounded-full">
                Last {incomingDispatches.length}
              </span>
            </div>

            {incomingDispatches.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Truck className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-sm">No recent dispatches</p>
              </div>
            ) : (
              <div className="max-h-[450px] overflow-y-auto pr-1 space-y-2">
                {incomingDispatches.map((log, idx) => (
                  <div
                    key={log.id}
                    className={cn(
                      "flex items-center justify-between px-3.5 py-2.5 rounded-xl border",
                      idx % 2 === 0
                        ? "bg-indigo-50/40 dark:bg-indigo-500/[0.04] border-border/70"
                        : "bg-background border-border/60"
                    )}
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {log.itemName}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{log.timeLabel}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 text-xs font-bold tabular-nums shrink-0">
                      +{log.quantity} {log.unit || ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
