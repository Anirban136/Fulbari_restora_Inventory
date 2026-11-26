"use client"

import { useState, useMemo } from "react"
import { usePos } from "./PosContext"
import { Plus, Search, LayoutGrid, Pencil } from "lucide-react"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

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

  // Modal state for adding with temporary custom price
  const [customPriceItem, setCustomPriceItem] = useState<any | null>(null)
  const [customPrice, setCustomPrice] = useState<string>("")
  const [customQuantity, setCustomQuantity] = useState<number>(1)

  const totalCount = useMemo(() => {
    return Object.values(categorizedMenu).reduce((sum, items) => sum + items.length, 0)
  }, [categorizedMenu])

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

  const handleOpenCustomPrice = (item: any, e: React.MouseEvent) => {
    e.stopPropagation()
    setCustomPriceItem(item)
    setCustomPrice(item.price.toString())
    setCustomQuantity(1)
  }

  const handleConfirmCustomPrice = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customPriceItem) return
    const parsedPrice = parseFloat(customPrice)
    if (!isNaN(parsedPrice) && parsedPrice >= 0) {
      addItem(customPriceItem, parsedPrice, customQuantity, false)
      setCustomPriceItem(null)
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background min-h-0">
      {/* Top Search Bar */}
      <div className="p-3 sm:px-6 sm:py-3 border-b border-border bg-card/80 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search menu items..."
            className="w-full h-9 pl-9 pr-8 rounded-lg bg-muted/40 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          )}
        </div>
        <div className="text-xs font-semibold text-muted-foreground shrink-0 hidden sm:block">
          {visibleItems.length} {visibleItems.length === 1 ? "item" : "items"}
        </div>
      </div>

      {/* Main Area: Vertical Category Sidebar on Left + Products Grid on Right */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Side: Categories Vertical Sidebar */}
        <aside className="w-28 sm:w-40 md:w-48 shrink-0 border-r border-border bg-card/60 flex flex-col overflow-hidden">
          <div className="px-2.5 sm:px-3 py-2.5 border-b border-border/60 bg-muted/20 flex items-center gap-1.5 shrink-0">
            <LayoutGrid className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Categories
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 sm:p-2 space-y-1 custom-scrollbar-premium">
            {/* "All" button */}
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={cn(
                "w-full text-left px-2 sm:px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-1.5 border",
                selectedCategory === "ALL"
                  ? "bg-primary text-primary-foreground border-primary shadow-xs font-bold"
                  : "bg-transparent text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/60"
              )}
            >
              <span className="truncate">All</span>
              <span
                className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded-md font-mono shrink-0",
                  selectedCategory === "ALL"
                    ? "bg-primary-foreground/20 text-primary-foreground font-bold"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {totalCount}
              </span>
            </button>

            {/* Individual Category buttons */}
            {categories.map((category) => {
              const count = categorizedMenu[category]?.length || 0
              const isSelected = selectedCategory === category
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "w-full text-left px-2 sm:px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center justify-between gap-1.5 border",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-xs font-bold"
                      : "bg-transparent text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/60 font-medium"
                  )}
                >
                  <span className="truncate uppercase text-[11px] sm:text-xs font-semibold">{category}</span>
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded-md font-mono shrink-0",
                      isSelected
                        ? "bg-primary-foreground/20 text-primary-foreground font-bold"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right Side: Products Grid */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 pb-28 custom-scrollbar-premium">
          {visibleItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Search className="w-8 h-8 mb-2 opacity-30" />
              <p className="text-sm font-medium">No items found</p>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-2 text-xs text-primary underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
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
                      "bg-card border border-border rounded-xl p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 sm:gap-3 shadow-2xs hover:border-primary/40 hover:shadow-sm transition-all",
                      isOutOfStock && "opacity-60"
                    )}
                  >
                    <div
                      onClick={() => addItem(item, item.price, 1, false)}
                      className="cursor-pointer space-y-1.5 sm:space-y-2 flex-1"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="text-[10px] sm:text-[11px] font-medium text-muted-foreground truncate">
                          {item._cat}
                        </span>
                        {stock !== null && (
                          <span
                            className={cn(
                              "px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold shrink-0",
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

                      <h3 className="font-semibold text-xs sm:text-sm text-foreground leading-snug line-clamp-2">
                        {item.name}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-border/60">
                      <div className="flex items-baseline gap-1">
                        <span className="font-bold text-sm sm:text-base text-foreground">
                          ₹{item.price.toFixed(0)}
                        </span>
                        {item.hasGst && (
                          <span className="text-[9px] sm:text-[10px] font-medium text-emerald-600">
                            +GST
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 sm:gap-1.5">
                        {item.BoxMenuItem && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              addItem(item.BoxMenuItem, item.BoxMenuItem.price, 1, false)
                            }}
                            className="px-1.5 sm:px-2 py-1 rounded-md bg-muted hover:bg-muted/80 text-[9px] sm:text-[10px] font-semibold text-foreground"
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
                            className="px-1.5 sm:px-2 py-1 rounded-md bg-muted hover:bg-muted/80 text-[9px] sm:text-[10px] font-semibold text-foreground"
                          >
                            Box ({piecesPerBox})
                          </button>
                        )}

                        {/* Custom Price Button */}
                        <button
                          type="button"
                          onClick={(e) => handleOpenCustomPrice(item, e)}
                          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-muted/80 hover:bg-amber-500/20 text-muted-foreground hover:text-amber-500 dark:hover:text-amber-400 flex items-center justify-center transition-colors shrink-0"
                          title="Modify price temporarily"
                          aria-label={`Custom price for ${item.name}`}
                        >
                          <Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>

                        {/* Standard Add Button */}
                        <button
                          type="button"
                          onClick={() => addItem(item, item.price, 1, false)}
                          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-violet-100 text-violet-700 hover:bg-primary hover:text-primary-foreground dark:bg-violet-500/20 dark:text-violet-300 flex items-center justify-center transition-colors shrink-0"
                          title="Add at standard price"
                          aria-label={`Add ${item.name}`}
                        >
                          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </main>
      </div>

      {/* Temporary Price Edit Dialog */}
      {customPriceItem && (
        <Dialog open={Boolean(customPriceItem)} onOpenChange={(open) => !open && setCustomPriceItem(null)}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Pencil className="w-4 h-4 text-primary" /> Modify Price Temporarily
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleConfirmCustomPrice} className="space-y-4 py-2">
              <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
                <h4 className="font-bold text-sm text-foreground">{customPriceItem.name}</h4>
                <p className="text-xs text-muted-foreground">
                  Catalog Menu Price: <strong className="text-foreground">₹{customPriceItem.price}</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Custom Price For This Tab (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">₹</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    className="w-full h-11 pl-8 pr-3 rounded-xl bg-muted/40 border border-border text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                    autoFocus
                    required
                  />
                </div>
                <p className="text-[11px] text-muted-foreground italic">
                  Note: This only affects this cart/tab. Global catalog menu price will remain untouched.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  value={customQuantity}
                  onChange={(e) => setCustomQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full h-10 px-3 rounded-xl bg-muted/40 border border-border text-sm font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCustomPriceItem(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 font-bold"
                >
                  Add at ₹{((parseFloat(customPrice) || 0) * customQuantity).toFixed(0)}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
