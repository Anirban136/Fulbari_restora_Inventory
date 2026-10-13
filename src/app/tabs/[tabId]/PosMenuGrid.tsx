"use client"

import { useState } from "react"
import { usePos } from "./PosContext"
import { ArrowLeft, Tag } from "lucide-react"

const getCategoryColor = (catName: string, categories: string[]) => {
  const catColors = [
    { catActive: "bg-gradient-to-br from-emerald-500/60 via-emerald-500/40 to-emerald-500/20 border-emerald-500/60 shadow-[0_0_15px_-3px_#10b981] text-foreground ring-1 ring-emerald-500/50", catInactive: "bg-gradient-to-br from-emerald-500/40 via-emerald-500/20 to-emerald-500/5 border-emerald-500/30 hover:border-emerald-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-emerald-500/40 via-emerald-500/20 to-emerald-500/5 border-emerald-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-blue-500/60 via-blue-500/40 to-blue-500/20 border-blue-500/60 shadow-[0_0_15px_-3px_#3b82f6] text-foreground ring-1 ring-blue-500/50", catInactive: "bg-gradient-to-br from-blue-500/40 via-blue-500/20 to-blue-500/5 border-blue-500/30 hover:border-blue-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-blue-500/40 via-blue-500/20 to-blue-500/5 border-blue-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-purple-500/60 via-purple-500/40 to-purple-500/20 border-purple-500/60 shadow-[0_0_15px_-3px_#a855f7] text-foreground ring-1 ring-purple-500/50", catInactive: "bg-gradient-to-br from-purple-500/40 via-purple-500/20 to-purple-500/5 border-purple-500/30 hover:border-purple-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-purple-500/40 via-purple-500/20 to-purple-500/5 border-purple-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-amber-500/60 via-amber-500/40 to-amber-500/20 border-amber-500/60 shadow-[0_0_15px_-3px_#f59e0b] text-foreground ring-1 ring-amber-500/50", catInactive: "bg-gradient-to-br from-amber-500/40 via-amber-500/20 to-amber-500/5 border-amber-500/30 hover:border-amber-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-amber-500/40 via-amber-500/20 to-amber-500/5 border-amber-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-rose-500/60 via-rose-500/40 to-rose-500/20 border-rose-500/60 shadow-[0_0_15px_-3px_#f43f5e] text-foreground ring-1 ring-rose-500/50", catInactive: "bg-gradient-to-br from-rose-500/40 via-rose-500/20 to-rose-500/5 border-rose-500/30 hover:border-rose-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-rose-500/40 via-rose-500/20 to-rose-500/5 border-rose-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-cyan-500/60 via-cyan-500/40 to-cyan-500/20 border-cyan-500/60 shadow-[0_0_15px_-3px_#06b6d4] text-foreground ring-1 ring-cyan-500/50", catInactive: "bg-gradient-to-br from-cyan-500/40 via-cyan-500/20 to-cyan-500/5 border-cyan-500/30 hover:border-cyan-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-cyan-500/40 via-cyan-500/20 to-cyan-500/5 border-cyan-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-fuchsia-500/60 via-fuchsia-500/40 to-fuchsia-500/20 border-fuchsia-500/60 shadow-[0_0_15px_-3px_#d946ef] text-foreground ring-1 ring-fuchsia-500/50", catInactive: "bg-gradient-to-br from-fuchsia-500/40 via-fuchsia-500/20 to-fuchsia-500/5 border-fuchsia-500/30 hover:border-fuchsia-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-fuchsia-500/40 via-fuchsia-500/20 to-fuchsia-500/5 border-fuchsia-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-lime-500/60 via-lime-500/40 to-lime-500/20 border-lime-500/60 shadow-[0_0_15px_-3px_#84cc16] text-foreground ring-1 ring-lime-500/50", catInactive: "bg-gradient-to-br from-lime-500/40 via-lime-500/20 to-lime-500/5 border-lime-500/30 hover:border-lime-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-lime-500/40 via-lime-500/20 to-lime-500/5 border-lime-500/30 shadow-md backdrop-blur-xl" },
    { catActive: "bg-gradient-to-br from-orange-500/60 via-orange-500/40 to-orange-500/20 border-orange-500/60 shadow-[0_0_15px_-3px_#f97316] text-foreground ring-1 ring-orange-500/50", catInactive: "bg-gradient-to-br from-orange-500/40 via-orange-500/20 to-orange-500/5 border-orange-500/30 hover:border-orange-500/50 text-foreground/90 hover:text-foreground transition-all", tile: "bg-gradient-to-br from-orange-500/40 via-orange-500/20 to-orange-500/5 border-orange-500/30 shadow-md backdrop-blur-xl" },
  ];
  const idx = Math.max(0, categories.indexOf(catName));
  return catColors[idx % catColors.length];
}

export function PosMenuGrid({ categorizedMenu, tabId, isCafe }: { categorizedMenu: Record<string, any[]>, tabId: string, isCafe: boolean }) {
  const categories = Object.keys(categorizedMenu)
  
  const { addItem } = usePos()
  
  // Default to the first category if none is selected
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0] || "")

  if (categories.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground italic opacity-50">
        No items available on the menu.
      </div>
    )
  }

  // Ensure selectedCategory is always valid when categories change
  const activeCategory = categorizedMenu[selectedCategory] ? selectedCategory : categories[0]

  return (
    <div className="flex-1 flex overflow-hidden animate-in fade-in duration-300">
      
      {/* Category Sidebar (Left Pane) */}
      <div className="w-[120px] lg:w-[150px] shrink-0 border-r border-border/50 bg-background/50 backdrop-blur-xl overflow-y-auto flex flex-col p-2 space-y-2 pb-32">
        {categories.map((category) => {
          const isActive = category === activeCategory
          const colorInfo = getCategoryColor(category, categories)
          return (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`w-full text-left p-3 lg:p-4 rounded-xl transition-all active:scale-95 flex flex-col items-center justify-center gap-2 text-center border ${
                isActive ? colorInfo.catActive : colorInfo.catInactive
              }`}
            >
              <Tag className={`w-5 h-5 lg:w-6 lg:h-6 ${isActive ? "" : "opacity-60"}`} />
              <span className="text-[10px] lg:text-xs font-black uppercase tracking-widest break-words w-full px-1">{category}</span>
              <span className="text-[9px] font-bold opacity-60 font-mono bg-background/50 dark:bg-black/40 px-2 py-0.5 rounded-full">{categorizedMenu[category].length}</span>
            </button>
          )
        })}
      </div>

      {/* Products Grid (Right Pane) */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 pb-32 bg-background relative">
        <h3 className={`text-xs font-black tracking-[0.2em] ${isCafe ? "text-orange-400" : "text-sky-400"} uppercase mb-6 flex items-center gap-4 sticky top-0 bg-background/90 backdrop-blur pb-2 z-20`}>
          {activeCategory}
          <div className="h-px bg-border flex-1 relative top-0.5"></div>
        </h3>
        
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-20">
          {categorizedMenu[activeCategory].map((item: any) => {
            const hasIngredients = item.ingredients && item.ingredients.length > 0
            
            // Calculate available stock only if linked via recipe
            let stock: number | null = null
            let stockItemName: string | null = null

            if (hasIngredients) {
              const possibleUnits = item.ingredients.map((ing: any) => {
                const ingStock = ing.Item?.OutletStock?.[0]?.quantity ?? 0
                return Math.floor(ingStock / ing.quantity)
              })
              stock = Math.min(...possibleUnits)
              const bottleneckIndex = possibleUnits.indexOf(stock)
              stockItemName = item.ingredients[bottleneckIndex]?.Item?.name
            }

            const isLowStock = stock !== null && stock < 10
            const isOutOfStock = stock !== null && stock <= 0

            const isTobaccoCategory = activeCategory === "TOBACCO" || activeCategory === "CIGARETTE"
            let piecesPerBox = 1
            if (hasIngredients && isTobaccoCategory) {
              piecesPerBox = item.ingredients[0]?.Item?.piecesPerBox || 1
            }

            const colorInfo = getCategoryColor(activeCategory, categories)

            return (
              <div key={item.id} className={`relative animate-in slide-in-from-bottom-2 duration-300 w-full text-left bg-background/60 backdrop-blur-xl border border-white/10 ${isOutOfStock ? "opacity-70 grayscale-[50%]" : "hover:border-white/20"} ${colorInfo.tile} rounded-2xl transition-all group h-full min-h-[160px] flex flex-col overflow-hidden`}>
                
                {/* MAIN CLICKABLE AREA */}
                <button type="button" onClick={() => addItem(item, item.price, 1, false)} className="flex-1 flex flex-col p-4 lg:p-6 pb-12 w-full text-left relative z-0 cursor-pointer">
                  
                  <div className="relative z-10 pointer-events-none flex flex-col h-full w-full">
                    {/* Card Header: Stock Info */}
                    {stock !== null && (
                      <div className={`mb-3 self-start px-2 py-1 rounded-lg text-[9px] font-black tracking-tight uppercase border transition-all flex items-center gap-2 ${
                        isOutOfStock 
                          ? "bg-red-500/20 text-red-500 border-red-500/30" 
                          : isLowStock 
                            ? "bg-amber-500/20 text-amber-500 border-amber-500/30" 
                            : "bg-emerald-500/20 text-emerald-500 border-emerald-500/30"
                      }`}>
                        <span className="opacity-70 max-w-[80px] truncate">{stockItemName}</span>
                        <div className={`w-1 h-1 rounded-full ${isOutOfStock ? "bg-red-500" : isLowStock ? "bg-amber-500" : "bg-emerald-500"} animate-pulse`}></div>
                        <span className="text-[10px] lg:text-[11px]">{isOutOfStock ? "OUT" : `${stock} LEFT`}</span>
                      </div>
                    )}

                    <div className="pointer-events-none relative z-0 pr-12">
                      <h3 className={`font-black text-foreground text-sm lg:text-lg leading-tight drop-shadow-md line-clamp-2`}>{item.name}</h3>
                    </div>

                    {/* Price - Pushed to bottom */}
                    <div className="mt-auto pt-4">
                      <div className="flex items-baseline gap-2">
                        <div className={`font-extrabold text-xl lg:text-2xl text-foreground`}>₹{item.price.toFixed(0)}</div>
                        {item.hasGst && (
                          <span className="text-[10px] font-black uppercase text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                            +GST
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                {/* SECONDARY BOX BUTTON */}
                {item.BoxMenuItem && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); addItem(item.BoxMenuItem, item.BoxMenuItem.price, 1, false); }} className="absolute bottom-4 right-4 z-20 px-3 py-1.5 bg-foreground/10 hover:bg-foreground/20 text-[10px] font-black tracking-widest uppercase rounded-lg transition-colors border border-foreground/10 active:scale-95 text-foreground backdrop-blur-md cursor-pointer shadow-sm">
                      SELL BOX (₹{item.BoxMenuItem.price})
                  </button>
                )}
                {!item.BoxMenuItem && isTobaccoCategory && piecesPerBox > 1 && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); addItem(item, item.price * piecesPerBox, 1, true); }} className="absolute bottom-4 right-4 z-20 px-3 py-1.5 bg-foreground/10 hover:bg-foreground/20 text-[10px] font-black tracking-widest uppercase rounded-lg transition-colors border border-foreground/10 active:scale-95 text-foreground backdrop-blur-md cursor-pointer">
                      BOX ({piecesPerBox})
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

    </div>
  )
}
