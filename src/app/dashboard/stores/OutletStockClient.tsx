"use client"

import { useState, useMemo } from "react"
import {
  Search,
  History,
  Box,
  Building2,
  Calendar,
  Edit2,
  LayoutGrid,
  List,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Layers,
} from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { HeroHeader } from "@/components/ui/hero-header"
import { cn } from "@/lib/utils"
import { adjustOutletStock } from "../inventory/actions"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { TablePagination } from "@/components/ui/table-pagination"

const CATEGORY_BADGE_CLASSES = [
  "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-400/30",
  "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/30",
  "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/30",
  "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30",
  "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/30",
  "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-500/20 dark:text-fuchsia-200 dark:border-fuchsia-400/30",
]

function getCategoryBadgeClass(category: string): string {
  const str = category || "Uncategorized"
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  return CATEGORY_BADGE_CLASSES[hash % CATEGORY_BADGE_CLASSES.length]
}

type StockStatusFilter = "ALL" | "IN_STOCK" | "LOW" | "OUT"

export function OutletStockClient({
  outlets,
  recentConsumptions,
}: {
  outlets: any[]
  recentConsumptions: any[]
}) {
  const [selectedType, setSelectedType] = useState<string>(
    outlets[0]?.type || "ALL"
  )
  const [selectedOutletId, setSelectedOutletId] = useState(outlets[0]?.id || "")
  const [selectedCategory, setSelectedCategory] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>("ALL")
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"GRID" | "TABLE">("GRID")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)

  const [editingStockId, setEditingStockId] = useState<string | null>(null)
  const [editQuantity, setEditQuantity] = useState<string>("")
  const [isSaving, setIsSaving] = useState(false)

  const handleSaveInline = async (stock: any) => {
    if (!editQuantity) {
      setEditingStockId(null)
      return
    }
    const newQty = parseFloat(editQuantity)
    if (isNaN(newQty) || newQty < 0) {
      toast.error("Invalid quantity")
      setEditingStockId(null)
      return
    }
    const diff = newQty - stock.quantity
    if (diff === 0) {
      setEditingStockId(null)
      return
    }

    setIsSaving(true)
    try {
      const formData = new FormData()
      formData.append("outletId", selectedOutletId)
      formData.append("itemId", stock.itemId)
      formData.append("quantity", Math.abs(diff).toString())
      formData.append("mode", diff > 0 ? "ADD" : "REMOVE")
      await adjustOutletStock(formData)
      toast.success("Stock adjusted successfully!")
      setEditingStockId(null)
    } catch (error: any) {
      toast.error(error.message || "Failed to adjust stock")
    } finally {
      setIsSaving(false)
    }
  }

  const groupedOutlets = useMemo(() => {
    const groups: Record<string, any[]> = {}
    outlets.forEach((o) => {
      const type = o.type?.toUpperCase() || "UNCATEGORIZED"
      if (!groups[type]) groups[type] = []
      const existing = groups[type].find((prev) => prev.name === o.name)
      if (existing) {
        if ((o.Stock?.length || 0) > (existing.Stock?.length || 0)) {
          const index = groups[type].indexOf(existing)
          groups[type][index] = o
        }
      } else {
        groups[type].push(o)
      }
    })
    return groups
  }, [outlets])

  const types = Object.keys(groupedOutlets)
  const outletsForType =
    selectedType === "ALL" ? outlets : groupedOutlets[selectedType] || []
  const selectedOutlet = outlets.find((o) => o.id === selectedOutletId)

  const handleTypeChange = (type: string) => {
    setSelectedType(type)
    setSelectedCategory("ALL")
    setStatusFilter("ALL")
    setPage(1)
    const outletsInType = groupedOutlets[type]
    if (outletsInType && outletsInType.length > 0) {
      setSelectedOutletId(outletsInType[0].id)
    }
  }

  const categories = useMemo(() => {
    if (!selectedOutlet) return []
    const cats = new Set<string>(
      selectedOutlet.Stock.map((s: any) => s.Item.category || "Uncategorized")
    )
    return Array.from(cats).sort()
  }, [selectedOutlet])

  const stockStats = useMemo(() => {
    const all = selectedOutlet?.Stock || []
    let inStock = 0
    let low = 0
    let out = 0
    for (const s of all) {
      if (s.quantity <= 0) out++
      else if (s.quantity <= (s.Item.minStock || 0)) low++
      else inStock++
    }
    return { total: all.length, inStock, low, out }
  }, [selectedOutlet])

  const filteredStock = useMemo(() => {
    if (!selectedOutlet) return []
    return selectedOutlet.Stock.filter((stock: any) => {
      const matchesSearch = stock.Item.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
      const matchesCategory =
        selectedCategory === "ALL" ||
        (stock.Item.category || "Uncategorized") === selectedCategory

      const isOut = stock.quantity <= 0
      const isLow = stock.quantity > 0 && stock.quantity <= (stock.Item.minStock || 0)
      const isHealthy = stock.quantity > 0 && !isLow

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "IN_STOCK" && isHealthy) ||
        (statusFilter === "LOW" && isLow) ||
        (statusFilter === "OUT" && isOut)

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [selectedOutlet, searchQuery, selectedCategory, statusFilter])

  const safePage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredStock.length / pageSize))
  )
  const paginatedStock = filteredStock.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  return (
    <div className="space-y-5">
      <HeroHeader
        title="Outlets Stock"
        subtitle="View and inline-adjust live inventory levels across every outlet"
      />

      {/* 4 Bright Full-Color Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("ALL")
            setPage(1)
          }}
          className={cn(
            "aurora-kpi-violet border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-left transition-all cursor-pointer hover:brightness-105",
            statusFilter === "ALL" && "ring-2 ring-white/60 ring-offset-2 ring-offset-background"
          )}
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
              Total Items
            </p>
            <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
              {stockStats.total}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("IN_STOCK")
            setPage(1)
          }}
          className={cn(
            "aurora-kpi-emerald border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-left transition-all cursor-pointer hover:brightness-105",
            statusFilter === "IN_STOCK" && "ring-2 ring-emerald-400 ring-offset-2 ring-offset-background"
          )}
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
              In Stock
            </p>
            <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
              {stockStats.inStock}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("LOW")
            setPage(1)
          }}
          className={cn(
            "aurora-kpi-indigo border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-left transition-all cursor-pointer hover:brightness-105",
            statusFilter === "LOW" && "ring-2 ring-indigo-400 ring-offset-2 ring-offset-background"
          )}
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
              Low Stock
            </p>
            <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
              {stockStats.low}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("OUT")
            setPage(1)
          }}
          className={cn(
            "aurora-kpi-rose border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-left transition-all cursor-pointer hover:brightness-105",
            statusFilter === "OUT" && "ring-2 ring-rose-400 ring-offset-2 ring-offset-background"
          )}
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
              Out / Negative
            </p>
            <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
              {stockStats.out}
            </p>
          </div>
        </button>
      </div>

      {/* Main Stock Browser Card */}
      <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        {/* Outlet Type Pill Bar + View Toggle */}
        <div className="px-4 sm:px-5 py-3 border-b border-border bg-slate-50/70 dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {types.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleTypeChange(type)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap capitalize cursor-pointer",
                  selectedType === type
                    ? "bg-[#6D28D9] text-white shadow-sm"
                    : "bg-background border border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {type.toLowerCase().replace("_", " ")}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center bg-muted/60 p-1 rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setViewMode("GRID")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                viewMode === "GRID"
                  ? "bg-[#6D28D9] text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("TABLE")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                viewMode === "TABLE"
                  ? "bg-[#6D28D9] text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="p-4 sm:px-5 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {outletsForType.length > 1 &&
              outletsForType.map((outlet) => (
                <button
                  key={outlet.id}
                  type="button"
                  onClick={() => {
                    setSelectedOutletId(outlet.id)
                    setPage(1)
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer",
                    selectedOutletId === outlet.id
                      ? "bg-violet-600 text-white border-transparent"
                      : "bg-background text-muted-foreground border-border hover:text-foreground"
                  )}
                >
                  {outlet.name}
                </button>
              ))}

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value)
                setPage(1)
              }}
              className="h-9 px-3 rounded-lg bg-background border border-border text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500/30"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "ALL", label: `All (${stockStats.total})`, activeCls: "bg-slate-800 text-white dark:bg-white dark:text-slate-900" },
                { id: "IN_STOCK", label: `In Stock (${stockStats.inStock})`, activeCls: "bg-emerald-600 text-white" },
                { id: "LOW", label: `Low (${stockStats.low})`, activeCls: "bg-amber-600 text-white" },
                { id: "OUT", label: `Out (${stockStats.out})`, activeCls: "bg-rose-600 text-white" },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(pill.id as StockStatusFilter)
                    setPage(1)
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border",
                    statusFilter === pill.id
                      ? cn(pill.activeCls, "border-transparent shadow-xs")
                      : "bg-background border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex-1 lg:max-w-xs">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              placeholder="Search outlet stock..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              className="h-9 pl-9 bg-background border-border rounded-lg text-sm"
            />
          </div>
        </div>

        {/* Content Area */}
        {selectedOutlet && (
          <>
            {filteredStock.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <Box className="w-9 h-9 mx-auto mb-2 opacity-35" />
                <p className="text-sm font-medium">No stock items match your filter</p>
              </div>
            ) : viewMode === "GRID" ? (
              /* Visual Card Grid View */
              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {paginatedStock.map((stock: any) => {
                  const isCritical = stock.quantity <= 0
                  const isLow =
                    stock.quantity > 0 &&
                    stock.quantity <= (stock.Item.minStock || 0)
                  const progress = Math.min(
                    Math.max(
                      (stock.quantity / (stock.Item.minStock * 5 || 100)) * 100,
                      8
                    ),
                    100
                  )

                  return (
                    <div
                      key={stock.id}
                      className={cn(
                        "rounded-xl border p-4 flex flex-col justify-between gap-3 transition-all hover:shadow-md",
                        isCritical
                          ? "border-rose-200 dark:border-rose-500/30 bg-rose-50/40 dark:bg-rose-500/[0.05]"
                          : isLow
                          ? "border-amber-200 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-500/[0.05]"
                          : "border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/35 dark:bg-emerald-500/[0.04]"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-foreground truncate" title={stock.Item.name}>
                            {stock.Item.name}
                          </h4>
                          <span
                            className={cn(
                              "inline-block mt-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold",
                              getCategoryBadgeClass(stock.Item.category || "Uncategorized")
                            )}
                          >
                            {stock.Item.category || "Uncategorized"}
                          </span>
                        </div>

                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0",
                            isCritical
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-200"
                              : isLow
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200"
                              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-200"
                          )}
                        >
                          {isCritical ? "Out" : isLow ? "Low" : "In Stock"}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="h-2 w-full bg-slate-200/80 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all",
                              isCritical
                                ? "bg-rose-500"
                                : isLow
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                            )}
                            style={{ width: `${isCritical ? 0 : progress}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-muted-foreground font-medium">
                            Min: {stock.Item.minStock || 0} {stock.Item.unit}
                          </span>

                          <div
                            onClick={() => {
                              if (editingStockId !== stock.id) {
                                setEditingStockId(stock.id)
                                setEditQuantity(stock.quantity.toString())
                              }
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer transition-colors",
                              isCritical
                                ? "border-rose-300 bg-rose-100/70 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
                                : isLow
                                ? "border-amber-300 bg-amber-100/70 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200"
                                : "border-emerald-300 bg-emerald-100/70 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                            )}
                            title="Click to edit stock"
                          >
                            {editingStockId === stock.id ? (
                              <Input
                                autoFocus
                                type="number"
                                step="0.01"
                                value={editQuantity}
                                onChange={(e) => setEditQuantity(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") e.currentTarget.blur()
                                  if (e.key === "Escape") setEditingStockId(null)
                                }}
                                onBlur={() => handleSaveInline(stock)}
                                disabled={isSaving}
                                className="w-20 h-6 text-xs font-bold text-right"
                              />
                            ) : (
                              <>
                                <span className="font-bold text-xs tabular-nums">
                                  {stock.quantity}{" "}
                                  {stock.Item.piecesPerBox ? "pcs" : stock.Item.unit}
                                </span>
                                <Edit2 className="w-3 h-3 opacity-70" />
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* Compact Zebra-Striped Table View */
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] hover:bg-transparent">
                      <TableHead className="px-5 py-3 text-xs font-bold text-white uppercase">
                        Product
                      </TableHead>
                      <TableHead className="px-5 py-3 text-xs font-bold text-white uppercase">
                        Category
                      </TableHead>
                      <TableHead className="px-5 py-3 text-xs font-bold text-white uppercase">
                        Status
                      </TableHead>
                      <TableHead className="px-5 py-3 text-xs font-bold text-white uppercase">
                        Stock Level
                      </TableHead>
                      <TableHead className="px-5 py-3 text-xs font-bold text-white uppercase text-right">
                        Quantity (Click to Edit)
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedStock.map((stock: any) => {
                      const isCritical = stock.quantity <= 0
                      const isLow =
                        stock.quantity > 0 &&
                        stock.quantity <= (stock.Item.minStock || 0)
                      const progress = Math.min(
                        Math.max(
                          (stock.quantity / (stock.Item.minStock * 5 || 100)) * 100,
                          5
                        ),
                        100
                      )

                      return (
                        <TableRow
                          key={stock.id}
                          className="even:bg-violet-50/40 dark:even:bg-violet-500/[0.04] hover:bg-violet-100/40 dark:hover:bg-violet-500/10"
                        >
                          <TableCell className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div
                                className={cn(
                                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                                  isCritical
                                    ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                                    : isLow
                                    ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                                )}
                              >
                                <Box className="w-4 h-4" />
                              </div>
                              <span className="font-semibold text-foreground text-sm">
                                {stock.Item.name}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell className="px-5 py-3">
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full border text-xs font-semibold",
                                getCategoryBadgeClass(
                                  stock.Item.category || "Uncategorized"
                                )
                              )}
                            >
                              {stock.Item.category || "Uncategorized"}
                            </span>
                          </TableCell>

                          <TableCell className="px-5 py-3">
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase",
                                isCritical
                                  ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                                  : isLow
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                              )}
                            >
                              {isCritical ? "Out" : isLow ? "Low" : "In Stock"}
                            </span>
                          </TableCell>

                          <TableCell className="px-5 py-3 w-52">
                            <div className="space-y-1">
                              <div className="h-2 w-full bg-slate-200 dark:bg-white/15 rounded-full overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-all",
                                    isCritical
                                      ? "bg-rose-500"
                                      : isLow
                                      ? "bg-amber-500"
                                      : "bg-emerald-500"
                                  )}
                                  style={{ width: `${isCritical ? 0 : progress}%` }}
                                />
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                Min: {stock.Item.minStock || 0} {stock.Item.unit}
                              </p>
                            </div>
                          </TableCell>

                          <TableCell className="px-5 py-3 text-right">
                            <div
                              onClick={() => {
                                if (editingStockId !== stock.id) {
                                  setEditingStockId(stock.id)
                                  setEditQuantity(stock.quantity.toString())
                                }
                              }}
                              className={cn(
                                "inline-flex items-center gap-2 px-3 py-1 rounded-lg border cursor-pointer transition-colors",
                                isCritical
                                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                                  : isLow
                                  ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                                  : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                              )}
                              title="Click to edit stock"
                            >
                              {editingStockId === stock.id ? (
                                <Input
                                  autoFocus
                                  type="number"
                                  step="0.01"
                                  value={editQuantity}
                                  onChange={(e) => setEditQuantity(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") e.currentTarget.blur()
                                    if (e.key === "Escape") setEditingStockId(null)
                                  }}
                                  onBlur={() => handleSaveInline(stock)}
                                  disabled={isSaving}
                                  className="w-20 h-7 text-sm font-bold text-right"
                                />
                              ) : (
                                <>
                                  <span className="font-bold text-sm tabular-nums">
                                    {stock.quantity}{" "}
                                    {stock.Item.piecesPerBox ? "pcs" : stock.Item.unit}
                                  </span>
                                  <Edit2 className="w-3.5 h-3.5 opacity-70" />
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            <TablePagination
              totalItems={filteredStock.length}
              currentPage={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
            />
          </>
        )}
      </div>

      {/* Recent Stock Movement */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Recent Stock Movement
              </h3>
              <p className="text-xs text-muted-foreground">
                Latest consumption &amp; manual adjustments
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {recentConsumptions.length === 0 ? (
            <div className="col-span-full py-10 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
              No recent stock movement recorded
            </div>
          ) : (
            recentConsumptions.map((entry) => {
              const isConsumption = entry.type === "CONSUMPTION"
              return (
                <div
                  key={entry.id}
                  className={cn(
                    "p-3.5 rounded-xl border border-l-4 flex flex-col justify-between gap-2.5",
                    isConsumption
                      ? "border-border border-l-rose-500 bg-rose-50/30 dark:bg-rose-500/[0.04]"
                      : "border-border border-l-emerald-500 bg-emerald-50/30 dark:bg-emerald-500/[0.04]"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {entry.Item.name}
                      </span>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase",
                          isConsumption
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                        )}
                      >
                        {isConsumption ? "Used" : "Adj"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(entry.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/70">
                    <span className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                      <Building2 className="w-3 h-3 shrink-0" />
                      {entry.Outlet?.name || "Outlet"}
                    </span>
                    <span
                      className={cn(
                        "text-sm font-bold tabular-nums",
                        isConsumption
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      {isConsumption ? "-" : "+"}
                      {entry.quantity}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
