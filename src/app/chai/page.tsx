import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { Button } from "@/components/ui/button"
import {
  LayoutGrid,
  History,
  Receipt,
  Edit,
  ClipboardList,
  IndianRupee,
  Banknote,
  Smartphone,
  Sparkles,
  Download,
} from "lucide-react"
import Link from "next/link"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { formatTimeIST, formatDateIST, getISTDateBounds, getISTMonthBounds, cn } from "@/lib/utils"
import AppLayout from "@/components/layouts/app-layout"
import { TabReceiptModal } from "@/components/TabReceiptModal"
import { PrintReceiptButton } from "@/components/PrintReceiptButton"
import { reopenTab } from "@/app/tabs/[tabId]/actions"
import { redirect } from "next/navigation"
import { HeroHeader } from "@/components/ui/hero-header"
import { OutletSidePanel } from "@/components/OutletSidePanel"

export default async function ChaiDashboard({
  searchParams,
}: {
  searchParams: Promise<{ start?: string; end?: string }>
}) {
  const { start, end } = (await searchParams) || {}
  const chaiJoint = await prisma.outlet.findFirst({ where: { type: "CHAI_JOINT" } })

  if (!chaiJoint) {
    return (
      <div className="min-h-screen bg-background text-foreground p-10 font-bold">
        Chai Joint outlet not configured.
      </div>
    )
  }

  const session = await getServerSession(authOptions)
  if (!session) redirect("/login")

  const role = session.user?.role
  if (role !== "OWNER" && role !== "CHAI_STAFF") {
    if (role === "CAFE_STAFF") redirect("/cafe")
    if (role === "REST_STAFF") redirect("/restaurant")
    redirect("/dashboard")
  }
  const isOwner = role === "OWNER"

  const { startUTC: todayStart, endUTC: todayEnd } = getISTDateBounds()
  const { startUTC: monthStart, endUTC: monthEnd } = getISTMonthBounds()

  let reportStart = monthStart
  let reportEnd = monthEnd

  if (start) reportStart = getISTDateBounds(new Date(start)).startUTC
  if (end) reportEnd = getISTDateBounds(new Date(end)).endUTC

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toLocaleDateString("en-CA")
    const displayDate = d.toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
    return { dateStr, displayDate, isToday: i === 0 }
  })

  const now = new Date()
  const istOffset = 5.5 * 3600000
  const logicalDate = new Date(now.getTime() + istOffset)
  if (logicalDate.getUTCHours() < 4) {
    logicalDate.setUTCDate(logicalDate.getUTCDate() - 1)
  }
  const todayLogicalDate = new Date(
    Date.UTC(logicalDate.getUTCFullYear(), logicalDate.getUTCMonth(), logicalDate.getUTCDate())
  )

  const [localStock, incomingDispatches, recentTabs, dailyStockSales, monthlyTabs, monthlyBulkSales] =
    await Promise.all([
      prisma.outletStock.findMany({
        where: { outletId: chaiJoint.id, quantity: { gt: 0 } },
        include: { Item: true },
        orderBy: { Item: { name: "asc" } },
      }),
      prisma.inventoryLedger.findMany({
        where: { outletId: chaiJoint.id, type: "DISPATCH" },
        include: { Item: true, User: true },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      prisma.tab.findMany({
        where: {
          outletId: chaiJoint.id,
          status: "CLOSED",
          closedAt: { gte: todayStart, lte: todayEnd },
        },
        include: {
          User: true,
          Items: { include: { MenuItem: true } },
        },
        orderBy: { closedAt: "desc" },
      }),
      prisma.chaiHubDailyStock.findMany({
        where: {
          outletId: chaiJoint.id,
          date: todayLogicalDate,
        },
      }),
      prisma.tab.findMany({
        where: {
          outletId: chaiJoint.id,
          status: "CLOSED",
          closedAt: { gte: reportStart, lte: reportEnd },
        },
        include: { Items: { include: { MenuItem: true } } },
      }),
      prisma.chaiHubDailyStock.findMany({
        where: {
          outletId: chaiJoint.id,
          date: { gte: reportStart, lte: reportEnd },
        },
      }),
    ])

  const itemStatsMap: Record<string, { qty: number; amount: number }> = {}
  monthlyTabs.forEach((tab) => {
    tab.Items.forEach((item) => {
      const name = item.MenuItem.name
      if (!itemStatsMap[name]) itemStatsMap[name] = { qty: 0, amount: 0 }
      itemStatsMap[name].qty += item.quantity
      itemStatsMap[name].amount += item.quantity * item.priceAtTime
    })
  })

  monthlyBulkSales.forEach((stock) => {
    const name = stock.menuItemName
    if (!itemStatsMap[name]) itemStatsMap[name] = { qty: 0, amount: 0 }
    itemStatsMap[name].qty += stock.salesQty || 0
    itemStatsMap[name].amount += stock.salesAmount || 0
  })

  const itemStats = Object.entries(itemStatsMap)
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([name, stats]) => ({
      name,
      qty: Number(stats.qty.toFixed(2)),
      amount: Number(stats.amount.toFixed(2)),
    }))

  const dailyReport = recentTabs.reduce(
    (acc, tab) => {
      if (tab.paymentMode === "CASH") {
        acc.CASH += tab.totalAmount
        acc.TOTAL += tab.totalAmount
      } else if (tab.paymentMode === "ONLINE") {
        acc.ONLINE += tab.totalAmount
        acc.TOTAL += tab.totalAmount
      } else if (tab.paymentMode === "SPLIT") {
        acc.CASH += tab.splitCashAmount ?? 0
        acc.ONLINE += tab.splitOnlineAmount ?? 0
        acc.SPLIT += tab.totalAmount
        acc.TOTAL += tab.totalAmount
      } else if (tab.paymentMode === "COMPLEMENTARY") {
        acc.COMPLEMENTARY += tab.totalAmount
      }
      return acc
    },
    { CASH: 0, ONLINE: 0, SPLIT: 0, COMPLEMENTARY: 0, BULK_CASH: 0, TOTAL: 0 }
  )

  const bulkSalesAmount = dailyStockSales.reduce(
    (sum, stock) => sum + (stock.salesAmount || 0),
    0
  )
  if (bulkSalesAmount > 0) {
    dailyReport.BULK_CASH = bulkSalesAmount
    dailyReport.CASH += bulkSalesAmount
    dailyReport.TOTAL += bulkSalesAmount
  }

  const serializedStock = localStock.map((s) => ({
    id: s.id,
    name: s.Item.name,
    quantity: Number(s.quantity.toFixed(2)),
    unit: s.Item.unit,
    piecesPerBox: s.Item.piecesPerBox,
  }))

  const serializedDispatches = incomingDispatches.map((log) => ({
    id: log.id,
    timeLabel: `${formatDateIST(log.createdAt)} · ${formatTimeIST(log.createdAt)}`,
    itemName: log.Item.name,
    quantity: Number(log.quantity.toFixed(2)),
    unit: log.Item.unit,
  }))

  return (
    <AppLayout user={session?.user}>
      <div className="space-y-6">
        <HeroHeader
          title="Chai Hub"
          subtitle="Daily stock sheet, POS registers, and live outlet sales"
          sideComponent={
            <div className="flex flex-wrap items-center gap-2.5">
              {isOwner && (
                <a href="/api/export/transactions?outlet=CHAI_JOINT" download>
                  <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl font-semibold">
                    <Download className="w-4 h-4 text-emerald-600" /> Today&apos;s CSV
                  </Button>
                </a>
              )}
              <Link href="/chai/daily-stock">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 rounded-xl font-semibold border-violet-200 dark:border-violet-500/30 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/15"
                >
                  <ClipboardList className="w-4 h-4" /> Daily Stock Sheet
                </Button>
              </Link>
              <Link href="/tabs?target=CHAI_JOINT">
                <Button
                  size="sm"
                  className="h-9 gap-1.5 rounded-xl font-bold bg-[#6D28D9] hover:bg-[#5B21B6] text-white shadow-sm"
                >
                  <LayoutGrid className="w-4 h-4" /> Open POS Register
                </Button>
              </Link>
            </div>
          }
        />

        {/* Bright Full-Color Today's Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="aurora-kpi-violet border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
                Total Gross Today
              </p>
              <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                ₹{dailyReport.TOTAL.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>

          <div className="aurora-kpi-emerald border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
                Cash Revenue
              </p>
              <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                ₹{dailyReport.CASH.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </p>
              {dailyReport.BULK_CASH > 0 && (
                <p className="text-[11px] font-medium text-white/85 mt-0.5">
                  Includes ₹{dailyReport.BULK_CASH.toFixed(0)} bulk sales
                </p>
              )}
            </div>
          </div>

          <div className="aurora-kpi-indigo border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
                Online / UPI
              </p>
              <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                ₹{dailyReport.ONLINE.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>

          <div className="aurora-kpi-fuchsia border rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-white/90">
                Orders Today
              </p>
              <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                {recentTabs.length}
              </p>
              {dailyReport.COMPLEMENTARY > 0 && (
                <p className="text-[11px] font-medium text-white/85 mt-0.5">
                  Comp: ₹{dailyReport.COMPLEMENTARY.toFixed(0)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Main Compact Workspace: Left (Transactions) + Right (Tabbed Insights) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Today's Transactions */}
          <div className="lg:col-span-7 space-y-3">
            <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Receipt className="w-5 h-5 text-[#6D28D9] dark:text-violet-400" />
                  <h2 className="text-base font-bold text-foreground">Today&apos;s Transactions</h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 animate-pulse">
                    Live
                  </span>
                </div>
                <span className="text-xs font-semibold text-muted-foreground">
                  {recentTabs.length} {recentTabs.length === 1 ? "bill" : "bills"}
                </span>
              </div>

              {isOwner && (
                <div className="px-4 py-2.5 border-b border-border/70 bg-slate-50/70 dark:bg-white/[0.02] flex gap-2 overflow-x-auto no-scrollbar">
                  {last7Days.map((day) => (
                    <a
                      key={day.dateStr}
                      href={`/api/export/transactions?outlet=CHAI_JOINT&date=${day.dateStr}`}
                      download
                      className="shrink-0"
                    >
                      <div
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all border flex items-center gap-1.5",
                          day.isToday
                            ? "bg-violet-100 border-violet-300 text-violet-800 dark:bg-violet-500/20 dark:border-violet-500/30 dark:text-violet-200"
                            : "bg-background border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <History className="w-3 h-3 opacity-60" />
                        {day.isToday ? "Today CSV" : day.displayDate}
                      </div>
                    </a>
                  ))}
                </div>
              )}

              {recentTabs.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-muted-foreground py-16">
                  <Receipt className="w-10 h-10 mb-2 opacity-30" />
                  <p className="text-sm font-medium">No transactions recorded today</p>
                </div>
              ) : (
                <div className="max-h-[480px] overflow-y-auto overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm tabular-nums">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white text-[11px] font-bold uppercase tracking-wider">
                        <th className="px-4 py-3">Time</th>
                        <th className="px-4 py-3">Token</th>
                        <th className="px-4 py-3">Customer / Staff</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {recentTabs.map((tab) => {
                        const payBadge =
                          tab.paymentMode === "CASH"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : tab.paymentMode === "ONLINE"
                            ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                            : tab.paymentMode === "SPLIT"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"

                        return (
                          <tr
                            key={tab.id}
                            className="even:bg-violet-50/40 dark:even:bg-violet-500/[0.04] hover:bg-violet-100/40 dark:hover:bg-violet-500/10 transition-colors"
                          >
                            <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                              {formatTimeIST(tab.closedAt || tab.openedAt)}
                            </td>
                            <td className="px-4 py-3">
                              {tab.tokenNumber ? (
                                <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 text-xs font-bold">
                                  #{tab.tokenNumber}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-foreground text-xs sm:text-sm">
                                {tab.customerName || "Walk-in"}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {tab.User.name}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={cn(
                                  "px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase",
                                  payBadge
                                )}
                              >
                                {tab.paymentMode}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              <span
                                className={
                                  tab.status === "CANCELLED"
                                    ? "line-through text-muted-foreground"
                                    : ""
                                }
                              >
                                ₹{tab.totalAmount.toFixed(0)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <TabReceiptModal
                                  tabId={tab.id}
                                  customerName={tab.customerName}
                                  totalAmount={tab.totalAmount}
                                  paymentMode={tab.paymentMode}
                                  closedAt={tab.closedAt}
                                  items={tab.Items}
                                  accentColor="blue"
                                />
                                {tab.status === "CLOSED" && (
                                  <PrintReceiptButton
                                    outletName={chaiJoint.name}
                                    tokenNumber={tab.tokenNumber}
                                    tableName={tab.tableName}
                                    customerName={tab.customerName}
                                    tabId={tab.id}
                                    items={tab.Items}
                                    totalAmount={tab.totalAmount}
                                    paymentMode={tab.paymentMode}
                                    closedAt={tab.closedAt}
                                    accentColor="blue"
                                    compact
                                  />
                                )}
                                {(tab.status === "CLOSED" || tab.status === "CANCELLED") && (
                                  <Link href={`/tabs/${tab.id}?edit=1`} title="Edit Bill">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                    >
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                  </Link>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right: Tabbed Monthly Sales / Live Stock / Deliveries */}
          <div className="lg:col-span-5">
            <OutletSidePanel
              reportRangeLabel={`${formatDateIST(reportStart)} - ${formatDateIST(reportEnd)}`}
              start={start}
              end={end}
              itemStats={itemStats}
              localStock={serializedStock}
              incomingDispatches={serializedDispatches}
            />
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
