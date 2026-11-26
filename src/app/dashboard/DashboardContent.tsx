import { prisma } from "@/lib/prisma"
import {
  CreditCard,
  Activity,
  BarChart3,
  Receipt,
  Coffee,
  AlertTriangle,
  Wallet,
} from "lucide-react"
import { getISTDateBounds } from "@/lib/utils"
import { GrossRevenueModal } from "@/components/GrossRevenueModal"
import { TransactionsFeed } from "@/components/TransactionsFeed"
import { OutletStockFeed } from "@/components/OutletStockFeed"
import { ProductPerformanceBoard } from "@/components/ProductPerformanceBoard"
import { SalesOverviewChart, SalesPoint } from "@/components/SalesOverviewChart"
import { CriticalSupplyAlert } from "./CriticalSupplyAlert"
import Link from "next/link"

const CATEGORY_COLORS = [
  "bg-violet-600",
  "bg-emerald-500",
  "bg-blue-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-indigo-500",
]

export async function DashboardContent({
  userRole,
}: {
  userRole: string | undefined
}) {
  const { startUTC: startOfDay, endUTC: endOfDay } = getISTDateBounds()

  // 7-day range for Sales Overview Chart
  const sevenDaysAgo = new Date(startOfDay.getTime() - 6 * 86400000)

  const [todaysClosedTabs, weeklyTabs, lowStockItems, outletStocks] =
    await Promise.all([
      prisma.tab.findMany({
        where: {
          status: { in: ["CLOSED", "PAID_HOLD"] },
          closedAt: { gte: startOfDay, lte: endOfDay },
        },
        include: {
          Outlet: true,
          Items: {
            include: {
              MenuItem: true,
            },
          },
        },
      }),
      prisma.tab.findMany({
        where: {
          status: { in: ["CLOSED", "PAID_HOLD"] },
          closedAt: { gte: sevenDaysAgo, lte: endOfDay },
        },
        select: {
          totalAmount: true,
          paymentMode: true,
          splitCashAmount: true,
          splitOnlineAmount: true,
          closedAt: true,
        },
      }),
      prisma.item.findMany({
        where: { minStock: { gt: 0 } },
        orderBy: { name: "asc" },
      }),
      prisma.outletStock.findMany({
        include: {
          Item: true,
          Outlet: true,
        },
        orderBy: {
          Item: { name: "asc" },
        },
      }),
    ])

  const now = new Date()
  const istOffset = 5.5 * 3600000
  const logicalDate = new Date(now.getTime() + istOffset)
  if (logicalDate.getUTCHours() < 4) {
    logicalDate.setUTCDate(logicalDate.getUTCDate() - 1)
  }
  const todayLogicalDate = new Date(
    Date.UTC(
      logicalDate.getUTCFullYear(),
      logicalDate.getUTCMonth(),
      logicalDate.getUTCDate()
    )
  )
  const sevenDaysLogicalStart = new Date(
    todayLogicalDate.getTime() - 6 * 86400000
  )

  const [dailyStockSales, weeklyDailyStockSales] = await Promise.all([
    prisma.chaiHubDailyStock.findMany({
      where: { date: todayLogicalDate },
      include: { Outlet: true },
    }),
    prisma.chaiHubDailyStock.findMany({
      where: {
        date: { gte: sevenDaysLogicalStart, lte: todayLogicalDate },
      },
      select: {
        date: true,
        salesAmount: true,
      },
    }),
  ])

  // Build 7-day chart points
  const chartMap = new Map<string, SalesPoint>()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayLogicalDate.getTime() - i * 86400000)
    const key = d.toISOString().slice(0, 10)
    const label = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    })
    chartMap.set(key, { label, total: 0, cash: 0, online: 0 })
  }

  weeklyTabs.forEach((t) => {
    if (!t.closedAt || t.paymentMode === "COMPLEMENTARY") return
    const istDate = new Date(t.closedAt.getTime() + istOffset)
    if (istDate.getUTCHours() < 4) {
      istDate.setUTCDate(istDate.getUTCDate() - 1)
    }
    const key = istDate.toISOString().slice(0, 10)
    const pt = chartMap.get(key)
    if (!pt) return
    pt.total += t.totalAmount
    if (t.paymentMode === "CASH") pt.cash += t.totalAmount
    else if (t.paymentMode === "ONLINE") pt.online += t.totalAmount
    else if (t.paymentMode === "SPLIT") {
      pt.cash += t.splitCashAmount ?? t.totalAmount / 2
      pt.online += t.splitOnlineAmount ?? t.totalAmount / 2
    }
  })

  weeklyDailyStockSales.forEach((s) => {
    if (!s.salesAmount || s.salesAmount <= 0) return
    const key = s.date.toISOString().slice(0, 10)
    const pt = chartMap.get(key)
    if (!pt) return
    pt.total += s.salesAmount
    pt.cash += s.salesAmount
  })

  const salesChartData = Array.from(chartMap.values())

  const criticalAlerts = lowStockItems.filter(
    (item) => item.currentStock <= item.minStock
  )

  let totalRevenue = 0
  let chaiCafeTotal = 0
  let chaiCafeCash = 0
  let chaiCafeDigital = 0

  const outletStats: Record<
    string,
    { total: number; cash: number; online: number; split: number }
  > = {}
  const categorySales: Record<string, number> = {}
  const cafeItemSales: Record<string, { name: string; qty: number; rev: number }> = {}
  const chaiItemSales: Record<string, { name: string; qty: number; rev: number }> = {}

  todaysClosedTabs.forEach((tab) => {
    const outletName = tab.Outlet.name.toUpperCase()
    const isChai = outletName.includes("CHAI")
    const isCafe = outletName.includes("CAFE")
    const isChaiOrCafe = isChai || isCafe

    if (tab.paymentMode !== "COMPLEMENTARY") {
      totalRevenue += tab.totalAmount
    }

    if (isChaiOrCafe) {
      if (tab.paymentMode !== "COMPLEMENTARY") {
        chaiCafeTotal += tab.totalAmount
      }
      if (tab.paymentMode === "CASH") chaiCafeCash += tab.totalAmount
      if (tab.paymentMode === "ONLINE") chaiCafeDigital += tab.totalAmount
      if (tab.paymentMode === "SPLIT") {
        chaiCafeCash += tab.splitCashAmount ?? tab.totalAmount / 2
        chaiCafeDigital += tab.splitOnlineAmount ?? tab.totalAmount / 2
      }
    }

    if (!outletStats[tab.Outlet.name]) {
      outletStats[tab.Outlet.name] = { total: 0, cash: 0, online: 0, split: 0 }
    }
    if (tab.paymentMode !== "COMPLEMENTARY") {
      outletStats[tab.Outlet.name].total += tab.totalAmount
    }
    if (tab.paymentMode === "CASH") outletStats[tab.Outlet.name].cash += tab.totalAmount
    if (tab.paymentMode === "ONLINE") outletStats[tab.Outlet.name].online += tab.totalAmount
    if (tab.paymentMode === "SPLIT") {
      outletStats[tab.Outlet.name].split += tab.totalAmount
      outletStats[tab.Outlet.name].cash += tab.splitCashAmount ?? tab.totalAmount / 2
      outletStats[tab.Outlet.name].online += tab.splitOnlineAmount ?? tab.totalAmount / 2
    }

    tab.Items.forEach((item) => {
      const cat = item.MenuItem.categoryId || "Misc"
      if (!categorySales[cat]) categorySales[cat] = 0
      const itemRev =
        tab.paymentMode === "COMPLEMENTARY" ? 0 : item.priceAtTime * item.quantity
      categorySales[cat] += itemRev

      const targetSales = isCafe
        ? cafeItemSales
        : isChai
        ? chaiItemSales
        : cafeItemSales

      if (!targetSales[item.menuItemId]) {
        targetSales[item.menuItemId] = { name: item.MenuItem.name, qty: 0, rev: 0 }
      }
      targetSales[item.menuItemId].qty += item.quantity
      targetSales[item.menuItemId].rev += itemRev
    })
  })

  dailyStockSales.forEach((stock) => {
    if (!stock.salesAmount || stock.salesAmount <= 0) return

    const outletName = stock.Outlet?.name || "Chai Joint"
    const isChai = outletName.toUpperCase().includes("CHAI")
    const isCafe = outletName.toUpperCase().includes("CAFE")
    const isChaiOrCafe = isChai || isCafe

    totalRevenue += stock.salesAmount

    if (isChaiOrCafe) {
      chaiCafeTotal += stock.salesAmount
      chaiCafeCash += stock.salesAmount
    }

    if (!outletStats[outletName]) {
      outletStats[outletName] = { total: 0, cash: 0, online: 0, split: 0 }
    }
    outletStats[outletName].total += stock.salesAmount
    outletStats[outletName].cash += stock.salesAmount

    const cat = stock.category || "Misc"
    if (!categorySales[cat]) categorySales[cat] = 0
    categorySales[cat] += stock.salesAmount

    const targetSales = isCafe ? cafeItemSales : chaiItemSales

    if (!targetSales[stock.menuItemId]) {
      targetSales[stock.menuItemId] = { name: stock.menuItemName, qty: 0, rev: 0 }
    }
    targetSales[stock.menuItemId].qty += stock.salesQty || 0
    targetSales[stock.menuItemId].rev += stock.salesAmount
  })

  const sortedCategories = Object.entries(categorySales).sort((a, b) => b[1] - a[1])
  const sortedCafeItems = Object.values(cafeItemSales).sort((a, b) => b.qty - a.qty)
  const sortedChaiItems = Object.values(chaiItemSales).sort((a, b) => b.qty - a.qty)

  const cafeEntry = Object.entries(outletStats).find(([name]) =>
    name.toUpperCase().includes("CAFE")
  )
  const chaiEntry = Object.entries(outletStats).find(([name]) =>
    name.toUpperCase().includes("CHAI")
  )

  const cafeTotal = cafeEntry ? cafeEntry[1].total : 0
  const cafeCash = cafeEntry ? cafeEntry[1].cash : 0
  const cafeDigital = cafeEntry ? cafeEntry[1].online : 0

  const chaiTotal = chaiEntry ? chaiEntry[1].total : 0
  const chaiCash = chaiEntry ? chaiEntry[1].cash : 0
  const chaiDigital = chaiEntry ? chaiEntry[1].online : 0

  const cafeCashPct = cafeTotal > 0 ? Math.round((cafeCash / cafeTotal) * 100) : 0
  const chaiCashPct = chaiTotal > 0 ? Math.round((chaiCash / chaiTotal) * 100) : 0

  return (
    <div className="space-y-6">
      <CriticalSupplyAlert criticalAlerts={criticalAlerts} />

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GrossRevenueModal totalRevenue={chaiCafeTotal} />

        {/* Hard Cash */}
        <div className="aurora-kpi-violet border rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Cash Collected</span>
            <div className="w-9 h-9 rounded-xl bg-violet-200/60 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground tracking-tight tabular-nums">
              ₹{chaiCafeCash.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
            <p className="text-xs text-violet-700 dark:text-violet-400 mt-1 font-medium">
              Cafe ₹{cafeCash.toFixed(0)} · Chai ₹{chaiCash.toFixed(0)}
            </p>
          </div>
        </div>

        {/* Digital / UPI */}
        <div className="aurora-kpi-indigo border rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Digital / UPI</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-200/60 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground tracking-tight tabular-nums">
              ₹{chaiCafeDigital.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
            <p className="text-xs text-indigo-700 dark:text-indigo-400 mt-1 font-medium">
              Cafe ₹{cafeDigital.toFixed(0)} · Chai ₹{chaiDigital.toFixed(0)}
            </p>
          </div>
        </div>

        {/* Low Stock */}
        <Link
          href="/dashboard/inventory"
          className={`${criticalAlerts.length > 0 ? "aurora-kpi-rose" : "aurora-kpi-emerald"} border rounded-2xl p-5 shadow-2xs hover:opacity-95 transition-all flex flex-col justify-between gap-3`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Low Stock Items</span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${criticalAlerts.length > 0 ? "bg-rose-200/60 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300" : "bg-emerald-200/60 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"}`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground tracking-tight tabular-nums">
              {criticalAlerts.length}
            </p>
            <p className={`text-xs mt-1 font-medium ${criticalAlerts.length > 0 ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`}>
              {criticalAlerts.length > 0 ? "Needs restock →" : "All stock healthy"}
            </p>
          </div>
        </Link>
      </div>

      {/* 7-Day Sales Overview Chart + Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <SalesOverviewChart data={salesChartData} />
        </div>
        <div className="lg:col-span-5">
          <ProductPerformanceBoard
            cafeItems={sortedCafeItems}
            chaiItems={sortedChaiItems}
          />
        </div>
      </div>

      {/* Outlet Summary + Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300 flex items-center justify-center">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Cafe Branch
                  </p>
                  <p className="text-xl font-bold text-foreground">
                    ₹{cafeTotal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 font-medium">
                  Cash ₹{cafeCash.toFixed(0)}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 font-medium">
                  UPI ₹{cafeDigital.toFixed(0)}
                </span>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-blue-100 dark:bg-blue-950 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${cafeCashPct}%` }}
              />
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300 flex items-center justify-center">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Chai Joint
                  </p>
                  <p className="text-xl font-bold text-foreground">
                    ₹{chaiTotal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 font-medium">
                  Cash ₹{chaiCash.toFixed(0)}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 font-medium">
                  UPI ₹{chaiDigital.toFixed(0)}
                </span>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-blue-100 dark:bg-blue-950 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${chaiCashPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-card border border-border rounded-2xl p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Sales by Category
              </h3>
              <p className="text-xs text-muted-foreground">
                Today&apos;s revenue distribution
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-3.5 flex-1">
            {sortedCategories.length === 0 ? (
              <div className="text-center py-10 text-sm text-muted-foreground border border-dashed border-border rounded-lg">
                No sales recorded yet today
              </div>
            ) : (
              sortedCategories.slice(0, 5).map(([cat, amount], idx) => {
                const percentage =
                  totalRevenue > 0 ? (amount / totalRevenue) * 100 : 0
                const barColor = CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${barColor}`} />
                        <span className="font-medium text-foreground">{cat}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {percentage.toFixed(0)}%
                        </span>
                        <span className="font-semibold text-foreground">
                          ₹{amount.toFixed(0)}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-700`}
                        style={{ width: `${Math.min(100, percentage)}%` }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Outlet Stock (No nested scroll) */}
      <OutletStockFeed stocks={outletStocks} />

      {/* Today's Transactions (No nested scroll) */}
      <TransactionsFeed tabs={todaysClosedTabs} userRole={userRole} />

      <div className="flex justify-center pt-2">
        <Link
          href="/dashboard/transactions"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-card hover:bg-muted border border-border rounded-lg text-sm font-medium text-foreground shadow-2xs transition-colors"
        >
          <Receipt className="w-4 h-4 text-primary" />
          View All Transactions
        </Link>
      </div>
    </div>
  )
}
