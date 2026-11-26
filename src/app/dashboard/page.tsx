export const dynamic = "force-dynamic"

import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { FinancialReports } from "@/components/FinancialReports"
import { HeroHeader } from "@/components/ui/hero-header"
import { Suspense } from "react"
import { DashboardContent } from "./DashboardContent"
import { DashboardSkeleton } from "./DashboardSkeleton"
import { Calendar } from "lucide-react"

export default async function DashboardOverview() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/login")

  const role = session.user?.role
  if (role === "INV_MANAGER") redirect("/dashboard/inventory")
  if (role !== "OWNER") redirect("/login")

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  })

  return (
    <div className="space-y-6">
      <HeroHeader
        title="Dashboard"
        subtitle="Your business at a glance"
        sideComponent={
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-card border border-border text-xs font-medium text-foreground shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{todayLabel}</span>
            </div>
            <FinancialReports />
          </div>
        }
      />

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent userRole={role} />
      </Suspense>
    </div>
  )
}
