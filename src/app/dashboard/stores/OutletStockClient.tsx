"use client"

import { useState, useMemo } from "react"
import {
  Search,
  History,
  Box,
  Building2,
  Calendar,
  Edit2,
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
  const [searchQuery, setSearchQuery] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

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

  const filteredStock = useMemo(() => {
    if (!selectedOutlet) return []
    return selectedOutlet.Stock.filter((stock: any) => {
      const matchesSearch = stock.Item.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
      const matchesCategory =
        selectedCategory === "ALL" ||
        (stock.Item.category || "Uncategorized") === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [selectedOutlet, searchQuery, selectedCategory])

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Outlets Stock"
        subtitle="View and inline-adjust live inventory levels across every outlet"
      />

      {/* Outlet Type & Location Selector + Search */}
      <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 pt-3 border-b border-border flex items-center gap-6 overflow-x-auto no-scrollbar">
          {types.map((type) => (
            <button
              key={type}
              onClick={() => handleTypeChange(type)}
              className={cn(
                "pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap capitalize",
                selectedType === type
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {type.toLowerCase().replace("_", " ")}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {outletsForType.length > 1 &&
              outletsForType.map((outlet) => (
                <button
                  key={outlet.id}
                  onClick={() => setSelectedOutletId(outlet.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
                    selectedOutletId === outlet.id
                      ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white border-transparent"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  )}
                >
                  {outlet.name}
                </button>
              ))}

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 px-3 rounded-lg bg-card border border-border text-xs font-medium text-foreground focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 lg:max-w-xs">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              placeholder="Search outlet stock..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-9 bg-card border-border rounded-lg text-sm"
            />
          </div>
        </div>

        {/* Desktop Table */}
        {selectedOutlet && (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="px-5 py-3 text-xs font-bold">
                      Product
                    </TableHead>
                    <TableHead className="px-5 py-3 text-xs font-bold">
                      Category
                    </TableHead>
                    <TableHead className="px-5 py-3 text-xs font-bold">
                      Stock Level
                    </TableHead>
                    <TableHead className="px-5 py-3 text-xs font-bold text-right">
                      Quantity (Click to Edit)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStock.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="h-40 text-center text-muted-foreground"
                      >
                        <Box className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No stock items found</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredStock
                      .slice(
                        (Math.min(page, Math.max(1, Math.ceil(filteredStock.length / pageSize))) - 1) *
                          pageSize,
                        Math.min(page, Math.max(1, Math.ceil(filteredStock.length / pageSize))) *
                          pageSize
                      )
                      .map((stock: any) => {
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
                        >
                          <TableCell className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                                isCritical
                                  ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                                  : isLow
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                              )}>
                                <Box className="w-4 h-4" />
                              </div>
                              <span className="font-semibold text-foreground">
                                {stock.Item.name}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell className="px-5 py-3.5">
                            <span className={cn(
                              "px-2.5 py-0.5 rounded-full border text-xs font-semibold",
                              getCategoryBadgeClass(stock.Item.category || "Uncategorized")
                            )}>
                              {stock.Item.category || "Uncategorized"}
                            </span>
                          </TableCell>

                          <TableCell className="px-5 py-3.5 w-64">
                            <div className="space-y-1">
                              <div className="h-2.5 w-full bg-slate-200 dark:bg-white/15 rounded-full overflow-hidden">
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

                          <TableCell className="px-5 py-3.5 text-right">
                            <div
                              onClick={() => {
                                if (editingStockId !== stock.id) {
                                  setEditingStockId(stock.id)
                                  setEditQuantity(stock.quantity.toString())
                                }
                              }}
                              className={cn(
                                "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border cursor-pointer transition-colors",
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
                                  <span
                                    className={cn(
                                      "font-bold text-sm",
                                      isCritical
                                        ? "text-rose-600"
                                        : isLow
                                        ? "text-amber-600"
                                        : "text-emerald-600"
                                    )}
                                  >
                                    {stock.quantity}{" "}
                                    {stock.Item.piecesPerBox ? "pcs" : stock.Item.unit}
                                  </span>
                                  <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden divide-y divide-border">
              {filteredStock
                .slice(
                  (Math.min(page, Math.max(1, Math.ceil(filteredStock.length / pageSize))) - 1) *
                    pageSize,
                  Math.min(page, Math.max(1, Math.ceil(filteredStock.length / pageSize))) *
                    pageSize
                )
                .map((stock: any) => {
                const isLow = stock.quantity <= (stock.Item.minStock || 0)
                return (
                  <div key={stock.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-foreground">
                        {stock.Item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stock.Item.category || "Uncategorized"}
                      </p>
                    </div>
                    <div
                      onClick={() => {
                        if (editingStockId !== stock.id) {
                          setEditingStockId(stock.id)
                          setEditQuantity(stock.quantity.toString())
                        }
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer",
                        isLow
                          ? "bg-rose-50 border-rose-200 text-rose-700"
                          : "bg-muted/40 border-border text-foreground"
                      )}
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
                          className="w-20 h-7 text-xs font-bold text-right"
                        />
                      ) : (
                        `${stock.quantity} ${
                          stock.Item.piecesPerBox ? "pcs" : stock.Item.unit
                        }`
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <TablePagination
              totalItems={filteredStock.length}
              currentPage={Math.min(page, Math.max(1, Math.ceil(filteredStock.length / pageSize)))}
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

      {/* Recent Network Movement */}
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Recent Stock Movement
            </h3>
            <p className="text-xs text-muted-foreground">
              Latest consumption &amp; manual adjustments
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {recentConsumptions.length === 0 ? (
            <div className="col-span-full py-10 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
              No recent stock movement recorded
            </div>
          ) : (
            recentConsumptions.map((entry) => (
              <div
                key={entry.id}
                className="p-3.5 rounded-xl border border-border bg-muted/20 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground truncate">
                      {entry.Item.name}
                    </span>
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full shrink-0",
                        entry.type === "CONSUMPTION" ? "bg-rose-500" : "bg-emerald-500"
                      )}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(entry.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                    <Building2 className="w-3 h-3 shrink-0" />
                    {entry.Outlet?.name || "Outlet"}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-bold",
                      entry.type === "CONSUMPTION"
                        ? "text-rose-600"
                        : "text-emerald-600"
                    )}
                  >
                    {entry.type === "CONSUMPTION" ? "-" : "+"}
                    {entry.quantity}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
