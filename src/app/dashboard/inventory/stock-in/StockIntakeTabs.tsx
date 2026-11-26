"use client"

import { useState } from "react"
import { LayoutGrid, PackagePlus } from "lucide-react"
import { cn } from "@/lib/utils"

interface StockIntakeTabsProps {
  singleForm: React.ReactNode
  bulkManager: React.ReactNode
}

export function StockIntakeTabs({ singleForm, bulkManager }: StockIntakeTabsProps) {
  const [activeTab, setActiveTab] = useState<"single" | "bulk">("single")

  return (
    <div className="space-y-5">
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

      <div>{activeTab === "single" ? singleForm : bulkManager}</div>
    </div>
  )
}
