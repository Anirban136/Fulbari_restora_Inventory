"use client"

import { useState, useMemo } from "react"
import {
  Search,
  Package,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  LayoutGrid,
  List,
  ArrowUpDown,
  History,
  User,
  Clock,
  ArrowDownToLine,
  ArrowLeftRight,
  SlidersHorizontal,
} from "lucide-react"
import { DeleteVerificationDialog } from "@/components/DeleteVerificationDialog"
import { EditItemDialog } from "./EditItemDialog"
import { removeItem } from "./actions"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn, formatDateIST, formatTimeIST } from "@/lib/utils"
import { TablePagination } from "@/components/ui/table-pagination"
import { toast } from "sonner"

type AuditLog = {
  id: string
  type: string
  itemId: string
  quantity: number
  notes: string | null
  billNo: string | null
  createdAt: Date | string
  Item: { id: string; name: string; unit: string; piecesPerBox: number | null; category: string }
  User: { id: string; name: string; role: string }
  Outlet: { id: string; name: string } | null
  Vendor: { id: string; name: string } | null
}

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

function getActionBadge(type: string) {
  switch (type) {
    case "STOCK_IN":
      return {
        label: "Stock In",
        cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        sign: "+",
      }
    case "DISPATCH":
      return {
        label: "Dispatch",
        cls: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
        sign: "-",
      }
    case "WASTE":
      return {
        label: "Waste",
        cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
        sign: "-",
      }
    case "CONSUMPTION":
      return {
        label: "Used",
        cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        sign: "-",
      }
    default:
      return {
        label: type.replace("_", " "),
        cls: "bg-muted text-foreground",
        sign: "",
      }
  }
}

export function GlobalCatalogFeed({
  items,
  categories,
  recentLogs = [],
  latestChangeByItem = {},
  isOwner,
  isManager,
}: {
  items: any[]
  categories: string[]
  recentLogs?: AuditLog[]
  latestChangeByItem?: Record<string, AuditLog>
  isOwner: boolean
  isManager: boolean
}) {
  const [workspaceTab, setWorkspaceTab] = useState<"CATALOG" | "AUDIT">("CATALOG")
  const [searchTerm, setSearchTerm] = useState("")
  const [activeCategory, setActiveCategory] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState<"ALL" | "HEALTHY" | "LOW" | "OUT">(
    "ALL"
  )
  const [sortBy, setSortBy] = useState<"NAME" | "STOCK_ASC" | "STOCK_DESC" | "PRICE_DESC">(
    "NAME"
  )
  const [viewMode, setViewMode] = useState<"TABLE" | "GRID">("GRID")
  const [itemToDelete, setItemToDelete] = useState<any>(null)
  const [historyItem, setHistoryItem] = useState<any>(null)

  // Audit log filters
  const [auditSearch, setAuditSearch] = useState("")
  const [auditType, setAuditType] = useState<string>("ALL")
  const [auditUser, setAuditUser] = useState<string>("ALL")

  // Pagination state (12 records per page for 4-col grid)
  const [catalogPage, setCatalogPage] = useState(1)
  const [catalogPageSize, setCatalogPageSize] = useState(12)
  const [auditPage, setAuditPage] = useState(1)
  const [auditPageSize, setAuditPageSize] = useState(10)

  const auditUsers = useMemo(() => {
    return Array.from(new Set(recentLogs.map((l) => l.User?.name).filter(Boolean)))
  }, [recentLogs])

  const filteredLogs = useMemo(() => {
    return recentLogs.filter((log) => {
      if (auditType !== "ALL" && log.type !== auditType) return false
      if (auditUser !== "ALL" && log.User?.name !== auditUser) return false
      if (auditSearch.trim()) {
        const q = auditSearch.toLowerCase()
        return (
          log.Item?.name.toLowerCase().includes(q) ||
          log.User?.name.toLowerCase().includes(q) ||
          (log.notes || "").toLowerCase().includes(q) ||
          (log.billNo || "").toLowerCase().includes(q) ||
          (log.Outlet?.name || "").toLowerCase().includes(q) ||
          (log.Vendor?.name || "").toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [recentLogs, auditType, auditUser, auditSearch])

  const itemHistoryLogs = useMemo(() => {
    if (!historyItem) return []
    return recentLogs.filter((l) => l.itemId === historyItem.id)
  }, [recentLogs, historyItem])

  const filteredItems = useMemo(() => {
    const filtered = items.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.category || "").toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory =
        activeCategory === "ALL" || item.category === activeCategory
      if (!matchesSearch || !matchesCategory) return false

      const isOut = item.currentStock <= 0
      const isLow =
        item.minStock > 0 && item.currentStock > 0 && item.currentStock <= item.minStock
      if (statusFilter === "OUT") return isOut
      if (statusFilter === "LOW") return isLow
      if (statusFilter === "HEALTHY") return !isOut && !isLow
      return true
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === "STOCK_ASC") return a.currentStock - b.currentStock
      if (sortBy === "STOCK_DESC") return b.currentStock - a.currentStock
      if (sortBy === "PRICE_DESC") return (b.sellPrice || 0) - (a.sellPrice || 0)
      return a.name.localeCompare(b.name)
    })
  }, [items, searchTerm, activeCategory, statusFilter, sortBy])

  const safeCatalogPage = Math.min(
    catalogPage,
    Math.max(1, Math.ceil(filteredItems.length / catalogPageSize))
  )
  const paginatedItems = useMemo(() => {
    const start = (safeCatalogPage - 1) * catalogPageSize
    return filteredItems.slice(start, start + catalogPageSize)
  }, [filteredItems, safeCatalogPage, catalogPageSize])

  const safeAuditPage = Math.min(
    auditPage,
    Math.max(1, Math.ceil(filteredLogs.length / auditPageSize))
  )
  const paginatedLogs = useMemo(() => {
    const start = (safeAuditPage - 1) * auditPageSize
    return filteredLogs.slice(start, start + auditPageSize)
  }, [filteredLogs, safeAuditPage, auditPageSize])

  return (
    <div className="space-y-4">
      {/* Segmented Pill Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setWorkspaceTab("CATALOG")}
            className={cn(
              "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 border",
              workspaceTab === "CATALOG"
                ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white border-transparent shadow-xs"
                : "bg-card text-foreground border-border hover:bg-violet-50 dark:hover:bg-violet-500/10"
            )}
          >
            <Package className="w-4 h-4" />
            <span>Catalog &amp; Stock</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[11px] font-bold",
                workspaceTab === "CATALOG"
                  ? "bg-white/20 text-white"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {filteredItems.length}
            </span>
          </button>

          <button
            onClick={() => setWorkspaceTab("AUDIT")}
            className={cn(
              "px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 border",
              workspaceTab === "AUDIT"
                ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white border-transparent shadow-xs"
                : "bg-card text-foreground border-border hover:bg-violet-50 dark:hover:bg-violet-500/10"
            )}
          >
            <History className="w-4 h-4" />
            <span>Change &amp; Audit Log</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[11px] font-bold",
                workspaceTab === "AUDIT"
                  ? "bg-white/20 text-white"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {recentLogs.length}
            </span>
          </button>
        </div>

        <span className="text-xs text-muted-foreground hidden sm:inline">
          Click any product&apos;s <History className="w-3.5 h-3.5 inline mx-0.5 text-primary" /> icon to see who changed it
        </span>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
        {workspaceTab === "CATALOG" ? (
          <>
            {/* Clean Platform Filter Toolbar */}
            <div className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#170D30]/40">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[210px] max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <Input
                    placeholder="Search product..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="h-9 pl-9 rounded-xl"
                  />
                </div>

                <select
                  value={activeCategory}
                  onChange={(e) => setActiveCategory(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-card border border-border text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
                >
                  <option value="ALL">All Categories ({items.length})</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat} ({items.filter((i) => i.category === cat).length})
                    </option>
                  ))}
                </select>

                <div className="inline-flex bg-card border border-border p-0.5 rounded-xl">
                  {[
                    { id: "ALL", label: "All" },
                    { id: "HEALTHY", label: "In Stock" },
                    { id: "LOW", label: "Low" },
                    { id: "OUT", label: "Out" },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      onClick={() => setStatusFilter(pill.id as any)}
                      className={cn(
                        "px-3 py-1 rounded-lg text-xs font-semibold transition-colors",
                        statusFilter === pill.id
                          ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-2">
                <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl px-2.5 h-9">
                  <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent text-xs font-medium text-foreground focus:outline-none cursor-pointer"
                  >
                    <option value="NAME">Sort: Name (A-Z)</option>
                    <option value="STOCK_ASC">Stock: Low to High</option>
                    <option value="STOCK_DESC">Stock: High to Low</option>
                    <option value="PRICE_DESC">Sell Price: High to Low</option>
                  </select>
                </div>

                <div className="hidden lg:inline-flex bg-card border border-border p-0.5 rounded-xl">
                  <button
                    onClick={() => setViewMode("TABLE")}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors",
                      viewMode === "TABLE"
                        ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title="Table View"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("GRID")}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors",
                      viewMode === "GRID"
                        ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title="Grid View"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* GRID VIEW (Mobile + Desktop Grid Toggle) */}
            <div
              className={cn(
                "p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5",
                viewMode === "TABLE" && "lg:hidden"
              )}
            >
              {paginatedItems.length === 0 ? (
                <div className="col-span-full py-14 text-center text-muted-foreground">
                  No products match your filter
                </div>
              ) : (
                paginatedItems.map((item) => {
                  const isCritical = item.currentStock <= 0
                  const isLow =
                    item.minStock > 0 &&
                    item.currentStock > 0 &&
                    item.currentStock <= item.minStock
                  const lastLog = latestChangeByItem[item.id]
                  const hasConversion = (item.piecesPerBox || 0) > 1
                  const stockValue = Math.max(0, item.currentStock) * (item.costPerUnit || 0)
                  const progress = Math.min(
                    Math.max(
                      (item.currentStock / ((item.minStock || 10) * 4)) * 100,
                      8
                    ),
                    100
                  )

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "rounded-xl border p-4 flex flex-col justify-between gap-3 transition-all hover:shadow-md",
                        isCritical
                          ? "border-rose-200 dark:border-rose-500/30 bg-rose-50/40 dark:bg-rose-500/[0.05]"
                          : isLow
                            ? "border-amber-200 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-500/[0.05]"
                            : "border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/35 dark:bg-emerald-500/[0.04]"
                      )}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <h3
                            className="text-sm font-bold text-foreground truncate"
                            title={item.name}
                          >
                            {item.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full border text-[10px] font-semibold",
                                getCategoryBadgeClass(item.category || "Uncategorized")
                              )}
                            >
                              {item.category || "Uncategorized"}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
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
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            onClick={() => setHistoryItem(item)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-background/80"
                            title="View change history"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <EditItemDialog
                            item={item}
                            existingCategories={categories}
                            isOwner={isOwner}
                            isManager={isManager}
                          />
                          {(isOwner || isManager) && (
                            <button
                              onClick={() => setItemToDelete(item)}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                              title="Delete item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Stock Progress Bar + Qty */}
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
                        <div className="flex items-center justify-between text-xs pt-0.5">
                          <span className="text-[11px] text-muted-foreground font-medium">
                            Min: {item.minStock || 0} {item.unit}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-md font-bold tabular-nums",
                              isCritical
                                ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                                : isLow
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200"
                                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            )}
                          >
                            {item.currentStock} {hasConversion ? "pcs" : item.unit}
                          </span>
                        </div>
                      </div>

                      {/* Pricing & Value Footer */}
                      <div className="flex items-center justify-between pt-2 border-t border-border/70 text-xs tabular-nums">
                        <div>
                          <span className="text-amber-700 dark:text-amber-300 font-semibold">
                            Buy ₹{item.costPerUnit?.toFixed(0) || "0"}
                          </span>
                          <span className="text-muted-foreground mx-1">·</span>
                          <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                            Sell ₹{item.sellPrice?.toFixed(0) || "0"}
                          </span>
                        </div>
                        <span className="font-bold text-violet-700 dark:text-violet-300">
                          Val ₹{stockValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                        </span>
                      </div>

                      {lastLog && (
                        <p className="text-[11px] text-muted-foreground truncate pt-1 border-t border-border/50">
                          {lastLog.User?.name || "System"} ·{" "}
                          <span className="font-semibold">
                            {getActionBadge(lastLog.type).label}
                          </span>
                        </p>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            {/* DESKTOP TABLE VIEW */}
            {viewMode === "TABLE" && (
              <Table className="hidden lg:table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Buy / Sell (₹)</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Changed By</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="h-40 text-center text-muted-foreground"
                      >
                        No products match your search
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedItems.map((item) => {
                      const isCritical = item.currentStock <= 0
                      const isLow =
                        item.minStock > 0 &&
                        item.currentStock > 0 &&
                        item.currentStock <= item.minStock
                      const hasConversion = item.piecesPerBox > 0
                      const stockValue =
                        Math.max(0, item.currentStock) * (item.costPerUnit || 0)
                      const lastLog = latestChangeByItem[item.id]
                      const badge = lastLog ? getActionBadge(lastLog.type) : null

                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-violet-100/80 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="font-semibold text-foreground">{item.name}</p>
                                {hasConversion && (
                                  <p className="text-xs text-muted-foreground">
                                    {item.piecesPerBox} pcs / {item.unit}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TableCell>

                          <TableCell>
                            <span className={cn(
                              "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                              item.category === "Uncategorized" || !item.category
                                ? "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-500/20 dark:text-slate-200 dark:border-slate-400/30"
                                : "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/30"
                            )}>
                              {item.category || "Uncategorized"}
                            </span>
                          </TableCell>

                          <TableCell className="text-right font-semibold tabular-nums">
                            <div className="inline-flex flex-col items-end gap-1 min-w-[90px]">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold",
                                  isCritical
                                    ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                                    : isLow
                                      ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                      : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                                )}
                              >
                                {item.currentStock} {hasConversion ? "pcs" : item.unit}
                              </span>
                              <div className="w-20 h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full rounded-full",
                                    isCritical
                                      ? "bg-rose-500"
                                      : isLow
                                        ? "bg-amber-500"
                                        : "bg-emerald-500"
                                  )}
                                  style={{
                                    width: `${isCritical ? 0 : Math.min(Math.max((item.currentStock / ((item.minStock || 10) * 4)) * 100, 10), 100)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="text-right text-xs tabular-nums">
                            <span className="text-amber-700 dark:text-amber-300 font-semibold">
                              ₹{item.costPerUnit?.toFixed(2) || "0.00"}
                            </span>
                            <span className="text-muted-foreground mx-1">/</span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              ₹{item.sellPrice?.toFixed(2) || "0.00"}
                            </span>
                          </TableCell>

                          <TableCell className="text-right font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                            ₹{stockValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                          </TableCell>

                          <TableCell>
                            {isCritical ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                                <AlertTriangle className="w-3 h-3" /> Out of Stock
                              </span>
                            ) : isLow ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                <AlertTriangle className="w-3 h-3" /> Low Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                <CheckCircle2 className="w-3 h-3" /> In Stock
                              </span>
                            )}
                          </TableCell>

                          <TableCell>
                            {lastLog && badge ? (
                              <button
                                type="button"
                                onClick={() => setHistoryItem(item)}
                                className="text-left group hover:underline"
                              >
                                <div className="flex items-center gap-1.5 text-xs">
                                  <span className="font-medium text-foreground">
                                    {lastLog.User?.name}
                                  </span>
                                  <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium", badge.cls)}>
                                    {badge.label} {badge.sign}{lastLog.quantity}
                                  </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                  {formatDateIST(new Date())} · {formatTimeIST(new Date())}
                                </p>
                              </button>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Updated {formatDateIST(new Date())}
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setHistoryItem(item)}
                                className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                                title="View change history"
                              >
                                <History className="w-4 h-4" />
                              </button>
                              <EditItemDialog
                                item={item}
                                existingCategories={categories}
                                isOwner={isOwner}
                                isManager={isManager}
                              />
                              {(isOwner || isManager) && (
                                <button
                                  onClick={() => setItemToDelete(item)}
                                  className="p-1.5 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                                  title={`Delete ${item.name}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            )}

            <TablePagination
              totalItems={filteredItems.length}
              currentPage={safeCatalogPage}
              pageSize={catalogPageSize}
              onPageChange={setCatalogPage}
              onPageSizeChange={(size) => {
                setCatalogPageSize(size)
                setCatalogPage(1)
              }}
            />
          </>
        ) : (
          /* CHANGE & AUDIT LOG TAB (Who Changed What) */
          <div>
            <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <Input
                    placeholder="Search item, staff, bill #, outlet..."
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    className="h-9 pl-9"
                  />
                </div>

                <select
                  value={auditType}
                  onChange={(e) => setAuditType(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-card border border-border text-xs font-medium text-foreground"
                >
                  <option value="ALL">All Actions</option>
                  <option value="STOCK_IN">Stock In</option>
                  <option value="DISPATCH">Dispatch</option>
                  <option value="WASTE">Waste</option>
                  <option value="CONSUMPTION">Consumption</option>
                  <option value="ADJUSTMENT">Adjustment</option>
                </select>

                <select
                  value={auditUser}
                  onChange={(e) => setAuditUser(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-card border border-border text-xs font-medium text-foreground"
                >
                  <option value="ALL">All Staff ({auditUsers.length})</option>
                  {auditUsers.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <span className="text-xs text-muted-foreground">
                Showing {filteredLogs.length} recent changes
              </span>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Changed By</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Qty Change</TableHead>
                  <TableHead>Outlet / Vendor / Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center text-muted-foreground">
                      No activity logs match your filters
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedLogs.map((log) => {
                    const badge = getActionBadge(log.type)
                    const unitLabel = log.Item?.piecesPerBox ? "pcs" : log.Item?.unit
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="font-medium text-foreground">
                            {formatDateIST(new Date())}
                          </div>
                          <div>{formatTimeIST(new Date())}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[11px] font-bold shrink-0">
                              {log.User?.name?.[0]?.toUpperCase() || "U"}
                            </span>
                            <div>
                              <p className="font-medium text-foreground text-sm">
                                {log.User?.name}
                              </p>
                              <p className="text-[11px] text-muted-foreground capitalize">
                                {log.User?.role?.toLowerCase().replace("_", " ")}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-xs font-medium",
                              badge.cls
                            )}
                          >
                            {badge.label}
                          </span>
                        </TableCell>
                        <TableCell className="font-semibold text-foreground">
                          {log.Item?.name}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold">
                          <span
                            className={
                              log.type === "STOCK_IN"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }
                          >
                            {badge.sign}
                            {log.quantity} {unitLabel}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-normal max-w-xs">
                          {[
                            log.Outlet?.name ? `Outlet: ${log.Outlet.name}` : null,
                            log.Vendor?.name ? `Vendor: ${log.Vendor.name}` : null,
                            log.billNo ? `Bill #${log.billNo}` : null,
                            log.notes || null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>

            <TablePagination
              totalItems={filteredLogs.length}
              currentPage={safeAuditPage}
              pageSize={auditPageSize}
              onPageChange={setAuditPage}
              onPageSizeChange={(size) => {
                setAuditPageSize(size)
                setAuditPage(1)
              }}
            />
          </div>
        )}
      </div>

      {/* Per-Product Change History Modal */}
      <Dialog open={!!historyItem} onOpenChange={(o) => !o && setHistoryItem(null)}>
        <DialogContent className="sm:max-w-2xl bg-card border-border rounded-xl shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              Change History — {historyItem?.name}
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[420px] overflow-y-auto border border-border rounded-lg">
            {itemHistoryLogs.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No recent ledger changes recorded for this product.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date / Time</TableHead>
                    <TableHead>Who</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itemHistoryLogs.map((log) => {
                    const badge = getActionBadge(log.type)
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs">
                          <div className="font-medium">{formatDateIST(new Date())}</div>
                          <div className="text-muted-foreground">
                            {formatTimeIST(new Date())}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {log.User?.name}
                        </TableCell>
                        <TableCell>
                          <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium", badge.cls)}>
                            {badge.label}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-xs">
                          {badge.sign}
                          {log.quantity}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-normal">
                          {[log.Outlet?.name, log.Vendor?.name, log.billNo ? `#${log.billNo}` : null, log.notes]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <DeleteVerificationDialog
        open={!!itemToDelete}
        onOpenChange={(open) => !open && setItemToDelete(null)}
        itemName={itemToDelete?.name || ""}
        title="Delete Catalog Item?"
        description="Permanently remove this product and all associated ledger history."
        requirePin={false}
        onConfirm={async (pin) => {
          await removeItem(itemToDelete.id, pin)
          toast.success(`${itemToDelete.name} has been removed from catalog`)
        }}
      />
    </div>
  )
}
