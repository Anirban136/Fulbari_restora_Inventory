import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { consumeStock } from "./actions"
import { Flame, Search, PackageOpen, Box } from "lucide-react"
import AppLayout from "@/components/layouts/app-layout"
import { formatTimeIST, formatDateIST } from "@/lib/utils"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { HeroHeader } from "@/components/ui/hero-header"

export default async function RestaurantDashboard() {
  const restaurant = await prisma.outlet.findFirst({
    where: { type: "RESTAURANT" },
  })

  if (!restaurant)
    return (
      <div className="min-h-screen bg-background text-foreground p-10 font-bold">
        Restaurant outlet not configured.
      </div>
    )

  const session = await getServerSession(authOptions)
  if (!session) redirect("/login")

  const role = session.user?.role
  if (role !== "OWNER" && role !== "REST_STAFF") {
    if (role === "CAFE_STAFF") redirect("/cafe")
    if (role === "CHAI_STAFF") redirect("/chai")
    redirect("/dashboard")
  }

  const [localStock, incomingDispatches] = await Promise.all([
    prisma.outletStock.findMany({
      where: { outletId: restaurant.id, quantity: { gt: 0 } },
      include: { Item: true },
      orderBy: { Item: { name: "asc" } },
    }),
    prisma.inventoryLedger.findMany({
      where: { outletId: restaurant.id, type: "DISPATCH" },
      include: { Item: true, User: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ])

  return (
    <AppLayout user={session?.user}>
      <div className="space-y-6">
        <HeroHeader
          title="Restaurant Kitchen"
          subtitle="Log kitchen ingredient usage and monitor incoming warehouse deliveries"
        />

        {/* Incoming Deliveries */}
        <div className="bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-border flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
              <PackageOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Incoming Warehouse Deliveries
              </h2>
              <p className="text-xs text-muted-foreground">
                Latest 10 dispatches received
              </p>
            </div>
          </div>

          <div className="p-5">
            {incomingDispatches.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-muted-foreground py-10">
                <Search className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-sm font-medium">No dispatches received yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {incomingDispatches.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/20"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">
                        {formatDateIST(log.createdAt)} · {formatTimeIST(log.createdAt)}
                      </p>
                      <p className="font-semibold text-sm text-foreground truncate mt-0.5">
                        {log.Item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        By {log.User.name}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-xs font-semibold">
                        +{log.quantity} {log.Item.piecesPerBox ? "pcs" : log.Item.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Consumption Logger */}
          <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6 shadow-2xs">
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300 flex items-center justify-center">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">Log Usage</h2>
                <p className="text-xs text-muted-foreground">
                  Deduct consumed ingredients from kitchen stock
                </p>
              </div>
            </div>

            <form action={consumeStock} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="itemId" className="text-xs font-medium text-muted-foreground">
                  Ingredient
                </Label>
                <select
                  name="itemId"
                  id="itemId"
                  required
                  defaultValue=""
                  className="w-full h-10 px-3 rounded-lg border border-border bg-muted/40 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
                >
                  <option value="" disabled>
                    Select from kitchen stock...
                  </option>
                  {localStock.map((stock) => (
                    <option key={stock.itemId} value={stock.itemId}>
                      {stock.Item.name} — {stock.quantity} {stock.Item.unit} avl.
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="quantity" className="text-xs font-medium text-muted-foreground">
                  Amount Consumed
                </Label>
                <Input
                  id="quantity"
                  name="quantity"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="h-10 bg-muted/40 border-border rounded-lg"
                  placeholder="2.5"
                  required
                />
              </div>

              <Button type="submit" className="w-full h-10 font-semibold">
                Deduct from Stock
              </Button>
            </form>
          </div>

          {/* Current Local Stock */}
          <div className="lg:col-span-7 bg-card border border-border rounded-xl shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-border flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300 flex items-center justify-center">
                  <Box className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Current Kitchen Stock
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {localStock.length} items available
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-xs font-medium">
                Live
              </span>
            </div>

            <div className="p-5">
              {localStock.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-muted-foreground py-12">
                  <Search className="w-8 h-8 mb-2 opacity-40" />
                  <p className="text-sm font-medium">
                    No inventory available. Await warehouse dispatch.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {localStock.map((stock) => (
                    <div
                      key={stock.id}
                      className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/20"
                    >
                      <span className="font-medium text-sm text-foreground truncate pr-2">
                        {stock.Item.name}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300 text-xs font-semibold shrink-0">
                        {stock.quantity}{" "}
                        {stock.Item.piecesPerBox ? "pcs" : stock.Item.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
