import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { revertWasteEntry } from "./actions"
import { Search, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { WasteForm } from "./WasteForm"
import { WasteTimeFilter } from "./WasteTimeFilter"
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
import { formatTimeIST, formatDateIST, getISTDateBounds } from "@/lib/utils"
import { HeroHeader } from "@/components/ui/hero-header"

export default async function WasteTrackingPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  const session = await getServerSession(authOptions)
  const isOwner = session?.user?.role === "OWNER"

  const resolvedParams = await searchParams
  const filter = resolvedParams?.filter || "all"

  let dateQuery = {}

  if (filter === "today") {
    const { startUTC, endUTC } = getISTDateBounds(new Date())
    dateQuery = { gte: startUTC, lte: endUTC }
  } else if (filter === "7d") {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    dateQuery = { gte: d }
  } else if (filter === "30d") {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    dateQuery = { gte: d }
  }

  const items = await prisma.item.findMany({ orderBy: { name: "asc" } })
  const vendors = await prisma.vendor.findMany({ orderBy: { name: "asc" } })
  const outlets = await prisma.outlet.findMany({
    include: {
      Stock: {
        include: { Item: true },
      },
    },
    orderBy: { name: "asc" },
  })

  const whereClause: any = { type: "WASTE" }
  if (Object.keys(dateQuery).length > 0) {
    whereClause.createdAt = dateQuery
  }

  const recentLogs = await prisma.inventoryLedger.findMany({
    where: whereClause,
    include: { Item: true, User: true, Vendor: true },
    orderBy: { createdAt: "desc" },
    take: filter === "all" ? 50 : undefined,
  })

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Waste Tracking"
        subtitle="Log damaged or spoiled stock and adjust vendor balances"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <WasteForm items={items} vendors={vendors} outlets={outlets} />

        <div className="lg:col-span-2 bg-card border border-border rounded-xl shadow-2xs overflow-hidden flex flex-col">
          <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Recent Waste &amp; Spoilage
              </h3>
              <p className="text-xs text-muted-foreground">
                Recorded loss entries
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <WasteTimeFilter />
              {isOwner && (
                <span className="text-xs hidden sm:inline-block font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 px-2.5 py-1 rounded-full">
                  Revert available
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-auto max-h-[600px]">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 border-b border-border hover:bg-muted/50">
                  <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                    Date / Time
                  </TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                    Item &amp; Notes
                  </TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                    Vendor
                  </TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground text-right">
                    Lost Qty
                  </TableHead>
                  <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                    Logged By
                  </TableHead>
                  {isOwner && (
                    <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground text-center">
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
                      <span className="flex flex-col items-center justify-center gap-1.5">
                        <Search className="w-6 h-6 opacity-40" />
                        <span className="text-sm">No recent waste logs found.</span>
                      </span>
                    </TableCell>
                  </TableRow>
                ) : (
                  recentLogs.map((log) => (
                    <TableRow
                      key={log.id}
                      className="border-b border-border hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                        <span className="text-foreground font-medium">
                          {formatDateIST(log.createdAt)}
                        </span>{" "}
                        <span>{formatTimeIST(log.createdAt)}</span>
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <div className="font-medium text-foreground">{log.Item.name}</div>
                        <div className="text-xs text-muted-foreground">{log.notes}</div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-foreground">
                        {log.Vendor?.name || "None"}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right">
                        <span className="text-rose-600 dark:text-rose-400 font-semibold text-sm">
                          -{log.quantity} {log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                        {log.User.name}
                      </TableCell>
                      {isOwner && (
                        <TableCell className="px-4 py-3 text-center">
                          <Dialog>
                            <DialogTrigger
                              render={
                                <button
                                  className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
                                  title="Revert this waste entry"
                                />
                              }
                            >
                              <Undo2 className="w-4 h-4" />
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[400px] bg-card border-border rounded-2xl shadow-xl">
                              <DialogHeader>
                                <DialogTitle className="text-lg font-bold text-foreground">
                                  Revert Waste Entry?
                                </DialogTitle>
                                <DialogDescription className="text-muted-foreground">
                                  This will restore{" "}
                                  <span className="text-emerald-600 font-semibold">
                                    +{log.quantity}{" "}
                                    {log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                                  </span>{" "}
                                  of <span className="text-foreground font-semibold">{log.Item.name}</span>{" "}
                                  back into stock and remove the vendor penalty.
                                </DialogDescription>
                              </DialogHeader>
                              <form action={revertWasteEntry} className="mt-3">
                                <input type="hidden" name="ledgerId" value={log.id} />
                                <Button
                                  type="submit"
                                  className="w-full h-10 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                                >
                                  Yes, Revert Waste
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
    </div>
  )
}
