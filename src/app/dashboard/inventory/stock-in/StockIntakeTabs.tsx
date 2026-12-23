"use client"

import { useState } from "react"
import { LayoutGrid, PackagePlus, PieChart } from "lucide-react"
import { cn } from "@/lib/utils"

interface StockIntakeTabsProps {
  singleForm: React.ReactNode
  bulkManager: React.ReactNode
}

export function StockIntakeTabs({ singleForm, bulkManager }: StockIntakeTabsProps) {
  const [activeTab, setActiveTab] = useState<"single" | "bulk">("single")

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-card border border-border rounded-xl p-1.5 inline-flex gap-1.5 shadow-2xs">
          <button
            onClick={() => setActiveTab("single")}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2",
              activeTab === "single"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}
          >
            <PackagePlus className="w-4 h-4" />
            Single Item Entry
          </button>
          <button
            onClick={() => setActiveTab("bulk")}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2",
              activeTab === "bulk"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}
          >
            <LayoutGrid className="w-4 h-4" />
            Bulk Grid Entry
          </button>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-50 dark:bg-violet-500/15 border border-violet-200 dark:border-violet-500/30 text-xs font-semibold text-violet-800 dark:text-violet-200">
          <PieChart className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
          <span>
            {activeTab === "single"
              ? "Cost Hub: Assign 1 hub or split qty across Restaurant, Cafe Hub & Chai Hub"
              : "Cost Hub: Select a Cost Hub for each product row in the grid"}
          </span>
        </div>
      </div>

      <div>{activeTab === "single" ? singleForm : bulkManager}</div>
    </div>
  )
}
