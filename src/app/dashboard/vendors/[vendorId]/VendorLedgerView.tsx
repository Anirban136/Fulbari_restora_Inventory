"use client"

import React, { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Receipt,
  ShoppingCart,
  Wallet,
  Trash2,
  Search,
  X,
  Calendar,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  FileText,
} from "lucide-react"
import { formatDateIST, formatTimeIST, cn } from "@/lib/utils"
import { EditManualBillDialog } from "../../inventory/EditManualBillDialog"
import { deleteVendorTransaction } from "../../inventory/actions"
import { DeleteVerificationDialog } from "@/components/DeleteVerificationDialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { TablePagination } from "@/components/ui/table-pagination"
import * as XLSX from "xlsx"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

export type TimelineEntry = {
  id: string
  date: Date
  type: "PURCHASE" | "PAYMENT" | "WASTE"
  description: string
  itemName?: string
  quantity?: number
  unit?: string
  isPieceBased?: boolean
  piecesPerBox?: number
  rate?: number
  debit: number
  credit: number
  user: string
  notes?: string
  billNo?: string
  isManualBill?: boolean
  paymentMode?: string
  cashAmount?: number
  upiAmount?: number
  balance?: number
}

interface VendorLedgerViewProps {
  vendorId: string
  initialLedger: TimelineEntry[]
  availableBillNos: string[]
  totalPurchased: number
  totalPaid: number
  totalWaste: number
  balanceDue: number
  vendorName: string
}

type BillGroup = {
  key: string
  billNo: string | null
  type: "BILL" | "PAYMENT" | "WASTE"
  title: string
  entries: TimelineEntry[]
  totalDebit: number
  totalCredit: number
  user: string
  timeLabel: string
}

type DateGroup = {
  dateKey: string // YYYY-MM-DD in IST
  dateLabel: string // e.g. "03 Nov 2026"
  entries: TimelineEntry[]
  bills: BillGroup[]
  billCount: number
  paymentCount: number
  wasteCount: number
  totalBought: number
  totalPaid: number
  totalWaste: number
  closingBalance: number
}

function getISTDateKey(d: Date): string {
  const ist = new Date(new Date(d).getTime() + 5.5 * 3600000)
  return ist.toISOString().slice(0, 10)
}

export function VendorLedgerView({
  vendorId,
  initialLedger,
  availableBillNos,
  vendorName,
}: VendorLedgerViewProps) {
  const router = useRouter()
  const [selectedBillNo, setSelectedBillNo] = useState<string>("ALL")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [fromDate, setFromDate] = useState<string>("")
  const [toDate, setToDate] = useState<string>("")
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({})
  const [expandedBills, setExpandedBills] = useState<Record<string, boolean>>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "PAYMENT" | "LEDGER" | "DATE_GROUP"
    ids?: string[]
    paymentIds?: string[]
    ledgerIds?: string[]
    idempotencyKey: string
    title: string
    itemName: string
    description: string
  } | null>(null)

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteVendorTransaction({
        vendorId,
        kind: deleteTarget.kind,
        ids: deleteTarget.ids,
        paymentIds: deleteTarget.paymentIds,
        ledgerIds: deleteTarget.ledgerIds,
        idempotencyKey: deleteTarget.idempotencyKey,
      })
      toast.success("Transaction deleted — vendor totals & balance adjusted")
      setDeleteTarget(null)
      router.refresh()
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete transaction")
      throw error
    }
  }

  const applyPreset = (preset: "ALL" | "TODAY" | "7D" | "MONTH") => {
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
      const d = new Date(now.getTime() - 6 * 86400000)
      setFromDate(getISTDateKey(d))
    } else if (preset === "MONTH") {
      const ist = new Date(now.getTime() + 5.5 * 3600000)
      setFromDate(`${ist.toISOString().slice(0, 7)}-01`)
    }
  }

  // Filter entries by Date Range, Bill #, and Search
  const filteredLedger = useMemo(() => {
    return initialLedger.filter((entry) => {
      const dateKey = getISTDateKey(entry.date)
      if (fromDate && dateKey < fromDate) return false
      if (toDate && dateKey > toDate) return false

      if (selectedBillNo !== "ALL") {
        if (
          !entry.billNo ||
          entry.billNo.toLowerCase() !== selectedBillNo.toLowerCase()
        ) {
          return false
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchBill = entry.billNo?.toLowerCase().includes(q)
        const matchDesc = entry.description.toLowerCase().includes(q)
        const matchItem = entry.itemName?.toLowerCase().includes(q)
        const matchNotes = entry.notes?.toLowerCase().includes(q)
        const matchUser = entry.user.toLowerCase().includes(q)
        return Boolean(
          matchBill || matchDesc || matchItem || matchNotes || matchUser
        )
      }

      return true
    })
  }, [initialLedger, fromDate, toDate, selectedBillNo, searchQuery])

  // Running balance over filtered entries (chronological)
  const ledgerWithBalance = useMemo(() => {
    let running = 0
    return filteredLedger.map((entry) => {
      running += entry.debit - entry.credit
      return { ...entry, balance: running }
    })
  }, [filteredLedger])

  // Group into Date rows -> Bill / Payment / Waste groups (newest date first)
  const dateGroups = useMemo<DateGroup[]>(() => {
    const map = new Map<string, TimelineEntry[]>()

    for (const entry of ledgerWithBalance) {
      const key = getISTDateKey(entry.date)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(entry)
    }

    const result: DateGroup[] = []

    for (const [dateKey, entries] of map.entries()) {
      // Group purchases by billNo (or individual entry if no billNo)
      const billMap = new Map<string, BillGroup>()

      entries.forEach((e) => {
        if (e.type === "PURCHASE") {
          const bKey = e.billNo
            ? `BILL_${dateKey}_${e.billNo}`
            : `PURCHASE_${e.id}`
          if (!billMap.has(bKey)) {
            billMap.set(bKey, {
              key: bKey,
              billNo: e.billNo || null,
              type: "BILL",
              title: e.billNo ? `Bill #${e.billNo}` : e.isManualBill ? e.description : "Purchase Entry",
              entries: [],
              totalDebit: 0,
              totalCredit: 0,
              user: e.user,
              timeLabel: formatTimeIST(e.date),
            })
          }
          const grp = billMap.get(bKey)!
          grp.entries.push(e)
          grp.totalDebit += e.debit
        } else if (e.type === "PAYMENT") {
          const pKey = `PAY_${e.id}`
          billMap.set(pKey, {
            key: pKey,
            billNo: null,
            type: "PAYMENT",
            title: e.description,
            entries: [e],
            totalDebit: 0,
            totalCredit: e.credit,
            user: e.user,
            timeLabel: formatTimeIST(e.date),
          })
        } else {
          const wKey = `WASTE_${e.id}`
          billMap.set(wKey, {
            key: wKey,
            billNo: e.billNo || null,
            type: "WASTE",
            title: e.description,
            entries: [e],
            totalDebit: 0,
            totalCredit: e.credit,
            user: e.user,
            timeLabel: formatTimeIST(e.date),
          })
        }
      })

      const bills = Array.from(billMap.values())
      const billCount = bills.filter((b) => b.type === "BILL").length
      const paymentCount = bills.filter((b) => b.type === "PAYMENT").length
      const wasteCount = bills.filter((b) => b.type === "WASTE").length

      const totalBought = entries.reduce((s, e) => s + e.debit, 0)
      const totalPaid = entries.reduce(
        (s, e) => s + (e.type === "PAYMENT" ? e.credit : 0),
        0
      )
      const totalWaste = entries.reduce(
        (s, e) => s + (e.type === "WASTE" ? e.credit : 0),
        0
      )
      const closingBalance = entries[entries.length - 1]?.balance ?? 0

      result.push({
        dateKey,
        dateLabel: formatDateIST(entries[0].date),
        entries,
        bills,
        billCount,
        paymentCount,
        wasteCount,
        totalBought,
        totalPaid,
        totalWaste,
        closingBalance,
      })
    }

    // Show newest date first
    return result.sort((a, b) => b.dateKey.localeCompare(a.dateKey))
  }, [ledgerWithBalance])

  const filteredTotals = useMemo(() => {
    const bought = filteredLedger.reduce((s, e) => s + e.debit, 0)
    const paid = filteredLedger.reduce(
      (s, e) => s + (e.type === "PAYMENT" ? e.credit : 0),
      0
    )
    const waste = filteredLedger.reduce(
      (s, e) => s + (e.type === "WASTE" ? e.credit : 0),
      0
    )
    return {
      bought,
      paid,
      waste,
      net: bought - paid - waste,
    }
  }, [filteredLedger])

  const toggleDate = (dateKey: string) => {
    setExpandedDates((prev) => ({ ...prev, [dateKey]: !prev[dateKey] }))
  }

  const toggleBill = (billKey: string) => {
    setExpandedBills((prev) => ({ ...prev, [billKey]: !prev[billKey] }))
  }

  // Export Filtered Results to Excel (.xlsx)
  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new()

    const summaryRows = dateGroups.map((dg) => {
      const cashOnDate = dg.entries.reduce(
        (s, e) => s + (e.type === "PAYMENT" ? e.cashAmount || 0 : 0),
        0
      )
      const upiOnDate = dg.entries.reduce(
        (s, e) => s + (e.type === "PAYMENT" ? e.upiAmount || 0 : 0),
        0
      )
      return {
        Date: dg.dateLabel,
        Bills: dg.billCount,
        Payments: dg.paymentCount,
        Waste: dg.wasteCount,
        "Bought (INR)": dg.totalBought,
        "Paid (INR)": dg.totalPaid,
        "Cash Paid (INR)": Number(cashOnDate.toFixed(2)),
        "UPI Paid (INR)": Number(upiOnDate.toFixed(2)),
        "Waste Return (INR)": dg.totalWaste,
        "Closing Balance (INR)": dg.closingBalance,
      }
    })
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows)
    XLSX.utils.book_append_sheet(wb, wsSummary, "Date Summary")

    const detailRows = ledgerWithBalance.map((e) => ({
      Date: formatDateIST(e.date),
      Time: formatTimeIST(e.date),
      Type: e.type,
      "Bill No": e.billNo || "—",
      Item: e.itemName || e.description,
      Quantity: e.quantity ?? "",
      Unit: e.unit || "",
      "Rate (INR)": e.rate ?? "",
      "Debit (INR)": e.debit,
      "Credit (INR)": e.credit,
      "Payment Mode": e.type === "PAYMENT" ? e.paymentMode || "UNSPECIFIED" : "—",
      "Cash Paid (INR)": e.type === "PAYMENT" ? Number((e.cashAmount || 0).toFixed(2)) : 0,
      "UPI Paid (INR)": e.type === "PAYMENT" ? Number((e.upiAmount || 0).toFixed(2)) : 0,
      "Balance (INR)": e.balance ?? 0,
      "Logged By": e.user,
    }))
    const wsDetails = XLSX.utils.json_to_sheet(detailRows)
    XLSX.utils.book_append_sheet(wb, wsDetails, "Itemized Ledger")

    const safeName = vendorName.replace(/[^a-z0-9]/gi, "_")
    const rangeTag =
      fromDate || toDate ? `_${fromDate || "start"}_to_${toDate || "now"}` : ""
    XLSX.writeFile(wb, `${safeName}_Ledger${rangeTag}.xlsx`)
  }

  // Export Filtered Results to PDF
  const handleExportPDF = () => {
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text(`${vendorName} — Vendor Ledger`, 14, 18)

    doc.setFontSize(10)
    const filterLabel = [
      fromDate || toDate
        ? `Date: ${fromDate || "Start"} to ${toDate || "Today"}`
        : "Date: All Time",
      selectedBillNo !== "ALL" ? `Bill: #${selectedBillNo}` : null,
      searchQuery ? `Search: "${searchQuery}"` : null,
    ]
      .filter(Boolean)
      .join("   |   ")
    doc.text(filterLabel, 14, 25)
    doc.text(
      `Bought: Rs. ${filteredTotals.bought.toLocaleString("en-IN")}   |   Paid: Rs. ${filteredTotals.paid.toLocaleString("en-IN")}   |   Net Balance: Rs. ${filteredTotals.net.toLocaleString("en-IN")}`,
      14,
      31
    )

    autoTable(doc, {
      startY: 37,
      head: [["Date", "Bills", "Payments", "Bought (Rs)", "Paid (Rs)", "Balance (Rs)"]],
      body: dateGroups.map((dg) => [
        dg.dateLabel,
        `${dg.billCount} bill${dg.billCount === 1 ? "" : "s"}`,
        `${dg.paymentCount}`,
        dg.totalBought.toFixed(2),
        dg.totalPaid.toFixed(2),
        dg.closingBalance.toFixed(2),
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [109, 40, 217] },
    })

    const finalY = (doc as any).lastAutoTable?.finalY || 45
    doc.setFontSize(11)
    doc.text("Itemized Breakdown (Filtered)", 14, finalY + 10)

    autoTable(doc, {
      startY: finalY + 14,
      head: [["Date", "Type", "Bill #", "Description", "Debit", "Credit"]],
      body: ledgerWithBalance.map((e) => [
        formatDateIST(e.date),
        e.type,
        e.billNo || "—",
        e.description,
        e.debit > 0 ? e.debit.toFixed(2) : "—",
        e.credit > 0 ? e.credit.toFixed(2) : "—",
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 27, 75] },
    })

    const safeName = vendorName.replace(/[^a-z0-9]/gi, "_")
    doc.save(`${safeName}_Ledger.pdf`)
  }

  const hasFilters =
    Boolean(fromDate || toDate || searchQuery.trim() || selectedBillNo !== "ALL")

  return (
    <div className="space-y-4">
      {/* Filter & Export Bar */}
      <div className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Date Range + Quick Presets */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-9 pl-8 pr-2.5 rounded-lg bg-card border border-border text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                  aria-label="From Date"
                />
              </div>
              <span className="text-xs text-muted-foreground">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-card border border-border text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                aria-label="To Date"
              />
            </div>

            <div className="inline-flex bg-muted p-1 rounded-lg">
              {[
                { id: "ALL", label: "All Time" },
                { id: "MONTH", label: "This Month" },
                { id: "7D", label: "7 Days" },
                { id: "TODAY", label: "Today" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id as any)}
                  className="px-2.5 py-1 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Export Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={dateGroups.length === 0}
              className="h-9 text-xs"
            >
              <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-600" />
              Export Excel
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportPDF}
              disabled={dateGroups.length === 0}
              className="h-9 text-xs"
            >
              <FileText className="w-4 h-4 mr-1.5 text-rose-600" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Bill # Dropdown + Search + Reset */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <select
              value={selectedBillNo}
              onChange={(e) => setSelectedBillNo(e.target.value)}
              className="h-9 px-3 rounded-lg bg-card border border-border text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
            >
              <option value="ALL">
                All Bills ({availableBillNos.length} available)
              </option>
              {availableBillNos.map((bNo) => (
                <option key={bNo} value={bNo}>
                  Bill #{bNo}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Search bill #, item, or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 pl-9"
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
                  setSelectedBillNo("ALL")
                  setSearchQuery("")
                }}
                className="h-9 text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5 mr-1" /> Clear filters
              </Button>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-muted-foreground">
              Filtered Bought:{" "}
              <strong className="text-foreground">
                ₹{filteredTotals.bought.toLocaleString("en-IN")}
              </strong>
            </span>
            <span className="text-muted-foreground">
              Paid:{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">
                ₹{filteredTotals.paid.toLocaleString("en-IN")}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Date-wise Summary Ledger Table */}
      <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Date-wise Ledger
            </h2>
            <p className="text-xs text-muted-foreground">
              Click any date row to view bills &amp; payments, then click a bill to see items
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-muted text-xs font-medium text-muted-foreground">
            {dateGroups.length} {dateGroups.length === 1 ? "day" : "days"}
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10"></TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Bills &amp; Activity</TableHead>
              <TableHead className="text-right">Bought (₹)</TableHead>
              <TableHead className="text-right">Paid (₹)</TableHead>
              <TableHead className="text-right">Balance (₹)</TableHead>
              <TableHead className="text-right w-14">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dateGroups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-40 text-center text-muted-foreground">
                  No ledger entries match your current filter.
                </TableCell>
              </TableRow>
            ) : (
              dateGroups
                .slice(
                  (Math.min(page, Math.max(1, Math.ceil(dateGroups.length / pageSize))) - 1) *
                    pageSize,
                  Math.min(page, Math.max(1, Math.ceil(dateGroups.length / pageSize))) *
                    pageSize
                )
                .map((dg) => {
                const isDateOpen = !!expandedDates[dg.dateKey]
                return (
                  <React.Fragment key={dg.dateKey}>
                    <TableRow
                      onClick={() => toggleDate(dg.dateKey)}
                      className="cursor-pointer"
                    >
                      <TableCell className="w-10 text-muted-foreground">
                        {isDateOpen ? (
                          <ChevronDown className="w-4 h-4 text-primary" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {dg.dateLabel}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {dg.billCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                              <Receipt className="w-3 h-3" />
                              {dg.billCount} {dg.billCount === 1 ? "Bill" : "Bills"}
                            </span>
                          )}
                          {dg.paymentCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                              <Wallet className="w-3 h-3" />
                              {dg.paymentCount}{" "}
                              {dg.paymentCount === 1 ? "Payment" : "Payments"}
                            </span>
                          )}
                          {dg.wasteCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                              <Trash2 className="w-3 h-3" />
                              {dg.wasteCount} Waste
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-amber-600 dark:text-amber-400">
                        {dg.totalBought > 0
                          ? `₹${dg.totalBought.toLocaleString("en-IN", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                        {dg.totalPaid > 0
                          ? `₹${dg.totalPaid.toLocaleString("en-IN", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        <span
                          className={
                            dg.closingBalance > 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          }
                        >
                          ₹
                          {dg.closingBalance.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            const paymentIds = dg.entries
                              .filter((entry) => entry.type === "PAYMENT")
                              .map((entry) => entry.id)
                            const ledgerIds = dg.entries
                              .filter((entry) => entry.type !== "PAYMENT")
                              .map((entry) => entry.id)

                            const parts: string[] = []
                            if (dg.billCount > 0) {
                              parts.push(`${dg.billCount} ${dg.billCount === 1 ? "Bill" : "Bills"}`)
                            }
                            if (dg.paymentCount > 0) {
                              parts.push(`${dg.paymentCount} ${dg.paymentCount === 1 ? "Payment" : "Payments"}`)
                            }
                            if (dg.wasteCount > 0) {
                              parts.push(`${dg.wasteCount} Waste`)
                            }

                            setDeleteTarget({
                              kind: "DATE_GROUP",
                              paymentIds,
                              ledgerIds,
                              idempotencyKey: crypto.randomUUID(),
                              title: "Delete Date Ledger?",
                              itemName: `${dg.dateLabel} (${parts.join(", ")})`,
                              description:
                                "All transactions on this date will be deleted. Vendor totals, Balance Due, and any affected inventory stock will automatically adjust.",
                            })
                          }}
                          className="p-2 rounded-xl bg-foreground/5 border border-foreground/5 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 transition-all hover:bg-rose-500/10 active:scale-90"
                          title={`Delete all entries on ${dg.dateLabel}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Date Panel -> Shows Bills & Payments on that date */}
                    {isDateOpen && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell colSpan={7} className="p-4 sm:p-5 whitespace-normal">
                          <div className="space-y-2.5">
                            {dg.bills.map((bill) => {
                              const isBillOpen = !!expandedBills[bill.key]
                              const isExpandable =
                                bill.type === "BILL" && bill.entries.length > 0

                              return (
                                <div
                                  key={bill.key}
                                  className="bg-card border border-border rounded-xl overflow-hidden shadow-2xs"
                                >
                                  <div
                                    onClick={() => isExpandable && toggleBill(bill.key)}
                                    className={cn(
                                      "px-4 py-3 flex flex-wrap items-center justify-between gap-3",
                                      isExpandable && "cursor-pointer hover:bg-muted/30"
                                    )}
                                  >
                                    <div className="flex items-center gap-3">
                                      {isExpandable ? (
                                        isBillOpen ? (
                                          <ChevronDown className="w-4 h-4 text-primary shrink-0" />
                                        ) : (
                                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                        )
                                      ) : (
                                        <span className="w-4" />
                                      )}

                                      <span
                                        className={cn(
                                          "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                                          bill.type === "BILL"
                                            ? "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"
                                            : bill.type === "PAYMENT"
                                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
                                            : "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
                                        )}
                                      >
                                        {bill.type === "BILL" ? (
                                          <ShoppingCart className="w-4 h-4" />
                                        ) : bill.type === "PAYMENT" ? (
                                          <Wallet className="w-4 h-4" />
                                        ) : (
                                          <Trash2 className="w-4 h-4" />
                                        )}
                                      </span>

                                      <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                          <p className="text-sm font-semibold text-foreground">
                                            {bill.title}
                                          </p>
                                          {bill.type === "PAYMENT" && bill.entries[0]?.paymentMode && bill.entries[0].paymentMode !== "UNSPECIFIED" && (
                                            <span
                                              className={cn(
                                                "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                                bill.entries[0].paymentMode === "CASH"
                                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                                                  : bill.entries[0].paymentMode === "UPI"
                                                  ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                                                  : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                              )}
                                            >
                                              {bill.entries[0].paymentMode === "SPLIT"
                                                ? `Split: Cash ₹${(bill.entries[0].cashAmount || 0).toLocaleString("en-IN")} + UPI ₹${(bill.entries[0].upiAmount || 0).toLocaleString("en-IN")}`
                                                : bill.entries[0].paymentMode}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                          {bill.timeLabel} · By {bill.user}
                                          {bill.type === "BILL" &&
                                            ` · ${bill.entries.length} ${
                                              bill.entries.length === 1 ? "item" : "items"
                                            }`}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      {bill.entries[0]?.isManualBill && (
                                        <div onClick={(e) => e.stopPropagation()}>
                                          <EditManualBillDialog
                                            ledgerId={bill.entries[0].id}
                                            currentAmount={bill.entries[0].debit}
                                            currentDescription={bill.entries[0].description}
                                          />
                                        </div>
                                      )}
                                      <span
                                        className={cn(
                                          "text-sm font-bold tabular-nums",
                                          bill.type === "BILL"
                                            ? "text-amber-600 dark:text-amber-400"
                                            : "text-emerald-600 dark:text-emerald-400"
                                        )}
                                      >
                                        {bill.type === "BILL"
                                          ? `₹${bill.totalDebit.toLocaleString("en-IN", {
                                              minimumFractionDigits: 2,
                                            })}`
                                          : `-₹${bill.totalCredit.toLocaleString("en-IN", {
                                              minimumFractionDigits: 2,
                                            })}`}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          const amountText =
                                            bill.type === "BILL"
                                              ? `₹${bill.totalDebit.toLocaleString("en-IN", {
                                                  minimumFractionDigits: 2,
                                                })}`
                                              : `₹${bill.totalCredit.toLocaleString("en-IN", {
                                                  minimumFractionDigits: 2,
                                                })}`
                                          const isManualOnly =
                                            bill.type === "BILL" &&
                                            bill.entries.every((entry) => entry.isManualBill)

                                          setDeleteTarget({
                                            kind: bill.type === "PAYMENT" ? "PAYMENT" : "LEDGER",
                                            ids: bill.entries.map((entry) => entry.id),
                                            idempotencyKey: crypto.randomUUID(),
                                            title:
                                              bill.type === "PAYMENT"
                                                ? "Delete Payment?"
                                                : bill.type === "WASTE"
                                                ? "Delete Waste Return?"
                                                : "Delete Bill?",
                                            itemName: `${bill.title} (${amountText})`,
                                            description:
                                              bill.type === "PAYMENT"
                                                ? "This payment will be removed and the vendor's Total Paid and Balance Due will automatically adjust."
                                                : bill.type === "WASTE"
                                                ? "This waste return will be removed, item stock will be restored, and the vendor's Waste Return and Balance Due will automatically adjust."
                                                : isManualOnly
                                                ? "This manual bill will be removed and the vendor's Total Bought and Balance Due will automatically adjust."
                                                : "This bill and its stocked-in quantities will be removed from inventory, and the vendor's Total Bought and Balance Due will automatically adjust.",
                                          })
                                        }}
                                        className="p-2 rounded-xl bg-foreground/5 border border-foreground/5 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 transition-all hover:bg-rose-500/10 active:scale-90"
                                        title={`Delete ${bill.type === "PAYMENT" ? "Payment" : bill.type === "WASTE" ? "Waste Entry" : "Bill"}`}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Expanded Bill -> Shows exact items inside that bill */}
                                  {isBillOpen && (
                                    <div className="border-t border-border bg-muted/20 px-4 py-3">
                                      <table className="w-full text-xs text-left tabular-nums">
                                        <thead>
                                          <tr className="text-muted-foreground border-b border-border">
                                            <th className="py-2 font-semibold">Item</th>
                                            <th className="py-2 font-semibold text-right">
                                              Qty
                                            </th>
                                            <th className="py-2 font-semibold text-right">
                                              Rate (₹)
                                            </th>
                                            <th className="py-2 font-semibold text-right">
                                              Amount (₹)
                                            </th>
                                            {bill.entries.length > 1 && (
                                              <th className="py-2 font-semibold text-right w-10"></th>
                                            )}
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                          {bill.entries.map((item) => (
                                            <tr key={item.id}>
                                              <td className="py-2 font-medium text-foreground">
                                                {item.itemName || item.description}
                                              </td>
                                              <td className="py-2 text-right text-muted-foreground">
                                                {item.quantity ?? "—"}{" "}
                                                {item.isPieceBased
                                                  ? "pcs"
                                                  : item.unit || ""}
                                              </td>
                                              <td className="py-2 text-right text-muted-foreground">
                                                {item.rate
                                                  ? `₹${item.rate.toFixed(2)}`
                                                  : "—"}
                                              </td>
                                              <td className="py-2 text-right font-semibold text-foreground">
                                                ₹{item.debit.toFixed(2)}
                                              </td>
                                              {bill.entries.length > 1 && (
                                                <td className="py-2 text-right">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setDeleteTarget({
                                                        kind: "LEDGER",
                                                        ids: [item.id],
                                                        idempotencyKey: crypto.randomUUID(),
                                                        title: "Delete Bill Item?",
                                                        itemName: `${item.itemName || item.description} (₹${item.debit.toFixed(2)})`,
                                                        description:
                                                          "This item will be removed from the bill, its stocked-in quantity will be reverted from inventory, and the vendor's totals and Balance Due will automatically adjust.",
                                                      })
                                                    }
                                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                                    title="Delete item from bill"
                                                  >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                  </button>
                                                </td>
                                              )}
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                )
              })
            )}
          </TableBody>
        </Table>

        <TablePagination
          totalItems={dateGroups.length}
          currentPage={Math.min(page, Math.max(1, Math.ceil(dateGroups.length / pageSize)))}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      </div>

      <DeleteVerificationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={deleteTarget?.title || "Delete Transaction?"}
        description={deleteTarget?.description || ""}
        itemName={deleteTarget?.itemName || ""}
        requirePin={false}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
