"use client"

import { useState } from "react"
import { FileSpreadsheet, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getVendorsExcelData } from "./actions"
import { formatDateIST, formatTimeIST } from "@/lib/utils"
import { toast } from "sonner"
import * as XLSX from "xlsx"

export function ExportVendorsExcelButton() {
  const [loading, setLoading] = useState(false)

  const handleExport = async () => {
    setLoading(true)
    try {
      const { vendorSummary, itemsBought, ledgerRows } = await getVendorsExcelData()

      const wb = XLSX.utils.book_new()

      // Sheet 1: Vendor Summary
      const summarySheetData = vendorSummary.map((v) => ({
        "Vendor / Supplier": v.name,
        "Contact": v.contact,
        "Address": v.address,
        "Net Volume (Units)": v.netQty,
        "Total Purchases (₹)": v.totalBought,
        "Total Paid (₹)": v.totalPaid,
        "Cash Paid (₹)": v.totalCashPaid,
        "UPI Paid (₹)": v.totalUpiPaid,
        "Waste Deductions (₹)": v.totalWaste,
        "Balance Due (₹)": v.balanceDue,
        "Status": v.balanceDue > 0 ? "Due" : "Settled",
      }))

      const grandBought = vendorSummary.reduce((s, v) => s + v.totalBought, 0)
      const grandPaid = vendorSummary.reduce((s, v) => s + v.totalPaid, 0)
      const grandCash = vendorSummary.reduce((s, v) => s + v.totalCashPaid, 0)
      const grandUpi = vendorSummary.reduce((s, v) => s + v.totalUpiPaid, 0)
      const grandWaste = vendorSummary.reduce((s, v) => s + v.totalWaste, 0)
      const grandDue = vendorSummary.reduce((s, v) => s + v.balanceDue, 0)

      summarySheetData.push({
        "Vendor / Supplier": "GRAND TOTAL",
        "Contact": "",
        "Address": `${vendorSummary.length} suppliers`,
        "Net Volume (Units)": Number(
          vendorSummary.reduce((s, v) => s + v.netQty, 0).toFixed(2)
        ),
        "Total Purchases (₹)": Number(grandBought.toFixed(2)),
        "Total Paid (₹)": Number(grandPaid.toFixed(2)),
        "Cash Paid (₹)": Number(grandCash.toFixed(2)),
        "UPI Paid (₹)": Number(grandUpi.toFixed(2)),
        "Waste Deductions (₹)": Number(grandWaste.toFixed(2)),
        "Balance Due (₹)": Number(grandDue.toFixed(2)),
        "Status": grandDue > 0 ? "Due" : "Settled",
      })

      const wsSummary = XLSX.utils.json_to_sheet(summarySheetData)
      wsSummary["!cols"] = [
        { wch: 24 },
        { wch: 16 },
        { wch: 24 },
        { wch: 18 },
        { wch: 18 },
        { wch: 16 },
        { wch: 16 },
        { wch: 16 },
        { wch: 18 },
        { wch: 16 },
        { wch: 12 },
      ]
      XLSX.utils.book_append_sheet(wb, wsSummary, "Vendor Summary")

      // Sheet 2: Items Bought by Vendor
      const itemsSheetData = itemsBought.map((item) => ({
        "Vendor / Supplier": item.vendorName,
        "Item Bought": item.itemName,
        "Category": item.category,
        "Total Qty Bought": Number(item.qty.toFixed(2)),
        "Unit": item.unit,
        "Avg Buy Rate (₹)":
          item.qty > 0 ? Number((item.totalExpense / item.qty).toFixed(2)) : 0,
        "Total Expense (₹)": Number(item.totalExpense.toFixed(2)),
        "Deliveries / Bills": item.entries,
      }))
      const wsItems = XLSX.utils.json_to_sheet(itemsSheetData)
      wsItems["!cols"] = [
        { wch: 24 },
        { wch: 28 },
        { wch: 18 },
        { wch: 16 },
        { wch: 10 },
        { wch: 16 },
        { wch: 18 },
        { wch: 16 },
      ]
      XLSX.utils.book_append_sheet(wb, wsItems, "Items Bought by Vendor")

      // Sheet 3: Purchase & Payment Ledger
      const ledgerSheetData = ledgerRows.map((row) => ({
        "Date": formatDateIST(new Date(row.date)),
        "Time": formatTimeIST(new Date(row.date)),
        "Vendor / Supplier": row.vendorName,
        "Type": row.type,
        "Item / Description": row.itemOrDesc,
        "Bill #": row.billNo,
        "Qty": row.qty,
        "Unit": row.unit,
        "Rate (₹)": row.rate,
        "Purchase Cost (₹)": row.purchaseCost,
        "Paid / Credit (₹)": row.paidOrWasteCredit,
        "Payment Mode": row.paymentMode,
        "Cash Paid (₹)": row.cashPaid,
        "UPI Paid (₹)": row.upiPaid,
        "Logged By": row.loggedBy,
        "Notes": row.notes,
      }))
      const wsLedger = XLSX.utils.json_to_sheet(ledgerSheetData)
      wsLedger["!cols"] = [
        { wch: 14 },
        { wch: 11 },
        { wch: 22 },
        { wch: 14 },
        { wch: 28 },
        { wch: 14 },
        { wch: 10 },
        { wch: 10 },
        { wch: 12 },
        { wch: 16 },
        { wch: 16 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
        { wch: 16 },
        { wch: 28 },
      ]
      XLSX.utils.book_append_sheet(wb, wsLedger, "Purchase & Payment Ledger")

      const istDate = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10)
      XLSX.writeFile(wb, `vendors-expense-report-${istDate}.xlsx`)
      toast.success("Vendor Excel report downloaded!")
    } catch (error: any) {
      toast.error(error?.message || "Failed to export vendor Excel")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleExport}
      disabled={loading}
      className="h-11 px-4 rounded-xl border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 font-semibold text-sm gap-2"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <FileSpreadsheet className="w-4 h-4" />
      )}
      Export Excel
    </Button>
  )
}
