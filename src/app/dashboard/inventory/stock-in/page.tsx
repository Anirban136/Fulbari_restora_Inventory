import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { revertLedgerEntry } from "../actions"
import { Search, Undo2, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StockInForm } from "./StockInForm"
import { StockIntakeTabs } from "./StockIntakeTabs"
import { BulkStockManager } from "@/components/BulkStockManager"
import { ExportStockInButton } from "../ExportStockInButton"
import { EditStockInPriceDialog } from "./EditStockInPriceDialog"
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
import { formatTimeIST, formatDateIST } from "@/lib/utils"
import { HeroHeader } from "@/components/ui/hero-header"

function extractUnitCost(notes: string | null): number {
  if (!notes) return 0
  const match = notes.match(/Cost=([\d.]+)/)
  return match ? parseFloat(match[1]) : 0
}

export default async function StockInPage() {
  const session = await getServerSession(authOptions)
  const isOwner = session?.user?.role === "OWNER"

  const items = await prisma.item.findMany({ orderBy: { name: "asc" } })
  const vendors = await prisma.vendor.findMany({ orderBy: { name: "asc" } })
  const outlets = await prisma.outlet.findMany({ orderBy: { name: "asc" } })

  const recentLogs = await prisma.inventoryLedger.findMany({
    where: { type: "STOCK_IN" },
    include: { Item: true, User: true, Vendor: true },
    orderBy: { createdAt: "desc" },
    take: 15,
  })

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Stock Intake"
        subtitle="Log new warehouse deliveries and update central inventory"
        sideComponent={<ExportStockInButton />}
      />

      <StockIntakeTabs
        singleForm={<StockInForm items={items} vendors={vendors} outlets={outlets} />}
        bulkManager={
          <BulkStockManager
            items={JSON.parse(JSON.stringify(items))}
            categories={
              Array.from(
                new Set(items.map((item: any) => item.category).filter(Boolean))
              ) as string[]
            }
            vendors={JSON.parse(JSON.stringify(vendors))}
            outlets={JSON.parse(JSON.stringify(outlets))}
          />
        }
      />

      {/* Recent Deliveries */}
      <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Recent Deliveries
              </h3>
              <p className="text-xs text-muted-foreground">
                Last 15 warehouse stock-in entries
              </p>
            </div>
          </div>
          {isOwner && (
            <span className="text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 px-2.5 py-1 rounded-full">
              Revert available
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[540px]">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 border-b border-border hover:bg-muted/50">
                <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground">
                  Date / Time
                </TableHead>
                <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground">
                  Item
                </TableHead>
                <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground text-right">
                  Qty In
                </TableHead>
                <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground text-right">
                  Unit Rate (₹)
                </TableHead>
                <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground">
                  Received By
                </TableHead>
                {isOwner && (
                  <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground text-center">
                    Revert
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentLogs.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={isOwner ? 6 : 5}
                    className="h-36 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Search className="w-6 h-6 opacity-40" />
                      <span className="text-sm">No recent incoming stock logged.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                recentLogs.map((log) => (
                  <TableRow
                    key={log.id}
                    className="border-b border-border hover:bg-muted/30 transition-colors"
                  >
                    <TableCell className="px-5 py-3.5 text-sm text-muted-foreground whitespace-nowrap">
                      <span className="text-foreground font-medium">
                        {formatDateIST(log.createdAt)}
                      </span>{" "}
                      <span>{formatTimeIST(log.createdAt)}</span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5">
                      <div className="font-medium text-foreground">{log.Item.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {log.Item.category || "Uncategorized"}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <span className="inline-flex flex-col items-end">
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-sm">
                          +{log.quantity} {log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                        </span>
                        {log.Item.piecesPerBox && (
                          <span className="text-xs text-muted-foreground">
                            ({(log.quantity / log.Item.piecesPerBox).toFixed(1)}{" "}
                            {log.Item.unit})
                          </span>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-medium text-foreground">
                          {extractUnitCost(log.notes).toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 4,
                          })}
                        </span>
                        {(isOwner || session?.user?.role === "INV_MANAGER") && (
                          <EditStockInPriceDialog
                            ledgerId={log.id}
                            itemName={log.Item.name}
                            quantity={log.quantity}
                            unit={log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                            currentRate={extractUnitCost(log.notes)}
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-sm text-muted-foreground">
                      {log.User.name}
                    </TableCell>
                    {isOwner && (
                      <TableCell className="px-5 py-3.5 text-center">
                        <Dialog>
                          <DialogTrigger
                            render={
                              <button
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
                                title="Revert this stock entry"
                              />
                            }
                          >
                            <Undo2 className="w-4 h-4" />
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[400px] bg-card border-border rounded-2xl shadow-xl">
                            <DialogHeader>
                              <DialogTitle className="text-lg font-bold text-foreground">
                                Revert Stock Entry?
                              </DialogTitle>
                              <DialogDescription className="text-muted-foreground">
                                This will reverse the intake of{" "}
                                <span className="text-emerald-600 font-semibold">
                                  +{log.quantity}{" "}
                                  {log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                                </span>{" "}
                                of <span className="text-foreground font-semibold">{log.Item.name}</span>{" "}
                                and remove this ledger record.
                              </DialogDescription>
                            </DialogHeader>
                            <form action={revertLedgerEntry} className="mt-3">
                              <input type="hidden" name="ledgerId" value={log.id} />
                              <Button
                                type="submit"
                                className="w-full h-10 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                              >
                                Yes, Revert Intake
                              </Button>
                            </form>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
