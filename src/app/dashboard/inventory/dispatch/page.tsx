import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { ManualBulkDispatch } from "@/components/ManualBulkDispatch"
import { DispatchHistoryTable } from "./DispatchHistoryTable"
import { History } from "lucide-react"
import { HeroHeader } from "@/components/ui/hero-header"

export default async function DispatchPage() {
  const session = await getServerSession(authOptions)
  const isOwner = session?.user?.role === "OWNER"

  const [items, outlets, recentDispatches] = await Promise.all([
    prisma.item.findMany({ orderBy: { name: "asc" } }),
    prisma.outlet.findMany({ orderBy: { name: "asc" } }),
    prisma.inventoryLedger.findMany({
      where: { type: "DISPATCH" },
      include: { Item: true, Outlet: true, User: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ])

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Dispatch"
        subtitle="Send inventory from Central Store to outlets"
      />

      <ManualBulkDispatch existingItems={items} outlets={outlets} />

      <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Recent Dispatches
              </h3>
              <p className="text-xs text-muted-foreground">
                Last 50 warehouse shipments
              </p>
            </div>
          </div>
          {isOwner && (
            <span className="text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 px-2.5 py-1 rounded-full">
              Revert available
            </span>
          )}
        </div>

        <DispatchHistoryTable
          recentDispatches={recentDispatches}
          outlets={outlets}
          isOwner={isOwner}
        />
      </div>
    </div>
  )
}
