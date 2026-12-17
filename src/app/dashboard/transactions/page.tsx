import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { TransactionsFeed } from "./_components/TransactionsFeed"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { HeroHeader } from "@/components/ui/hero-header"
import {
  buildTransactionWhere,
  getDefaultISTDateString,
  OutletTab,
  PaymentFilter,
} from "./query"

const ALLOWED_PAGE_SIZES = [10, 20, 50, 100]

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const rawDate = typeof sp.date === "string" ? sp.date : ""
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : getDefaultISTDateString()

  const activeOutlet: OutletTab = sp.outlet === "CHAI" ? "CHAI" : "CAFE"
  const paymentFilter: PaymentFilter =
    sp.payment === "CASH" ||
    sp.payment === "ONLINE" ||
    sp.payment === "COMPLEMENTARY"
      ? sp.payment
      : "ALL"
  const searchTerm = typeof sp.q === "string" ? sp.q.trim() : ""

  const parsedPageSize = parseInt(typeof sp.pageSize === "string" ? sp.pageSize : "10", 10)
  const pageSize = ALLOWED_PAGE_SIZES.includes(parsedPageSize) ? parsedPageSize : 10
  const requestedPage = Math.max(1, parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1)

  const { baseWhere, filteredWhere } = buildTransactionWhere({
    date: selectedDate,
    outlet: activeOutlet,
    payment: paymentFilter,
    q: searchTerm,
  })

  const [totalItems, paymentGroups] = await Promise.all([
    prisma.tab.count({ where: filteredWhere }),
    prisma.tab.groupBy({
      by: ["paymentMode"],
      where: baseWhere,
      _sum: { totalAmount: true },
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const currentPage = Math.min(requestedPage, totalPages)

  const transactions = await prisma.tab.findMany({
    where: filteredWhere,
    include: {
      User: { select: { id: true, name: true } },
      Outlet: { select: { id: true, name: true } },
    },
    orderBy: { openedAt: "desc" },
    take: pageSize,
    skip: (currentPage - 1) * pageSize,
  })

  const totals = {
    total: 0,
    cash: 0,
    online: 0,
    complementary: 0,
  }
  for (const grp of paymentGroups) {
    const amt = grp._sum.totalAmount || 0
    if (grp.paymentMode === "COMPLEMENTARY") {
      totals.complementary += amt
    } else {
      totals.total += amt
      if (grp.paymentMode === "CASH") totals.cash += amt
      if (grp.paymentMode === "ONLINE" || grp.paymentMode === "UPI") {
        totals.online += amt
      }
    }
  }

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Sales &amp; Transactions"
        subtitle="View and manage all completed POS orders"
      />

      <TransactionsFeed
        initialTransactions={transactions}
        totalItems={totalItems}
        totals={totals}
        selectedDate={selectedDate}
        activeOutlet={activeOutlet}
        paymentFilter={paymentFilter}
        searchTerm={searchTerm}
        page={currentPage}
        pageSize={pageSize}
        userRole={session?.user?.role}
      />
    </div>
  )
}
