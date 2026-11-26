"use client"

import { useState } from "react"
import { AlertTriangle, ArrowRight, X } from "lucide-react"
import Link from "next/link"

export function CriticalSupplyAlert({ criticalAlerts }: { criticalAlerts: any[] }) {
  const [isDismissed, setIsDismissed] = useState(false)

  if (isDismissed || criticalAlerts.length === 0) return null

  return (
    <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-xl p-4 sm:p-5 relative">
      <button
        onClick={() => setIsDismissed(true)}
        className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"
        title="Dismiss Alert"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pr-8">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                Low Stock Alert
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                {criticalAlerts.length} items
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mt-2.5">
              {criticalAlerts.slice(0, 8).map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-card border border-rose-200/80 dark:border-rose-500/20 text-xs font-medium text-foreground"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${item.currentStock === 0 ? "bg-rose-500" : "bg-amber-500"
                      }`}
                  />
                  <span>{item.name}</span>
                  <span className="text-[11px] text-rose-600 dark:text-rose-400">
                    ({item.currentStock === 0 ? "Out" : `${item.currentStock} ${item.unit}`})
                  </span>
                </span>
              ))}
              {criticalAlerts.length > 8 && (
                <span className="px-2.5 py-1 rounded-md bg-card border border-border text-xs text-muted-foreground">
                  +{criticalAlerts.length - 8} more
                </span>
              )}
            </div>
          </div>
        </div>

        <Link
          href="/dashboard/inventory"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0 transition-colors"
        >
          Restock Now <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  )
}
