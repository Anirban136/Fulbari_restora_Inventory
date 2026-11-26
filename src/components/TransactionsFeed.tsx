"use client"

import { useState, useMemo } from "react"
import { Receipt, Coffee, Activity, Trash2 } from "lucide-react"
import { EditTransactionModal } from "./EditTransactionModal"
import { deleteClosedTab } from "@/app/dashboard/transactions/actions"
import { DeleteVerificationDialog } from "./DeleteVerificationDialog"
import { toast } from "sonner"
import { TablePagination } from "@/components/ui/table-pagination"
import { cn } from "@/lib/utils"

export function TransactionsFeed({
  tabs,
  userRole,
}: {
  tabs: any[]
  userRole?: string
}) {
  const [filter, setFilter] = useState<"ALL" | "CAFE" | "CHAI">("ALL")
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const [itemToDelete, setItemToDelete] = useState<any>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const handleDelete = async (pin: string) => {
    if (!itemToDelete) return
    setIsDeleting(itemToDelete.id)
    try {
      await deleteClosedTab(itemToDelete.id, pin)
      toast.success("Transaction deleted and inventory reverted")
      setItemToDelete(null)
    } catch (e: any) {
      toast.error(e.message || "Failed to delete transaction")
    } finally {
      setIsDeleting(null)
    }
  }

  const filteredTabs = useMemo(() => {
    const list = [...tabs].sort(
      (a, b) =>
        (new Date(b.closedAt).getTime() || 0) -
        (new Date(a.closedAt).getTime() || 0)
    )
    if (filter === "ALL") return list
    return list.filter((tab) => tab.Outlet.name.toUpperCase().includes(filter))
  }, [tabs, filter])

  return (
    <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Today&apos;s Transactions
            </h3>
            <p className="text-xs text-muted-foreground">
              Showing {filteredTabs.length} completed orders
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex bg-muted p-1 rounded-lg">
            {[
              { id: "ALL", label: "All", icon: Activity },
              { id: "CAFE", label: "Cafe", icon: Coffee },
              { id: "CHAI", label: "Chai Joint", icon: Activity },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setFilter(item.id as any)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                  filter === item.id
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            ))}
          </div>

          <a
            href="/api/export/transactions?outlet=CAFE"
            className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors"
          >
            Export Cafe
          </a>
          <a
            href="/api/export/transactions?outlet=CHAI_JOINT"
            className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors"
          >
            Export Chai
          </a>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-3 p-4">
        {filteredTabs.length === 0 ? (
          <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
            No transactions recorded for {filter}
          </div>
        ) : (
          filteredTabs
            .slice(
              (Math.min(page, Math.max(1, Math.ceil(filteredTabs.length / pageSize))) - 1) *
                pageSize,
              Math.min(page, Math.max(1, Math.ceil(filteredTabs.length / pageSize))) *
                pageSize
            )
            .map((tab) => (
            <div
              key={tab.id}
              className="p-4 rounded-xl border border-border bg-muted/20 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-primary uppercase">
                    {tab.Outlet.name.replace("_", " ")}
                  </span>
                  <p className="text-sm font-semibold text-foreground">
                    {tab.customerName || "Walk-in Customer"}
                  </p>
                </div>
                <span className="text-xs font-medium text-muted-foreground bg-card border border-border px-2 py-0.5 rounded-md">
                  {tab.tokenNumber
                    ? `#${tab.tokenNumber}`
                    : tab.closedAt
                    ? new Date(tab.closedAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "N/A"}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {tab.paymentMode}
                  </span>
                  <EditTransactionModal
                    tabId={tab.id}
                    currentAmount={tab.totalAmount}
                    currentMode={tab.paymentMode || "CASH"}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-foreground">
                    ₹{tab.totalAmount.toFixed(0)}
                  </span>
                  {userRole === "OWNER" && (
                    <button
                      onClick={() => setItemToDelete(tab)}
                      disabled={isDeleting === tab.id}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm tabular-nums">
          <thead>
            <tr className="bg-violet-50/90 dark:bg-[#1E123B] border-b border-violet-200/70 dark:border-violet-500/20 text-xs font-semibold text-violet-900/75 dark:text-violet-200/80">
              <th className="px-5 py-3.5">Time</th>
              <th className="px-5 py-3.5">Outlet</th>
              <th className="px-5 py-3.5">Token</th>
              <th className="px-5 py-3.5">Customer</th>
              <th className="px-5 py-3.5">Payment</th>
              <th className="px-5 py-3.5 text-right">Amount</th>
              {userRole === "OWNER" && <th className="px-5 py-3.5 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {filteredTabs.length === 0 ? (
              <tr>
                <td
                  colSpan={userRole === "OWNER" ? 7 : 6}
                  className="px-5 py-12 text-center text-muted-foreground"
                >
                  No transactions captured for {filter}
                </td>
              </tr>
            ) : (
              filteredTabs
                .slice(
                  (Math.min(page, Math.max(1, Math.ceil(filteredTabs.length / pageSize))) - 1) *
                    pageSize,
                  Math.min(page, Math.max(1, Math.ceil(filteredTabs.length / pageSize))) *
                    pageSize
                )
                .map((tab) => (
                <tr key={tab.id} className="even:bg-violet-50/25 dark:even:bg-white/[0.015] hover:bg-violet-50/80 dark:hover:bg-violet-500/10 transition-colors">
                  <td className="px-5 py-3.5 text-muted-foreground">
                    {tab.closedAt
                      ? new Date(tab.closedAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "N/A"}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-medium",
                        tab.Outlet.name.toUpperCase().includes("CAFE")
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                          : "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      )}
                    >
                      {tab.Outlet.name.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-foreground">
                    {tab.tokenNumber ? `#${tab.tokenNumber}` : "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {tab.customerName || "Walk-in Customer"}
                      </span>
                      <EditTransactionModal
                        tabId={tab.id}
                        currentAmount={tab.totalAmount}
                        currentMode={tab.paymentMode || "CASH"}
                      />
                    </div>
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
                      {tab.paymentMode}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-foreground">
                    ₹{tab.totalAmount.toFixed(0)}
                  </td>
                  {userRole === "OWNER" && (
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => setItemToDelete(tab)}
                        disabled={isDeleting === tab.id}
                        className="p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <TablePagination
        totalItems={filteredTabs.length}
        currentPage={Math.min(page, Math.max(1, Math.ceil(filteredTabs.length / pageSize)))}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />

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
