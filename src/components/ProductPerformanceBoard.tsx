"use client"

import { Crown, Coffee, Activity } from "lucide-react"
import { ProductSalesExportModal } from "./ProductSalesExportModal"
import { cn } from "@/lib/utils"

export type ItemStat = {
  name: string
  qty: number
  rev: number
}

interface Props {
  cafeItems: ItemStat[]
  chaiItems: ItemStat[]
}

export function ProductPerformanceBoard({ cafeItems, chaiItems }: Props) {
  return (
    <div className="glass-panel p-8 rounded-[3rem] relative overflow-hidden group border border-border lg:col-span-2">
      <div className="absolute -bottom-10 -left-10 w-64 h-64 rounded-full blur-[80px] bg-amber-500/10 pointer-events-none"></div>
      <div className="absolute -top-10 -right-10 w-64 h-64 rounded-full blur-[80px] bg-indigo-500/10 pointer-events-none"></div>
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10 relative z-10">
        <div>
          <h3 className="text-2xl font-black text-foreground tracking-tight uppercase flex items-center gap-3">
            High Selling Products
            <Crown className="w-6 h-6 animate-pulse text-primary" />
          </h3>
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mt-1 opacity-80">
            Top Performers Across Outlets
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <ProductSalesExportModal />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
        {/* Cafe Column */}
        <div className="space-y-5">
          <div className="flex items-center gap-3 mb-6 px-2">
            <div className="p-2 bg-amber-500/10 rounded-xl">
               <Coffee className="w-5 h-5 text-amber-500" />
            </div>
            <h4 className="text-lg font-black text-foreground uppercase tracking-tight">Cafe Hub</h4>
          </div>
          
          {cafeItems.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground font-black uppercase tracking-widest opacity-20 italic border-2 border-dashed border-border rounded-3xl">
              Awaiting performers
            </div>
          ) : (
            cafeItems.slice(0, 5).map((stats, idx) => (
              <div key={stats.name} className={cn(
                "flex items-center gap-5 p-4 sm:p-5 rounded-[2rem] transition-all border group/item hover:scale-[1.02]",
                idx === 0 
                  ? 'bg-amber-500/10 border-amber-500/30' 
                  : 'bg-muted/5 border-transparent hover:border-border/50'
              )}>
                <div className={cn(
                  "h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-2xl flex items-center justify-center font-black text-lg sm:text-xl shadow-inner transition-colors",
                  idx === 0 
                    ? 'bg-amber-500 text-primary-foreground shadow-[0_20px_30px_-10px_rgba(245,158,11,0.5)]'
                    : 'bg-muted/20 text-muted-foreground group-hover/item:bg-foreground/10 group-hover/item:text-foreground'
                )}>
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-black text-foreground uppercase truncate tracking-tight">{stats.name}</p>
                  <p className="text-[9px] sm:text-[10px] font-black text-muted-foreground uppercase mt-0.5">{stats.qty} Units Sold</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-base sm:text-lg font-black text-foreground">₹{stats.rev.toFixed(0)}</p>
                  <div className="flex gap-1 mt-1 justify-end">
                    {[...Array(5 - idx)].map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Chai Hub Column */}
        <div className="space-y-5">
          <div className="flex items-center gap-3 mb-6 px-2">
            <div className="p-2 bg-indigo-500/10 rounded-xl">
               <Activity className="w-5 h-5 text-indigo-500" />
            </div>
            <h4 className="text-lg font-black text-foreground uppercase tracking-tight">Chai Hub</h4>
          </div>

          {chaiItems.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground font-black uppercase tracking-widest opacity-20 italic border-2 border-dashed border-border rounded-3xl">
              Awaiting performers
            </div>
          ) : (
            chaiItems.slice(0, 5).map((stats, idx) => (
              <div key={stats.name} className={cn(
                "flex items-center gap-5 p-4 sm:p-5 rounded-[2rem] transition-all border group/item hover:scale-[1.02]",
                idx === 0 
                  ? 'bg-indigo-500/10 border-indigo-500/30' 
                  : 'bg-muted/5 border-transparent hover:border-border/50'
              )}>
                <div className={cn(
                  "h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-2xl flex items-center justify-center font-black text-lg sm:text-xl shadow-inner transition-colors",
                  idx === 0 
                    ? 'bg-indigo-500 text-primary-foreground shadow-[0_20px_30px_-10px_rgba(99,102,241,0.5)]'
                    : 'bg-muted/20 text-muted-foreground group-hover/item:bg-foreground/10 group-hover/item:text-foreground'
                )}>
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-black text-foreground uppercase truncate tracking-tight">{stats.name}</p>
                  <p className="text-[9px] sm:text-[10px] font-black text-muted-foreground uppercase mt-0.5">{stats.qty} Units Sold</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-base sm:text-lg font-black text-foreground">₹{stats.rev.toFixed(0)}</p>
                  <div className="flex gap-1 mt-1 justify-end">
                    {[...Array(5 - idx)].map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
