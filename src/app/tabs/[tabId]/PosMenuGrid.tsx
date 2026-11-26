"use client"

import { useState, useMemo } from "react"
import { usePos } from "./PosContext"
import { Plus, Search } from "lucide-react"
import { cn } from "@/lib/utils"

export function PosMenuGrid({
  categorizedMenu,
  tabId,
  isCafe,
}: {
  categorizedMenu: Record<string, any[]>
  tabId: string
  isCafe: boolean
}) {
  const categories = Object.keys(categorizedMenu)
  const { addItem } = usePos()

  const [selectedCategory, setSelectedCategory] = useState<string>("ALL")
  const [searchQuery, setSearchQuery] = useState("")

  const visibleItems = useMemo(() => {
    const baseList =
      selectedCategory === "ALL"
        ? Object.entries(categorizedMenu).flatMap(([cat, items]) =>
            items.map((it) => ({ ...it, _cat: cat }))
          )
        : (categorizedMenu[selectedCategory] || []).map((it) => ({
            ...it,
            _cat: selectedCategory,
          }))

    if (!searchQuery.trim()) return baseList
    const q = searchQuery.toLowerCase()
    return baseList.filter((it) => it.name.toLowerCase().includes(q))
  }, [categorizedMenu, selectedCategory, searchQuery])

  if (categories.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        No items available on the menu.
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      {/* Search + Category Pills */}
      <div className="p-4 border-b border-border bg-card space-y-3 shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search menu items..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-muted/40 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border",
              selectedCategory === "ALL"
                ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/50"
            )}
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border",
                selectedCategory === category
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/50"
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div className="flex-1 overflow-y-auto p-4 pb-28 custom-scrollbar-premium">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {visibleItems.map((item: any) => {
            const hasIngredients = item.ingredients && item.ingredients.length > 0
            let stock: number | null = null

            if (hasIngredients) {
              const possibleUnits = item.ingredients.map((ing: any) => {
                const ingStock = ing.Item?.OutletStock?.[0]?.quantity ?? 0
                return Math.floor(ingStock / ing.quantity)
              })
              stock = Math.min(...possibleUnits)
            }

            const isLowStock = stock !== null && stock < 10
            const isOutOfStock = stock !== null && stock <= 0

            const isTobaccoCategory =
              item._cat === "TOBACCO" || item._cat === "CIGARETTE"
            let piecesPerBox = 1
            if (hasIngredients && isTobaccoCategory) {
              piecesPerBox = item.ingredients[0]?.Item?.piecesPerBox || 1
            }

            return (
              <div
                key={item.id}
                className={cn(
                  "bg-card border border-border rounded-xl p-3.5 flex flex-col justify-between gap-3 shadow-2xs hover:border-primary/40 hover:shadow-sm transition-all",
                  isOutOfStock && "opacity-60"
                )}
              >
                <div
                  onClick={() => addItem(item, item.price, 1, false)}
                  className="cursor-pointer space-y-2 flex-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground truncate">
                      {item._cat}
                    </span>
                    {stock !== null && (
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0",
                          isOutOfStock
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                            : isLowStock
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        )}
                      >
                        {isOutOfStock ? "Out" : `${stock} left`}
                      </span>
                    )}
                  </div>

                  <h3 className="font-semibold text-sm text-foreground leading-snug line-clamp-2">
                    {item.name}
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-base text-foreground">
                      ₹{item.price.toFixed(0)}
                    </span>
                    {item.hasGst && (
                      <span className="text-[10px] font-medium text-emerald-600">
                        +GST
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.BoxMenuItem && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          addItem(item.BoxMenuItem, item.BoxMenuItem.price, 1, false)
                        }}
                        className="px-2 py-1 rounded-md bg-muted hover:bg-muted/80 text-[10px] font-semibold text-foreground"
                      >
                        Box ₹{item.BoxMenuItem.price}
                      </button>
                    )}
                    {!item.BoxMenuItem && isTobaccoCategory && piecesPerBox > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          addItem(item, item.price * piecesPerBox, 1, true)
                        }}
                        className="px-2 py-1 rounded-md bg-muted hover:bg-muted/80 text-[10px] font-semibold text-foreground"
                      >
                        Box ({piecesPerBox})
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => addItem(item, item.price, 1, false)}
                      className="w-8 h-8 rounded-full bg-violet-100 text-violet-700 hover:bg-primary hover:text-primary-foreground dark:bg-violet-500/20 dark:text-violet-300 flex items-center justify-center transition-colors shrink-0"
                      aria-label={`Add ${item.name}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
