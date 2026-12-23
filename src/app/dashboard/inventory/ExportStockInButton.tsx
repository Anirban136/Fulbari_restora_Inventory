"use client"

import { useState } from "react"
import * as XLSX from "xlsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, X, ClipboardList, FileSpreadsheet, Download } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { toast } from "sonner"

export function ExportStockInButton() {
  const [open, setOpen] = useState(false)
  const [loadingExcel, setLoadingExcel] = useState(false)
  const [loadingCsv, setLoadingCsv] = useState(false)

  // Default to last 30 days
  const today = new Date().toISOString().split("T")[0]
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

  const [startDate, setStartDate] = useState(thirtyDaysAgo)
  const [endDate, setEndDate] = useState(today)

  // Default to STOCK_IN only so the report is clean and focused on stocked-in products & cost hubs
  const [types, setTypes] = useState({
    STOCK_IN: true,
    DISPATCH: false,
    WASTE: false,
    ADJUSTMENT: false,
    CONSUMPTION: false,
    REVERSAL: false,
  })

  const toggleType = (key: keyof typeof types) => {
    setTypes((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const handleExport = async (e: React.FormEvent, format: "EXCEL" | "CSV") => {
    e.preventDefault()

    const activeTypes = Object.entries(types)
      .filter(([, active]) => active)
      .map(([type]) => type)

    if (activeTypes.length === 0) {
      toast.error("Please select at least one activity type to export.")
      return
    }

    if (format === "EXCEL") setLoadingExcel(true)
    else setLoadingCsv(true)

    try {
      const queryParams = new URLSearchParams()
      if (startDate) queryParams.set("start", startDate)
      if (endDate) queryParams.set("end", endDate)
      queryParams.set("types", activeTypes.join(","))

      const response = await fetch(`/api/inventory/export-stock-in?${queryParams.toString()}`)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      if (format === "EXCEL") {
        generateExcel(data, startDate || "All-Time", endDate || "All-Time")
        toast.success("Excel Stock-In report downloaded!", {
          icon: <FileSpreadsheet className="w-5 h-5 text-emerald-500" />,
        })
      } else {
        generateCSV(data, startDate, endDate)
        toast.success("CSV report downloaded!", {
          icon: <FileSpreadsheet className="w-5 h-5 text-emerald-500" />,
        })
      }

      setOpen(false)
    } catch (error) {
      console.error("Export Stock-In Error:", error)
      toast.error(error instanceof Error ? error.message : "Failed to export Stock-In report.")
    } finally {
      setLoadingExcel(false)
      setLoadingCsv(false)
    }
  }

  const generateExcel = (data: any, start: string, end: string) => {
    const wb = XLSX.utils.book_new()
    const round2 = (n: number) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100

    // Sheet 1 (Default View): Detailed Date-wise Stock-In Log with Products & Cost Hubs
    const logRows = (data.logs || []).map((log: any) => {
      const dt = new Date(log.createdAt)
      const dateStr = dt.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      const timeStr = dt.toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })

      return {
        "Date": dateStr,
        "Time": timeStr,
        "Product Name": log.itemName,
        "Category / Group": log.category,
        "Qty": round2(log.quantity),
        "Unit": log.unit,
        "Buy Rate (INR)": round2(log.rate),
        "Total Value (INR)": round2(log.value),
        "Cost Hub(s) / Center": log.costHubText || "Unassigned",
        "Vendor": log.vendorName || "-",
        "Bill #": log.billNo || "-",
        "Type": log.type,
        "Logged By": log.userName || "System",
        "Notes": log.notes || "",
      }
    })
    if (logRows.length === 0) {
      logRows.push({
        "Date": "-",
        "Time": "-",
        "Product Name": "No records in selected range",
        "Category / Group": "-",
        "Qty": 0,
        "Unit": "-",
        "Buy Rate (INR)": 0,
        "Total Value (INR)": 0,
        "Cost Hub(s) / Center": "-",
        "Vendor": "-",
        "Bill #": "-",
        "Type": "-",
        "Logged By": "-",
        "Notes": "",
      })
    }
    const wsLogs = XLSX.utils.json_to_sheet(logRows)
    wsLogs["!cols"] = [
      { wch: 14 },
      { wch: 11 },
      { wch: 28 },
      { wch: 20 },
      { wch: 10 },
      { wch: 10 },
      { wch: 14 },
      { wch: 16 },
      { wch: 38 },
      { wch: 22 },
      { wch: 14 },
      { wch: 12 },
      { wch: 16 },
      { wch: 30 },
    ]
    XLSX.utils.book_append_sheet(wb, wsLogs, "Stock-In Log")

    // Sheet 2: Product & Cost Hub Summary
    const prodRows = (data.productHubSummary || []).map((p: any) => ({
      "Product Name": p.itemName,
      "Category / Group": p.category,
      "Cost Hub / Center": p.costHub,
      "Entries": p.entriesCount,
      "Total Qty": round2(p.totalQty),
      "Unit": p.unit,
      "Avg Rate (INR)": round2(p.avgRate),
      "Total Value (INR)": round2(p.totalValue),
      "Last Stocked In": p.lastDate
        ? new Date(p.lastDate).toLocaleDateString("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "",
    }))
    if (prodRows.length === 0) {
      prodRows.push({
        "Product Name": "No records in selected range",
        "Category / Group": "",
        "Cost Hub / Center": "",
        "Entries": 0,
        "Total Qty": 0,
        "Unit": "",
        "Avg Rate (INR)": 0,
        "Total Value (INR)": 0,
        "Last Stocked In": "",
      })
    }
    const wsProd = XLSX.utils.json_to_sheet(prodRows)
    wsProd["!cols"] = [
      { wch: 28 },
      { wch: 20 },
      { wch: 20 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
      { wch: 14 },
      { wch: 18 },
      { wch: 16 },
    ]
    XLSX.utils.book_append_sheet(wb, wsProd, "Product Summary")

    // Sheet 3: Category / Group Summary (with Products Stocked In)
    const catRows = (data.categorySummary || []).map((c: any) => ({
      "Category / Group": c.category,
      "Entries": c.entriesCount,
      "Unique Products": c.uniqueProducts,
      "Total Qty": round2(c.totalQty),
      "Total Value (INR)": round2(c.totalValue),
      "Cost Hub Breakdown": c.hubBreakdown,
      "Products Stocked In": c.productsList || "",
    }))
    if (catRows.length > 0) {
      catRows.push({
        "Category / Group": "GRAND TOTAL",
        "Entries": catRows.reduce((s: number, r: any) => s + r["Entries"], 0),
        "Unique Products": catRows.reduce((s: number, r: any) => s + r["Unique Products"], 0),
        "Total Qty": round2(catRows.reduce((s: number, r: any) => s + r["Total Qty"], 0)),
        "Total Value (INR)": round2(catRows.reduce((s: number, r: any) => s + r["Total Value (INR)"], 0)),
        "Cost Hub Breakdown": "",
        "Products Stocked In": "",
      })
    } else {
      catRows.push({
        "Category / Group": "No records in selected range",
        "Entries": 0,
        "Unique Products": 0,
        "Total Qty": 0,
        "Total Value (INR)": 0,
        "Cost Hub Breakdown": "",
        "Products Stocked In": "",
      })
    }
    const wsCat = XLSX.utils.json_to_sheet(catRows)
    wsCat["!cols"] = [{ wch: 24 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 40 }, { wch: 60 }]
    XLSX.utils.book_append_sheet(wb, wsCat, "Category Summary")

    // Sheet 4: Cost Hub Summary (with Products Stocked In)
    const hubRows = (data.costHubSummary || []).map((h: any) => ({
      "Cost Hub / Center": h.costHub,
      "Entries": h.entriesCount,
      "Unique Products": h.uniqueProducts,
      "Total Qty": round2(h.totalQty),
      "Total Value (INR)": round2(h.totalValue),
      "Products Stocked In": h.productsList || "",
    }))
    if (hubRows.length > 0) {
      hubRows.push({
        "Cost Hub / Center": "GRAND TOTAL",
        "Entries": hubRows.reduce((s: number, r: any) => s + r["Entries"], 0),
        "Unique Products": hubRows.reduce((s: number, r: any) => s + r["Unique Products"], 0),
        "Total Qty": round2(hubRows.reduce((s: number, r: any) => s + r["Total Qty"], 0)),
        "Total Value (INR)": round2(hubRows.reduce((s: number, r: any) => s + r["Total Value (INR)"], 0)),
        "Products Stocked In": "",
      })
    } else {
      hubRows.push({
        "Cost Hub / Center": "No records in selected range",
        "Entries": 0,
        "Unique Products": 0,
        "Total Qty": 0,
        "Total Value (INR)": 0,
        "Products Stocked In": "",
      })
    }
    const wsHub = XLSX.utils.json_to_sheet(hubRows)
    wsHub["!cols"] = [{ wch: 24 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 60 }]
    XLSX.utils.book_append_sheet(wb, wsHub, "Cost Hub Summary")

    XLSX.writeFile(wb, `stock-in-report_${start}_to_${end}.xlsx`)
  }

  const generateCSV = (data: any, start: string, end: string) => {
    let csv = "Stock-In & Cost Hub Report\n"
    csv += `Date Range: ${start || "All-Time"} to ${end || "All-Time"}\n\n`

    csv += "--- COST HUB SUMMARY ---\n"
    csv += "Cost Hub,Entries,Unique Products,Total Qty,Total Value (INR)\n"
    ;(data.costHubSummary || []).forEach((h: any) => {
      csv += `"${h.costHub}",${h.entriesCount},${h.uniqueProducts},${h.totalQty},${Number(h.totalValue).toFixed(2)}\n`
    })

    csv += "\n--- DETAILED STOCK-IN LOG ---\n"
    csv += "Date & Time,Type,Product,Category,Quantity,Unit,Buy Rate (INR),Total Value (INR),Cost Hub(s),Vendor,Bill #,Logged By,Notes\n"

    ;(data.logs || []).forEach((log: any) => {
      const dt = new Date(log.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }).replace(/,/g, "")
      csv += `"${dt}","${log.type}","${log.itemName}","${log.category}",${log.quantity},"${log.unit}",${Number(log.rate).toFixed(2)},${Number(log.value).toFixed(2)},"${(log.costHubText || "").replace(/"/g, '""')}","${log.vendorName || ""}","${log.billNo || ""}","${log.userName}","${(log.notes || "").replace(/"/g, '""')}"\n`
    })

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `stock-in-report_${start || "all"}_to_${end || "all"}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="h-12 px-6 rounded-2xl md:rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black shadow-[0_15px_30px_-10px_rgba(16,185,129,0.5)] transition-all active:scale-95 gap-2.5 uppercase tracking-wider text-[11px] sm:w-auto w-full shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
            Download Excel
          </Button>
        }
      />

      <DialogContent
        className="sm:max-w-[520px] w-[95vw] lg:w-full bg-background/95 border-border rounded-xl shadow-2xl p-0 overflow-hidden max-h-[92vh] flex flex-col"
        showCloseButton={false}
      >
        <DialogClose
          render={
            <button className="absolute top-6 right-6 p-2.5 rounded-xl bg-foreground/5 border border-border text-foreground/50 hover:text-foreground transition-all active:scale-90 z-50">
              <X className="w-5 h-5" />
            </button>
          }
        />

        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/10 rounded-full blur-[80px] -z-10" />

        <div className="flex-1 overflow-y-auto custom-scrollbar-premium p-6 sm:p-8 flex flex-col">
          <DialogHeader className="mb-5">
            <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-4 border border-emerald-500/20 shadow-inner">
              <ClipboardList className="w-7 h-7 text-emerald-500" />
            </div>
            <DialogTitle className="text-2xl font-black text-foreground tracking-tight uppercase leading-none">
              Download Stock-In Excel
            </DialogTitle>
            <DialogDescription className="text-muted-foreground font-medium mt-2.5 tracking-tight leading-relaxed text-sm">
              Exports a 4-sheet Excel workbook with Cost Hub Summary, Category/Group totals, Product-wise Cost Hub breakdown, and Date-wise Stock-In Log.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  From Date
                </Label>
                <Input
                  type="date"
                  id="startDate"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-11 bg-foreground/[0.03] border-border text-foreground rounded-xl px-3 text-xs font-bold focus-visible:ring-emerald-500/40 focus:border-emerald-500/50 transition-all"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  To Date
                </Label>
                <Input
                  type="date"
                  id="endDate"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-11 bg-foreground/[0.03] border-border text-foreground rounded-xl px-3 text-xs font-bold focus-visible:ring-emerald-500/40 focus:border-emerald-500/50 transition-all"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                Include Activity Types
              </Label>
              <div className="bg-foreground/[0.02] border border-border/60 rounded-2xl p-4 shadow-inner">
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={types.STOCK_IN}
                      onChange={() => toggleType("STOCK_IN")}
                      className="w-4 h-4 rounded border-border cursor-pointer accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-foreground/90 group-hover:text-foreground">
                      Stock In (Purchases)
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={types.DISPATCH}
                      onChange={() => toggleType("DISPATCH")}
                      className="w-4 h-4 rounded border-border cursor-pointer accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-foreground/75 group-hover:text-foreground">
                      Dispatches
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={types.WASTE}
                      onChange={() => toggleType("WASTE")}
                      className="w-4 h-4 rounded border-border cursor-pointer accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-foreground/75 group-hover:text-foreground">
                      Waste / Spoilage
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={types.ADJUSTMENT}
                      onChange={() => toggleType("ADJUSTMENT")}
                      className="w-4 h-4 rounded border-border cursor-pointer accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-foreground/75 group-hover:text-foreground">
                      Adjustments
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={types.CONSUMPTION}
                      onChange={() => toggleType("CONSUMPTION")}
                      className="w-4 h-4 rounded border-border cursor-pointer accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-foreground/75 group-hover:text-foreground">
                      POS Sales (Qty)
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={types.REVERSAL}
                      onChange={() => toggleType("REVERSAL")}
                      className="w-4 h-4 rounded border-border cursor-pointer accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-foreground/75 group-hover:text-foreground">
                      Reversals
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-[1] h-12 rounded-xl border-border bg-foreground/5 hover:bg-foreground/10 text-foreground font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Cancel
                  </Button>
                }
              />
              <Button
                type="button"
                onClick={(e) => handleExport(e, "CSV")}
                disabled={loadingCsv || loadingExcel}
                className="flex-[1] h-12 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold shadow-md transition-all active:scale-95 gap-2 uppercase tracking-wider text-xs"
              >
                {loadingCsv ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {loadingCsv ? "..." : "CSV"}
              </Button>
              <Button
                type="button"
                onClick={(e) => handleExport(e, "EXCEL")}
                disabled={loadingCsv || loadingExcel}
                className="flex-[2] h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-[0_12px_24px_-8px_rgba(16,185,129,0.5)] transition-all active:scale-95 gap-2 uppercase tracking-wider text-xs"
              >
                {loadingExcel ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
                {loadingExcel ? "Generating..." : "Download Excel (.xlsx)"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
