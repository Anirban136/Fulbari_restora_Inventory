import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { TransactionsFeed } from "./_components/TransactionsFeed"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { HeroHeader } from "@/components/ui/hero-header"

export default async function AdminTransactionsPage() {
  const session = await getServerSession(authOptions)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const transactions = await prisma.tab.findMany({
    where: {
      status: "CLOSED",
      openedAt: { gte: thirtyDaysAgo },
    },
    include: {
      User: true,
      Outlet: true,
    },
    orderBy: { openedAt: "desc" },
  })

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Sales &amp; Transactions"
        subtitle="View and manage all completed POS orders from the last 30 days"
      />

      <TransactionsFeed
        initialTransactions={transactions}
        userRole={session?.user?.role}
      />
    </div>
  )
}
