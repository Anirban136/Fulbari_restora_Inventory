"use client"

import { useState, useMemo } from "react"
import {
  Coffee,
  CupSoda,
  Calendar,
  FileDown,
  Search,
  CreditCard,
  Banknote,
  Layers,
  Trash2,
  Gift,
} from "lucide-react"
import { DeleteVerificationDialog } from "@/components/DeleteVerificationDialog"
import { toast } from "sonner"
import { formatTimeIST, cn } from "@/lib/utils"
import { EditTransactionModal } from "@/components/EditTransactionModal"
import { deleteClosedTab } from "../actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TablePagination } from "@/components/ui/table-pagination"
import { generateTransactionPDF } from "@/lib/report-generator"

export function TransactionsFeed({
  initialTransactions,
  userRole,
}: {
  initialTransactions: any[]
  userRole?: string
}) {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  )
  const [paymentFilter, setPaymentFilter] = useState<
    "ALL" | "CASH" | "ONLINE" | "COMPLEMENTARY"
  >("ALL")
  const [activeOutlet, setActiveOutlet] = useState<"CAFE" | "CHAI">("CAFE")
  const [searchTerm, setSearchTerm] = useState("")
  const [itemToDelete, setItemToDelete] = useState<any>(null)
  const [localDeletingId, setLocalDeletingId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const handleDelete = async (pin: string) => {
    if (!itemToDelete) return
    setLocalDeletingId(itemToDelete.id)
    try {
      await deleteClosedTab(itemToDelete.id, pin)
      toast.success("Transaction deleted and inventory reverted")
      setItemToDelete(null)
    } catch (e: any) {
      toast.error(e.message || "Failed to delete transaction")
      throw e
    } finally {
      setLocalDeletingId(null)
    }
  }

  const filteredTransactions = useMemo(() => {
    return initialTransactions.filter((t) => {
      const tDate = new Date(t.closedAt || t.openedAt)
      const istDate = new Date(tDate.getTime() + 5.5 * 3600000)
      if (istDate.getUTCHours() < 4) istDate.setUTCDate(istDate.getUTCDate() - 1)
      const bizDay = istDate.toISOString().split("T")[0]

      const matchesDate = bizDay === selectedDate
      const matchesPayment =
        paymentFilter === "ALL" ||
        (paymentFilter === "CASH" && t.paymentMode === "CASH") ||
        (paymentFilter === "ONLINE" &&
          (t.paymentMode === "ONLINE" || t.paymentMode === "UPI")) ||
        (paymentFilter === "COMPLEMENTARY" &&
          t.paymentMode === "COMPLEMENTARY")

      const matchesOutlet =
        (activeOutlet === "CAFE" &&
          t.Outlet.name.toUpperCase().includes("CAFE")) ||
        (activeOutlet === "CHAI" &&
          t.Outlet.name.toUpperCase().includes("CHAI"))

      const matchesSearch =
        t.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) || false

      return (
        matchesDate &&
        matchesPayment &&
        matchesOutlet &&
        (searchTerm === "" || matchesSearch)
      )
    })
  }, [initialTransactions, selectedDate, paymentFilter, activeOutlet, searchTerm])

  const totals = {
    total: filteredTransactions
      .filter((t) => t.paymentMode !== "COMPLEMENTARY")
      .reduce((s, t) => s + t.totalAmount, 0),
    cash: filteredTransactions
      .filter((t) => t.paymentMode === "CASH")
      .reduce((s, t) => s + t.totalAmount, 0),
    online: filteredTransactions
      .filter((t) => t.paymentMode === "ONLINE" || t.paymentMode === "UPI")
      .reduce((s, t) => s + t.totalAmount, 0),
    complementary: filteredTransactions
      .filter((t) => t.paymentMode === "COMPLEMENTARY")
      .reduce((s, t) => s + t.totalAmount, 0),
  }

  const handleDownloadReport = () => {
    generateTransactionPDF(
      { transactions: filteredTransactions },
      selectedDate,
      selectedDate
    )
  }

  return (
    <div className="space-y-6">
      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Sales</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground">
              ₹{totals.total.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Cash</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground">
              ₹{totals.cash.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">UPI / Online</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground">
              ₹{totals.online.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Complementary</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground">
              ₹{totals.complementary.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
        {/* Hub Underline Tabs */}
        <div className="px-5 pt-3 border-b border-border flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveOutlet("CAFE")}
              className={cn(
                "pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
                activeOutlet === "CAFE"
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Coffee className="w-4 h-4" /> Cafe Hub
            </button>
            <button
              onClick={() => setActiveOutlet("CHAI")}
              className={cn(
                "pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
                activeOutlet === "CHAI"
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <CupSoda className="w-4 h-4" /> Tea Joint
            </button>
          </div>

          <div className="pb-2">
            <Button onClick={handleDownloadReport} size="sm" variant="outline" className="h-8 text-xs">
              <FileDown className="w-3.5 h-3.5 mr-1.5" /> Export PDF
            </Button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-9 pl-9 pr-3 bg-card border border-border rounded-lg text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(["ALL", "CASH", "ONLINE", "COMPLEMENTARY"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setPaymentFilter(mode)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap",
                    paymentFilter === mode
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  )}
                >
                  {mode === "ALL"
                    ? "All"
                    : mode === "ONLINE"
                    ? "UPI / Online"
                    : mode === "COMPLEMENTARY"
                    ? "Complementary"
                    : "Cash"}
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex-1 lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-9 pl-9 bg-card border-border rounded-lg text-sm"
            />
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm tabular-nums">
            <thead>
              <tr className="bg-violet-50/90 dark:bg-[#1E123B] border-b border-violet-200/70 dark:border-violet-500/20 text-xs font-semibold text-violet-900/75 dark:text-violet-200/80">
                <th className="px-5 py-3.5">Time</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Billed By</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-muted-foreground">
                    No transactions match these filters
                  </td>
                </tr>
              ) : (
                filteredTransactions
                  .slice(
                    (Math.min(
                      page,
                      Math.max(1, Math.ceil(filteredTransactions.length / pageSize))
                    ) -
                      1) *
                      pageSize,
                    Math.min(
                      page,
                      Math.max(1, Math.ceil(filteredTransactions.length / pageSize))
                    ) * pageSize
                  )
                  .map((tab) => (
                  <tr key={tab.id} className="even:bg-violet-50/25 dark:even:bg-white/[0.015] hover:bg-violet-50/80 dark:hover:bg-violet-500/10 transition-colors">
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                      {formatTimeIST(new Date(tab.closedAt || tab.openedAt))}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-foreground">
                      {tab.customerName || "Walk-in Customer"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {tab.User.name}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-xs font-medium",
                          tab.paymentMode === "CASH"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : tab.paymentMode === "ONLINE" || tab.paymentMode === "UPI"
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                            : "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                        )}
                      >
                        {tab.paymentMode || "N/A"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-xs font-medium",
                          tab.status === "CANCELLED"
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                            : tab.status === "CLOSED"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                        )}
                      >
                        {tab.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-foreground">
                      ₹{tab.totalAmount.toFixed(0)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <EditTransactionModal
                          tabId={tab.id}
                          currentAmount={tab.totalAmount}
                          currentMode={tab.paymentMode || "CASH"}
                        />
                        {(userRole === "OWNER" || userRole === "ADMIN") && (
                          <button
                            onClick={() => setItemToDelete(tab)}
                            disabled={localDeletingId === tab.id}
                            className="p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-md transition-colors"
                            title="Delete Bill"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          totalItems={filteredTransactions.length}
          currentPage={Math.min(
            page,
            Math.max(1, Math.ceil(filteredTransactions.length / pageSize))
          )}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
      </div>

      <DeleteVerificationDialog
        open={!!itemToDelete}
        onOpenChange={(open) => !open && setItemToDelete(null)}
        itemName={
          itemToDelete
            ? `${itemToDelete.customerName || "Walk-in"} (₹${itemToDelete.totalAmount})`
            : ""
        }
        title="Delete Transaction?"
        description="This will permanently delete the bill and auto-revert all inventory deductions."
        onConfirm={handleDelete}
      />
    </div>
  )
}
