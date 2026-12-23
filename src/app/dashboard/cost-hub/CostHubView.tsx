"use client"

import { useState, useMemo } from "react"
import {
  PieChart,
  Store,
  Coffee,
  CupSoda,
  IndianRupee,
  Search,
  Calendar,
  X,
  FileSpreadsheet,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { TablePagination } from "@/components/ui/table-pagination"
import { formatDateIST, formatTimeIST, cn } from "@/lib/utils"
import * as XLSX from "xlsx"

export interface CostHubAllocationRow {
  id: string
  outletId: string
  outletName: string
  outletType: string
  itemName: string
  itemUnit: string
  itemCategory: string
  quantity: number
  unitCost: number
  totalCost: number
  vendorName: string | null
  billNo: string | null
  userName: string
  notes: string | null
  createdAt: string
}

export interface CostHubOutlet {
  id: string
  name: string
  type: string
}

function getISTDateKey(d: Date | string): string {
  const ist = new Date(new Date(d).getTime() + 5.5 * 3600000)
  return ist.toISOString().slice(0, 10)
}

function getHubIcon(type: string, name: string) {
  const upper = `${type} ${name}`.toUpperCase()
  if (upper.includes("CHAI")) return CupSoda
  if (upper.includes("CAFE")) return Coffee
  return Store
}

function getHubStyles(type: string, name: string) {
  const upper = `${type} ${name}`.toUpperCase()
  if (upper.includes("CHAI")) {
    return {
      card: "aurora-kpi-emerald",
      iconBox: "bg-white/20 text-white",
      badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    }
  }
  if (upper.includes("CAFE")) {
    return {
      card: "aurora-kpi-indigo",
      iconBox: "bg-white/20 text-white",
      badge: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    }
  }
  return {
    card: "aurora-kpi-violet",
    iconBox: "bg-white/20 text-white",
    badge: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  }
}

export function CostHubView({
  outlets,
  allocations,
}: {
  outlets: CostHubOutlet[]
  allocations: CostHubAllocationRow[]
}) {
  const [selectedOutletId, setSelectedOutletId] = useState<string>("ALL")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [fromDate, setFromDate] = useState<string>("")
  const [toDate, setToDate] = useState<string>("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)

  const applyPreset = (preset: "ALL" | "TODAY" | "7D" | "MONTH") => {
    setPage(1)
    if (preset === "ALL") {
      setFromDate("")
      setToDate("")
      return
    }
    const now = new Date()
    const todayKey = getISTDateKey(now)
    setToDate(todayKey)
    if (preset === "TODAY") {
      setFromDate(todayKey)
    } else if (preset === "7D") {
      setFromDate(getISTDateKey(new Date(now.getTime() - 6 * 86400000)))
    } else if (preset === "MONTH") {
      const ist = new Date(now.getTime() + 5.5 * 3600000)
      setFromDate(`${ist.toISOString().slice(0, 7)}-01`)
    }
  }

  // Date + search filtered (used for hub KPI cards so owner can compare hubs in same period)
  const periodFiltered = useMemo(() => {
    return allocations.filter((row) => {
      const dateKey = getISTDateKey(row.createdAt)
      if (fromDate && dateKey < fromDate) return false
      if (toDate && dateKey > toDate) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchItem = row.itemName.toLowerCase().includes(q)
        const matchCat = row.itemCategory.toLowerCase().includes(q)
        const matchVendor = row.vendorName?.toLowerCase().includes(q)
        const matchBill = row.billNo?.toLowerCase().includes(q)
        const matchHub = row.outletName.toLowerCase().includes(q)
        return Boolean(matchItem || matchCat || matchVendor || matchBill || matchHub)
      }
      return true
    })
  }, [allocations, fromDate, toDate, searchQuery])

  const filteredRows = useMemo(() => {
    if (selectedOutletId === "ALL") return periodFiltered
    return periodFiltered.filter((r) => r.outletId === selectedOutletId)
  }, [periodFiltered, selectedOutletId])

  const hubTotals = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>()
    for (const o of outlets) {
      map.set(o.id, { total: 0, count: 0 })
    }
    let grandTotal = 0
    for (const row of periodFiltered) {
      grandTotal += row.totalCost
      const curr = map.get(row.outletId) || { total: 0, count: 0 }
      curr.total += row.totalCost
      curr.count += 1
      map.set(row.outletId, curr)
    }
    return { map, grandTotal }
  }, [outlets, periodFiltered])

  const itemBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { itemName: string; unit: string; qty: number; totalCost: number; entries: number }
    >()
    for (const row of filteredRows) {
      const key = `${row.itemName}__${row.itemUnit}`
      const curr = map.get(key) || {
        itemName: row.itemName,
        unit: row.itemUnit,
        qty: 0,
        totalCost: 0,
        entries: 0,
      }
      curr.qty += row.quantity
      curr.totalCost += row.totalCost
      curr.entries += 1
      map.set(key, curr)
    }
    return Array.from(map.values())
      .sort((a, b) => b.totalCost - a.totalCost)
      .slice(0, 6)
  }, [filteredRows])

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new()

    // Sheet 1: Hub Cost Summary
    const summaryRows = outlets.map((o) => {
      const stats = hubTotals.map.get(o.id) || { total: 0, count: 0 }
      const qtySum = periodFiltered
        .filter((r) => r.outletId === o.id)
        .reduce((s, r) => s + r.quantity, 0)
      const pct =
        hubTotals.grandTotal > 0
          ? Number(((stats.total / hubTotals.grandTotal) * 100).toFixed(1))
          : 0
      return {
        "Cost Hub": o.name,
        "Outlet Type": o.type,
        "Entries": stats.count,
        "Total Quantity": Number(qtySum.toFixed(2)),
        "Total Expense (₹)": Number(stats.total.toFixed(2)),
        "Share (%)": `${pct}%`,
      }
    })
    summaryRows.push({
      "Cost Hub": "GRAND TOTAL",
      "Outlet Type": "ALL HUBS",
      "Entries": periodFiltered.length,
      "Total Quantity": Number(
        periodFiltered.reduce((s, r) => s + r.quantity, 0).toFixed(2)
      ),
      "Total Expense (₹)": Number(hubTotals.grandTotal.toFixed(2)),
      "Share (%)": "100%",
    })
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows)
    wsSummary["!cols"] = [
      { wch: 20 },
      { wch: 16 },
      { wch: 10 },
      { wch: 16 },
      { wch: 18 },
      { wch: 12 },
    ]
    XLSX.utils.book_append_sheet(wb, wsSummary, "Hub Cost Summary")

    // Sheet 2: Item-wise Cost by Hub
    const itemHubMap = new Map<
      string,
      {
        hubName: string
        itemName: string
        category: string
        unit: string
        qty: number
        totalCost: number
        entries: number
      }
    >()
    for (const r of filteredRows) {
      const key = `${r.outletName}__${r.itemName}__${r.itemUnit}`
      const curr = itemHubMap.get(key) || {
        hubName: r.outletName,
        itemName: r.itemName,
        category: r.itemCategory,
        unit: r.itemUnit,
        qty: 0,
        totalCost: 0,
        entries: 0,
      }
      curr.qty += r.quantity
      curr.totalCost += r.totalCost
      curr.entries += 1
      itemHubMap.set(key, curr)
    }
    const itemWiseRows = Array.from(itemHubMap.values())
      .sort((a, b) => b.totalCost - a.totalCost)
      .map((item) => ({
        "Cost Hub": item.hubName,
        "Item Name": item.itemName,
        "Category": item.category,
        "Total Qty": Number(item.qty.toFixed(2)),
        "Unit": item.unit,
        "Avg Buy Rate (₹)": item.qty > 0 ? Number((item.totalCost / item.qty).toFixed(2)) : 0,
        "Total Cost (₹)": Number(item.totalCost.toFixed(2)),
        "Entries": item.entries,
      }))
    const wsItems = XLSX.utils.json_to_sheet(itemWiseRows)
    wsItems["!cols"] = [
      { wch: 18 },
      { wch: 28 },
      { wch: 18 },
      { wch: 12 },
      { wch: 10 },
      { wch: 16 },
      { wch: 16 },
      { wch: 10 },
    ]
    XLSX.utils.book_append_sheet(wb, wsItems, "Item-wise Cost")

    // Sheet 3: Detailed Stock-In Ledger
    const detailRows = filteredRows.map((r) => ({
      Date: formatDateIST(new Date(r.createdAt)),
      Time: formatTimeIST(new Date(r.createdAt)),
      "Cost Hub": r.outletName,
      "Item Name": r.itemName,
      Category: r.itemCategory,
      Quantity: Number(r.quantity.toFixed(2)),
      Unit: r.itemUnit,
      "Buy Rate (₹)": Number(r.unitCost.toFixed(2)),
      "Total Cost (₹)": Number(r.totalCost.toFixed(2)),
      Vendor: r.vendorName || "—",
      "Bill #": r.billNo || "—",
      "Logged By": r.userName,
      Notes: r.notes || "",
    }))
    const wsDetail = XLSX.utils.json_to_sheet(detailRows)
    wsDetail["!cols"] = [
      { wch: 14 },
      { wch: 11 },
      { wch: 16 },
      { wch: 26 },
      { wch: 16 },
      { wch: 11 },
      { wch: 10 },
      { wch: 14 },
      { wch: 15 },
      { wch: 22 },
      { wch: 14 },
      { wch: 16 },
      { wch: 28 },
    ]
    XLSX.utils.book_append_sheet(wb, wsDetail, "Detailed Ledger")

    XLSX.writeFile(wb, `cost-hub-expenses-${getISTDateKey(new Date())}.xlsx`)
  }

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize)
  const hasFilters = Boolean(fromDate || toDate || searchQuery || selectedOutletId !== "ALL")

  return (
    <div className="space-y-6">
      {/* KPI Cards: Total + Each Outlet Hub */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setSelectedOutletId("ALL")
            setPage(1)
          }}
          className={cn(
            "text-left aurora-kpi-fuchsia border rounded-2xl p-5 flex items-start gap-3.5 transition-all",
            selectedOutletId === "ALL"
              ? "ring-2 ring-violet-600 ring-offset-2"
              : "hover:opacity-95"
          )}
        >
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/90">Total Allocated Cost</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
              ₹{hubTotals.grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
            <p className="text-[11px] text-white/85 mt-0.5">
              {periodFiltered.length} {periodFiltered.length === 1 ? "entry" : "entries"}
            </p>
          </div>
        </button>

        {outlets.map((o) => {
          const stats = hubTotals.map.get(o.id) || { total: 0, count: 0 }
          const pct =
            hubTotals.grandTotal > 0
              ? Math.round((stats.total / hubTotals.grandTotal) * 100)
              : 0
          const Icon = getHubIcon(o.type, o.name)
          const styles = getHubStyles(o.type, o.name)
          const isSelected = selectedOutletId === o.id

          return (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                setSelectedOutletId(isSelected ? "ALL" : o.id)
                setPage(1)
              }}
              className={cn(
                "text-left border rounded-2xl p-5 flex items-start gap-3.5 transition-all",
                styles.card,
                isSelected ? "ring-2 ring-violet-600 ring-offset-2" : "hover:opacity-95"
              )}
            >
              <div
                className={cn(
                  "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                  styles.iconBox
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-white/90 truncate">{o.name}</p>
                <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                  ₹{stats.total.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
                <p className="text-[11px] text-white/85 mt-0.5">
                  {stats.count} {stats.count === 1 ? "entry" : "entries"} · {pct}% of total
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value)
                  setPage(1)
                }}
                className="h-9 px-2.5 bg-card border border-border rounded-lg text-xs text-foreground"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value)
                  setPage(1)
                }}
                className="h-9 px-2.5 bg-card border border-border rounded-lg text-xs text-foreground"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "All Time" },
                  { id: "MONTH", label: "This Month" },
                  { id: "7D", label: "7 Days" },
                  { id: "TODAY", label: "Today" },
                ] as const
              ).map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset(p.id)}
                  className="h-8 text-xs"
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[210px] flex-1 sm:flex-none">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Search item, vendor, bill #..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                className="h-9 pl-9 text-xs"
              />
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFromDate("")
                  setToDate("")
                  setSearchQuery("")
                  setSelectedOutletId("ALL")
                  setPage(1)
                }}
                className="h-9 text-xs text-muted-foreground"
              >
                <X className="w-3.5 h-3.5 mr-1" /> Reset
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={filteredRows.length === 0}
              className="h-9 text-xs"
            >
              <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-600" />
              Export Excel
            </Button>
          </div>
        </div>
      </div>

      {/* Top Expense Items Summary */}
      {itemBreakdown.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <PieChart className="w-4 h-4 text-primary" />
              Top Stock-In Cost Items
              {selectedOutletId !== "ALL" && (
                <span className="text-xs font-normal text-muted-foreground">
                  ({outlets.find((o) => o.id === selectedOutletId)?.name})
                </span>
              )}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {itemBreakdown.map((item) => (
              <div
                key={`${item.itemName}-${item.unit}`}
                className="p-3 rounded-xl border border-border bg-muted/20 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {item.itemName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.qty.toLocaleString("en-IN", { maximumFractionDigits: 2 })}{" "}
                    {item.unit} · {item.entries}{" "}
                    {item.entries === 1 ? "entry" : "entries"}
                  </p>
                </div>
                <p className="text-sm font-bold text-foreground tabular-nums shrink-0">
                  ₹{item.totalCost.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Allocations Table */}
      <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Stock-In Cost Ledger
            </h2>
            <p className="text-xs text-muted-foreground">
              Item-wise purchase costs allocated to each outlet hub
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-muted text-xs font-medium text-muted-foreground">
            {filteredRows.length} {filteredRows.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm tabular-nums">
            <thead>
              <tr className="bg-slate-100/80 dark:bg-white/[0.04] border-b border-border text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Cost Hub</th>
                <th className="px-5 py-3.5">Item</th>
                <th className="px-5 py-3.5">Vendor / Bill</th>
                <th className="px-5 py-3.5 text-right">Qty</th>
                <th className="px-5 py-3.5 text-right">Buy Rate</th>
                <th className="px-5 py-3.5 text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-muted-foreground">
                    No Cost Hub entries found. Allocate costs during Stock In to track hub expenses here.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => {
                  const styles = getHubStyles(row.outletType, row.outletName)
                  return (
                    <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="font-medium text-foreground">
                          {formatDateIST(new Date(row.createdAt))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatTimeIST(new Date(row.createdAt))}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold",
                            styles.badge
                          )}
                        >
                          {row.outletName}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-foreground">{row.itemName}</p>
                        <p className="text-xs text-muted-foreground">{row.itemCategory}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted-foreground">
                        <p className="text-foreground font-medium">
                          {row.vendorName || "No vendor"}
                        </p>
                        {row.billNo && <p>Bill #{row.billNo}</p>}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-xs font-semibold">
                          {row.quantity.toLocaleString("en-IN", { maximumFractionDigits: 2 })}{" "}
                          {row.itemUnit}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right text-amber-700 dark:text-amber-300 font-medium">
                        ₹{row.unitCost.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 font-bold">
                          ₹{row.totalCost.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          totalItems={filteredRows.length}
          currentPage={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      </div>
    </div>
  )
}
