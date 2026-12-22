import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { HeroHeader } from "@/components/ui/hero-header"
import { CostHubView, CostHubAllocationRow } from "./CostHubView"

export default async function CostHubPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/login")

  if (session.user.role !== "OWNER" && session.user.role !== "ADMIN") {
    return (
      <div className="p-8 text-center text-rose-600 dark:text-rose-400">
        Unauthorized — Owner access required
      </div>
    )
  }

  const [outlets, rawAllocations] = await Promise.all([
    prisma.outlet.findMany({
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    }),
    prisma.costHubAllocation.findMany({
      include: {
        Outlet: { select: { id: true, name: true, type: true } },
        Item: { select: { name: true, unit: true, category: true } },
        User: { select: { name: true } },
        Ledger: {
          select: {
            billNo: true,
            Vendor: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const allocations: CostHubAllocationRow[] = rawAllocations.map((a) => ({
    id: a.id,
    outletId: a.outletId,
    outletName: a.Outlet.name,
    outletType: a.Outlet.type,
    itemName: a.Item.name,
    itemUnit: a.Item.unit,
    itemCategory: a.Item.category,
    quantity: a.quantity,
    unitCost: a.unitCost,
    totalCost: a.totalCost,
    vendorName: a.Ledger.Vendor?.name || null,
    billNo: a.Ledger.billNo || null,
    userName: a.User.name,
    notes: a.notes,
    createdAt: a.createdAt.toISOString(),
  }))

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Cost Hub"
        subtitle="Segregated stock-in & purchase expenses across Restaurant, Cafe Hub, and Chai Hub"
      />

      <CostHubView outlets={outlets} allocations={allocations} />
    </div>
  )
}
