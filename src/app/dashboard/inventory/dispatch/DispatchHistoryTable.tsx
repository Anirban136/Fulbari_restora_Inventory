"use client"

import { useState } from "react"
import { Search, Undo2, Edit, Coffee, Utensils, ChefHat, LayoutGrid } from "lucide-react"
import { Button } from "@/components/ui/button"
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { formatTimeIST, formatDateIST, cn } from "@/lib/utils"
import { TablePagination } from "@/components/ui/table-pagination"
import { revertLedgerEntry, editDispatchQuantity } from "../actions"

export function DispatchHistoryTable({
  recentDispatches,
  outlets,
  isOwner,
}: {
  recentDispatches: any[]
  outlets: any[]
  isOwner: boolean
}) {
  const [outletFilter, setOutletFilter] = useState<
    "ALL" | "RESTAURANT" | "CAFE" | "CHAI_JOINT"
  >("ALL")
  const [searchQuery, setSearchQuery] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const filteredDispatches = recentDispatches.filter((log) => {
    const outlet = outlets.find((o) => o.id === log.outletId)
    const matchesOutlet =
      outletFilter === "ALL" ||
      (outletFilter === "RESTAURANT" && outlet?.type === "RESTAURANT") ||
      (outletFilter === "CAFE" && outlet?.type === "CAFE") ||
      (outletFilter === "CHAI_JOINT" && outlet?.type === "CHAI_JOINT")

    const matchesSearch =
      log.Item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.Item.category || "").toLowerCase().includes(searchQuery.toLowerCase())

    return matchesOutlet && matchesSearch
  })

  return (
    <div className="flex flex-col">
      <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: "ALL", label: "All", icon: LayoutGrid },
            { id: "RESTAURANT", label: "Restaurant", icon: ChefHat },
            { id: "CAFE", label: "Cafe", icon: Utensils },
            { id: "CHAI_JOINT", label: "Chai Joint", icon: Coffee },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setOutletFilter(pill.id as any)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap",
                outletFilter === pill.id
                  ? "bg-[#6D28D9] dark:bg-[#7C3AED] text-white border-transparent"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              <pill.icon className="w-3.5 h-3.5" />
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search dispatched items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 pl-9 bg-card border-border rounded-lg text-sm"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 border-b border-border hover:bg-muted/50">
              <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground">
                Date / Time
              </TableHead>
              <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground">
                Item
              </TableHead>
              <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground">
                Destination
              </TableHead>
              <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground text-right">
                Qty Out
              </TableHead>
              {isOwner && (
                <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground text-center">
                  Actions
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredDispatches.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isOwner ? 5 : 4}
                  className="h-36 text-center text-muted-foreground"
                >
                  <span className="flex flex-col items-center justify-center gap-1.5">
                    <Search className="w-6 h-6 opacity-40" />
                    <span className="text-sm">No shipments found matching these filters.</span>
                  </span>
                </TableCell>
              </TableRow>
            ) : (
              filteredDispatches
                .slice(
                  (Math.min(page, Math.max(1, Math.ceil(filteredDispatches.length / pageSize))) - 1) *
                    pageSize,
                  Math.min(page, Math.max(1, Math.ceil(filteredDispatches.length / pageSize))) *
                    pageSize
                )
                .map((log) => {
                const destinationOutlet = outlets.find((o) => o.id === log.outletId)
                return (
                  <TableRow
                    key={log.id}
                    className="border-b border-border hover:bg-muted/30 transition-colors"
                  >
                    <TableCell className="px-5 py-3.5 text-sm text-muted-foreground whitespace-nowrap">
                      <span className="text-foreground font-medium block">
                        {formatDateIST(log.createdAt)}
                      </span>
                      <span className="text-xs">{formatTimeIST(log.createdAt)}</span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5">
                      <div className="font-medium text-foreground">{log.Item.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {log.Item.category || "Uncategorized"}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3.5">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-xs font-medium",
                          destinationOutlet?.type === "RESTAURANT"
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                            : destinationOutlet?.type === "CAFE"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                            : destinationOutlet?.type === "CHAI_JOINT"
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {destinationOutlet?.name}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <div className="inline-flex flex-col items-end">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold text-sm">
                          {log.quantity} {log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                        </span>
                        {log.Item.piecesPerBox && (
                          <span className="text-xs text-muted-foreground">
                            ({(log.quantity / log.Item.piecesPerBox).toFixed(1)}{" "}
                            {log.Item.unit})
                          </span>
                        )}
                      </div>
                    </TableCell>
                    {isOwner && (
                      <TableCell className="px-5 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Dialog>
                            <DialogTrigger>
                              <div className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors cursor-pointer">
                                <Edit className="w-4 h-4" />
                              </div>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[400px] bg-card border-border rounded-2xl shadow-xl">
                              <DialogHeader>
                                <DialogTitle className="text-lg font-bold text-foreground text-left">
                                  Edit Dispatch Quantity
                                </DialogTitle>
                                <DialogDescription className="text-muted-foreground text-left">
                                  Modify quantity of{" "}
                                  <span className="text-foreground font-semibold">
                                    {log.Item.name}
                                  </span>{" "}
                                  to{" "}
                                  <span className="text-foreground font-semibold">
                                    {destinationOutlet?.name}
                                  </span>
                                  .
                                </DialogDescription>
                              </DialogHeader>
                              <form action={editDispatchQuantity} className="mt-3 space-y-4">
                                <input type="hidden" name="ledgerId" value={log.id} />
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor={`edit-qty-${log.id}`}
                                    className="text-xs font-medium text-muted-foreground"
                                  >
                                    New Quantity
                                  </label>
                                  <Input
                                    id={`edit-qty-${log.id}`}
                                    name="newQuantity"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    defaultValue={log.quantity}
                                    required
                                    className="h-10 bg-muted/40 border-border rounded-lg"
                                  />
                                </div>
                                <Button type="submit" className="w-full h-10 font-semibold">
                                  Save Changes
                                </Button>
                              </form>
                            </DialogContent>
                          </Dialog>

                          <Dialog>
                            <DialogTrigger>
                              <div className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors cursor-pointer">
                                <Undo2 className="w-4 h-4" />
                              </div>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[400px] bg-card border-border rounded-2xl shadow-xl">
                              <DialogHeader>
                                <DialogTitle className="text-lg font-bold text-foreground text-left">
                                  Revert Dispatch?
                                </DialogTitle>
                                <DialogDescription className="text-muted-foreground text-left">
                                  This will reverse the dispatch of{" "}
                                  <span className="text-blue-600 font-semibold">
                                    {log.quantity}{" "}
                                    {log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                                  </span>{" "}
                                  of{" "}
                                  <span className="text-foreground font-semibold">
                                    {log.Item.name}
                                  </span>{" "}
                                  and restore central stock.
                                </DialogDescription>
                              </DialogHeader>
                              <form action={revertLedgerEntry} className="mt-3">
                                <input type="hidden" name="ledgerId" value={log.id} />
                                <Button
                                  type="submit"
                                  className="w-full h-10 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                                >
                                  Yes, Revert Dispatch
                                </Button>
                              </form>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        totalItems={filteredDispatches.length}
        currentPage={Math.min(page, Math.max(1, Math.ceil(filteredDispatches.length / pageSize)))}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />
    </div>
  )
}
