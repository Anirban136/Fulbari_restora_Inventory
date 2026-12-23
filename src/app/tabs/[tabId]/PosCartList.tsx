"use client"

import { useState } from "react"
import { usePos } from "./PosContext"
import { ShoppingCart, CheckCircle2, Pencil, Check, X } from "lucide-react"
import { QuantityInput } from "./QuantityInput"
import { cn } from "@/lib/utils"

export function PosCartList({ isCafe }: { isCafe: boolean }) {
  const { cartItems, removeItem, updatePrice } = usePos()
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editingPrice, setEditingPrice] = useState<string>("")

  const handleSavePrice = (itemId: string) => {
    const p = parseFloat(editingPrice)
    if (!isNaN(p) && p >= 0) {
      updatePrice(itemId, p)
    }
    setEditingItemId(null)
  }

  if (cartItems.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-muted-foreground animate-in fade-in duration-500">
        <ShoppingCart className="w-16 h-16 mb-4 opacity-20" />
        <p className="font-medium tracking-wide">Awaiting Order</p>
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {cartItems.map((item: any) => {
        const isEditingThis = editingItemId === item.id
        const isCustomPrice = item.MenuItem && item.priceAtTime !== item.MenuItem.price

        return (
          <li key={item.id} className={cn(
            "p-2 sm:p-4 flex gap-2 sm:gap-4 bg-foreground/5 border border-border rounded-2xl animate-in slide-in-from-right-4 duration-300 hover:border-primary/20 transition-colors relative",
            item.isPaid && "opacity-50 grayscale-[0.5] bg-foreground/[0.02] border-dashed"
          )}>
            {item.isPaid && (
              <div className="absolute top-2 right-2 flex items-center gap-1 text-[8px] sm:text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20 z-10">
                <CheckCircle2 className="w-3 h-3" /> PAID
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <div className="flex items-center bg-foreground/5 dark:bg-muted/50 rounded-xl overflow-hidden border border-border shadow-inner px-1 shrink-0">
                  <QuantityInput item={item} tabId={item.tabId} isCafe={isCafe} />
                  <span className={cn(
                    "text-[10px] font-black opacity-40 pr-1",
                    isCafe ? "text-orange-400" : "text-sky-400"
                  )}>X</span>
                </div>
                <p className="font-bold text-foreground text-sm sm:text-lg line-clamp-2 whitespace-normal flex-1">{item.MenuItem?.name}{item.isBox && " (Box)"}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pl-1 mt-1">
                {isEditingThis ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleSavePrice(item.id)
                    }}
                    className="flex items-center gap-1 bg-background/80 border border-primary/50 rounded-lg p-1"
                  >
                    <span className="text-xs font-bold text-muted-foreground pl-1">₹</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={editingPrice}
                      onChange={(e) => setEditingPrice(e.target.value)}
                      className="w-16 h-6 px-1 rounded bg-transparent text-xs font-bold text-foreground focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="p-1 rounded bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
                      title="Save custom price"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingItemId(null)}
                      className="p-1 rounded text-muted-foreground hover:text-foreground text-xs"
                      title="Cancel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (item.isPaid) return
                      setEditingItemId(item.id)
                      setEditingPrice(item.priceAtTime.toString())
                    }}
                    disabled={item.isPaid}
                    className={cn(
                      "inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer",
                      isCustomPrice
                        ? "bg-amber-500/15 border-amber-500/35 text-amber-700 dark:text-amber-300"
                        : "bg-violet-500/10 hover:bg-violet-500/20 border-violet-500/25 text-violet-700 dark:text-violet-300"
                    )}
                    title="Click to edit price for this order"
                  >
                    <span>₹{item.priceAtTime.toFixed(2)} each</span>
                    {!item.isPaid && (
                      <>
                        <span className="opacity-50">·</span>
                        <Pencil className="w-3 h-3" />
                        <span>Edit Price</span>
                      </>
                    )}
                    {isCustomPrice && (
                      <span className="text-[10px] font-bold bg-amber-500/20 px-1.5 py-0.5 rounded">
                        Custom
                      </span>
                    )}
                  </button>
                )}

                {(item.hasGst || item.MenuItem?.hasGst) && (
                  <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                    +{(((item.cgstRate ?? item.MenuItem?.cgstRate ?? 2.5) + (item.sgstRate ?? item.MenuItem?.sgstRate ?? 2.5))).toFixed(1)}% GST
                  </span>
                )}
              </div>
            </div>

            <div className="text-right flex flex-col items-end shrink-0">
              <p className="font-black text-foreground text-sm sm:text-xl">₹{(item.quantity * item.priceAtTime).toFixed(2)}</p>
              <button 
                type="button" 
                onClick={() => {
                  const hasGst = item.hasGst || item.MenuItem?.hasGst
                  const taxMultiplier = hasGst ? (1 + ((item.cgstRate ?? item.MenuItem?.cgstRate ?? 2.5) + (item.sgstRate ?? item.MenuItem?.sgstRate ?? 2.5)) / 100) : 1
                  removeItem(item.id, item.quantity * item.priceAtTime * taxMultiplier)
                }} 
                className="text-[10px] sm:text-xs text-red-600 dark:text-red-400/70 hover:text-red-600 dark:text-red-400 mt-1 sm:mt-2 font-bold tracking-widest uppercase hover:underline transition-all cursor-pointer"
              >
                Remove
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
