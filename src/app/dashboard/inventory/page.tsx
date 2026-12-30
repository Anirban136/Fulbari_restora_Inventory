import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { AddItemDialog } from "./AddItemDialog"
import { BulkAddItemDialog } from "./BulkAddItemDialog"
import { ExportStockInButton } from "./ExportStockInButton"
import { GlobalCatalogFeed } from "./GlobalCatalogFeed"
import { Package, CheckCircle2, AlertTriangle, IndianRupee, History } from "lucide-react"

export default async function GlobalCatalogPage() {
  const session = await getServerSession(authOptions)
  const role = session?.user?.role || ""
  const isOwner = role === "OWNER" || role === "ADMIN"
  const isManager = role === "INV_MANAGER"

  const [items, recentLogs, savedCategories] = await Promise.all([
    prisma.item.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.inventoryLedger.findMany({
      include: {
        Item: { select: { id: true, name: true, unit: true, piecesPerBox: true, category: true } },
        User: { select: { id: true, name: true, role: true } },
        Outlet: { select: { id: true, name: true } },
        Vendor: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
    prisma.category.findMany({
      where: { scope: { in: ["CATALOG", "BOTH"] } },
      select: { name: true },
      orderBy: { name: "asc" },
    }),
  ])

  const existingCategories = Array.from(
    new Set([
      ...savedCategories.map((c) => c.name.trim().toUpperCase()),
      ...items.map((item: any) => item.category?.trim().toUpperCase()).filter(Boolean),
    ])
  ).sort() as string[]

  // Map latest change per itemId so each product row shows "who changed what"
  const latestChangeByItem: Record<string, any> = {}
  for (const log of recentLogs) {
    if (!latestChangeByItem[log.itemId]) {
      latestChangeByItem[log.itemId] = log
    }
  }

  const totalProducts = items.length
  const outOfStockCount = items.filter((i: any) => i.currentStock <= 0).length
  const lowStockCount = items.filter(
    (i: any) => i.minStock > 0 && i.currentStock > 0 && i.currentStock <= i.minStock
  ).length
  const healthyCount = totalProducts - outOfStockCount - lowStockCount
  const totalStockValue = items.reduce(
    (sum: number, i: any) =>
      sum + Math.max(0, i.currentStock) * (i.costPerUnit || 0),
    0
  )

  return (
    <div className="space-y-5">
      {/* Seamless Aurora Hero Header (matches reference screenshots) */}
      <div className="relative overflow-hidden rounded-2xl px-1 py-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <svg
          className="pointer-events-none absolute -right-10 -top-10 w-[520px] h-[160px] opacity-40 dark:opacity-30"
          viewBox="0 0 520 160"
          fill="none"
        >
          <path
            d="M0 95C110 20 210 140 340 65C420 20 475 40 520 15V160H0V95Z"
            fill="url(#heroWave)"
          />
          <defs>
            <linearGradient id="heroWave" x1="0" y1="0" x2="520" y2="160" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8B5CF6" stopOpacity="0.28" />
              <stop offset="1" stopColor="#EC4899" stopOpacity="0.18" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EDE5FF] text-[#5B21B6] border border-[#D4C4FC] dark:bg-[#6D28D9] dark:text-white dark:border-violet-400/25 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-[26px] font-bold text-foreground tracking-tight">
                Global Catalog
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200 text-xs font-semibold">
                {totalProducts} SKUs
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Central inventory registry, stock thresholds, pricing &amp; change audit trail.
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5">
          <ExportStockInButton />
          <BulkAddItemDialog existingCategories={existingCategories} />
          <AddItemDialog existingCategories={existingCategories} />
        </div>
      </div>

      {/* Bright Full-Color KPI Cards Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="aurora-kpi-violet border rounded-2xl px-4 py-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white/90">Total Products</p>
            <p className="text-2xl font-bold text-white leading-tight mt-0.5 tabular-nums">
              {totalProducts}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-emerald border rounded-2xl px-4 py-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white/90">In Stock</p>
            <p className="text-2xl font-bold text-white leading-tight mt-0.5 tabular-nums">
              {healthyCount}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-rose border rounded-2xl px-4 py-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white/90">Low / Out</p>
            <p className="text-2xl font-bold text-white leading-tight mt-0.5 tabular-nums">
              {lowStockCount + outOfStockCount}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-indigo border rounded-2xl px-4 py-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white/90">Stock Value</p>
            <p className="text-2xl font-bold text-white leading-tight mt-0.5 tabular-nums">
              ₹{totalStockValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        <div className="aurora-kpi-fuchsia border rounded-2xl px-4 py-4 flex items-center gap-3.5 col-span-2 lg:col-span-1">
          <div className="w-11 h-11 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white/90">Recent Changes</p>
            <p className="text-2xl font-bold text-white leading-tight mt-0.5 tabular-nums">
              {recentLogs.length}
            </p>
          </div>
        </div>
      </div>

      <GlobalCatalogFeed
        items={items}
        categories={existingCategories}
        recentLogs={recentLogs}
        latestChangeByItem={latestChangeByItem}
        isOwner={isOwner}
        isManager={isManager}
      />
    </div>
  )
}
