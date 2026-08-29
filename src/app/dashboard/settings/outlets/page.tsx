import { prisma } from "@/lib/prisma"
export const dynamic = 'force-dynamic'
import { OutletThemeForm } from "./OutletThemeForm"
import { Store, MonitorSmartphone } from "lucide-react"

export default async function OutletsSettingsPage() {
  const outlets = await prisma.outlet.findMany({
    orderBy: { name: 'asc' }
  })

  return (
    <div className="p-4 lg:p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Outlet Settings</h1>
        <p className="text-muted-foreground mt-1 font-medium">Configure preferences for each outlet.</p>
      </div>

      <div className="glass-panel p-6 rounded-3xl border border-foreground/10 space-y-6 shadow-xl">
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-500/30 flex items-center justify-center">
            <MonitorSmartphone className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">POS Themes</h2>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Choose the POS interface for each outlet</p>
          </div>
        </div>

        <div className="space-y-4">
          {outlets.map(outlet => (
            <div key={outlet.id} className="flex flex-col sm:flex-row justify-between sm:items-center p-4 bg-background/50 rounded-2xl border border-border gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-foreground/5 border border-border flex items-center justify-center">
                  <Store className="w-5 h-5 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{outlet.name}</h3>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest">{outlet.type}</p>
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
