import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { OutletThemeForm } from "./OutletThemeForm"
import { Store, MonitorSmartphone } from "lucide-react"
import { HeroHeader } from "@/components/ui/hero-header"

export default async function OutletsSettingsPage() {
  const outlets = await prisma.outlet.findMany({
    orderBy: { name: "asc" },
  })

  return (
    <div className="max-w-4xl space-y-6">
      <HeroHeader
        title="Outlet Settings"
        subtitle="Configure POS terminal themes and preferences for each outlet"
      />

      <div className="bg-card border border-border rounded-xl p-6 shadow-2xs space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300 flex items-center justify-center">
            <MonitorSmartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">POS Themes</h2>
            <p className="text-xs text-muted-foreground">
              Choose the POS interface layout for each outlet
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {outlets.map((outlet) => (
            <div
              key={outlet.id}
              className="flex flex-col sm:flex-row justify-between sm:items-center p-4 bg-muted/20 rounded-xl border border-border gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-card border border-border flex items-center justify-center">
                  <Store className="w-4 h-4 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{outlet.name}</h3>
                  <p className="text-xs text-muted-foreground uppercase">
                    {outlet.type}
                  </p>
                </div>
              </div>

              <OutletThemeForm outlet={outlet} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
