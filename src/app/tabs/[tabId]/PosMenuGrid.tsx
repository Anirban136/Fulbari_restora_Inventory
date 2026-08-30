"use client"

import { useState } from "react"
import { usePos } from "./PosContext"
import { ArrowLeft, Tag } from "lucide-react"

const getCategoryColor = (catName: string, categories: string[]) => {
  const catColors = [
    { catActive: "border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/20 shadow-[0_0_20px_-5px_#10b981]", catInactive: "border-transparent text-emerald-600/70 dark:text-emerald-400/70 hover:bg-emerald-500/10", tile: "bg-gradient-to-br from-emerald-500/40 via-emerald-500/20 to-emerald-500/5 border border-emerald-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-500/20 shadow-[0_0_20px_-5px_#3b82f6]", catInactive: "border-transparent text-blue-600/70 dark:text-blue-400/70 hover:bg-blue-500/10", tile: "bg-gradient-to-br from-blue-500/40 via-blue-500/20 to-blue-500/5 border border-blue-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-purple-500 text-purple-600 dark:text-purple-400 bg-purple-500/20 shadow-[0_0_20px_-5px_#a855f7]", catInactive: "border-transparent text-purple-600/70 dark:text-purple-400/70 hover:bg-purple-500/10", tile: "bg-gradient-to-br from-purple-500/40 via-purple-500/20 to-purple-500/5 border border-purple-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-500/20 shadow-[0_0_20px_-5px_#f59e0b]", catInactive: "border-transparent text-amber-600/70 dark:text-amber-400/70 hover:bg-amber-500/10", tile: "bg-gradient-to-br from-amber-500/40 via-amber-500/20 to-amber-500/5 border border-amber-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-rose-500 text-rose-600 dark:text-rose-400 bg-rose-500/20 shadow-[0_0_20px_-5px_#f43f5e]", catInactive: "border-transparent text-rose-600/70 dark:text-rose-400/70 hover:bg-rose-500/10", tile: "bg-gradient-to-br from-rose-500/40 via-rose-500/20 to-rose-500/5 border border-rose-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-cyan-500 text-cyan-600 dark:text-cyan-400 bg-cyan-500/20 shadow-[0_0_20px_-5px_#06b6d4]", catInactive: "border-transparent text-cyan-600/70 dark:text-cyan-400/70 hover:bg-cyan-500/10", tile: "bg-gradient-to-br from-cyan-500/40 via-cyan-500/20 to-cyan-500/5 border border-cyan-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-fuchsia-500 text-fuchsia-600 dark:text-fuchsia-400 bg-fuchsia-500/20 shadow-[0_0_20px_-5px_#d946ef]", catInactive: "border-transparent text-fuchsia-600/70 dark:text-fuchsia-400/70 hover:bg-fuchsia-500/10", tile: "bg-gradient-to-br from-fuchsia-500/40 via-fuchsia-500/20 to-fuchsia-500/5 border border-fuchsia-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-lime-500 text-lime-600 dark:text-lime-400 bg-lime-500/20 shadow-[0_0_20px_-5px_#84cc16]", catInactive: "border-transparent text-lime-600/70 dark:text-lime-400/70 hover:bg-lime-500/10", tile: "bg-gradient-to-br from-lime-500/40 via-lime-500/20 to-lime-500/5 border border-lime-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
    { catActive: "border-orange-500 text-orange-600 dark:text-orange-400 bg-orange-500/20 shadow-[0_0_20px_-5px_#f97316]", catInactive: "border-transparent text-orange-600/70 dark:text-orange-400/70 hover:bg-orange-500/10", tile: "bg-gradient-to-br from-orange-500/40 via-orange-500/20 to-orange-500/5 border border-orange-500/30 shadow-md backdrop-blur-xl", text: "text-foreground" },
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
      <div className="w-[120px] lg:w-[150px] shrink-0 border-r border-border bg-foreground/5 overflow-y-auto flex flex-col p-2 space-y-2 pb-32">
        {categories.map((category) => {
          const isActive = category === activeCategory
          const colorInfo = getCategoryColor(category, categories)
          return (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`w-full text-left p-3 lg:p-4 rounded-xl transition-all active:scale-95 flex flex-col items-center justify-center gap-2 text-center border-2 ${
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
              <div key={item.id} className={`relative animate-in slide-in-from-bottom-2 duration-300 w-full text-left bg-background backdrop-blur-md ${isOutOfStock ? "opacity-70 grayscale-[50%]" : "hover:brightness-110"} ${colorInfo.tile} rounded-2xl transition-all group h-full min-h-[160px] flex flex-col overflow-hidden`}>
                
                {/* MAIN CLICKABLE AREA */}
                <button type="button" onClick={() => addItem(item, item.price, 1, false)} className="flex-1 flex flex-col p-4 lg:p-6 pb-12 w-full text-left relative z-0 cursor-pointer">
                  
                  <div className="relative z-10 pointer-events-none flex flex-col h-full w-full">
                    {/* Card Header: Stock Info */}
                    {stock !== null && (
                      <div className={`mb-3 self-start px-2 py-1 rounded-lg text-[9px] font-black tracking-tight uppercase border transition-all flex items-center gap-2 ${
                        isOutOfStock 
                          ? "bg-red-500 text-red-950 border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" 
                          : isLowStock 
                            ? "bg-amber-500/20 text-amber-500 border-amber-500/30" 
                            : "bg-emerald-500/20 text-emerald-500 border-emerald-500/30"
                      }`}>
                        <span className="opacity-70 max-w-[80px] truncate">{stockItemName}</span>
                        <div className={`w-1 h-1 rounded-full ${isOutOfStock ? "bg-red-950" : isLowStock ? "bg-amber-500" : "bg-emerald-500"} animate-pulse`}></div>
                        <span className="text-[10px] lg:text-[11px]">{isOutOfStock ? "OUT" : `${stock} LEFT`}</span>
                      </div>
                    )}

                    {/* Product Name */}
                    <div className={`font-bold ${colorInfo.text} text-sm lg:text-lg mb-4 whitespace-normal leading-tight drop-shadow-md w-full`}>
                      {item.name}
                    </div>

                    {/* Price - Pushed to bottom */}
                    <div className="mt-auto pt-2 border-t border-border/50">
                       <div className={`${isCafe ? "text-orange-500" : "text-sky-500"} font-extrabold text-xl lg:text-2xl`}>₹{item.price.toFixed(0)}</div>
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
