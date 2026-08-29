export const dynamic = 'force-dynamic'

import { Activity } from "lucide-react"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { FinancialReports } from "@/components/FinancialReports"
import { HeroHeader } from "@/components/ui/hero-header"
import { Suspense } from "react"
import { DashboardContent } from "./DashboardContent"
import { DashboardSkeleton } from "./DashboardSkeleton"

export default async function DashboardOverview() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  
  const role = session.user?.role
  if (role === "INV_MANAGER") redirect('/dashboard/inventory')
  if (role !== "OWNER") redirect('/login')
  
  return (
    <div className="space-y-10 relative px-4 pt-6 pb-20 max-w-[1600px] mx-auto">
      {/* Background Decorators */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] pointer-events-none -z-10"></div>

      <HeroHeader 
        title="Command"
        highlightedWord="Center"
        subtitle={`Live Flow Analysis • ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}`}
        badgeText="Overview"
        statusText="Systems Active"
        icon={<Activity className="w-6 h-6 text-foreground" />}
        sideComponent={<FinancialReports />}
        colorGradient="from-primary/50 to-emerald-500"
        className="mb-8"
      />

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent userRole={role} />
      </Suspense>

    </div>
  )
}
