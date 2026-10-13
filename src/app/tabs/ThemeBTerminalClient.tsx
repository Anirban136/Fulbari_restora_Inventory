"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { createTabWithoutRedirect } from "./actions"
import { addTabItem, closeTab } from "./[tabId]/actions"
import { Loader2, Plus, Minus, Check, Banknote, CreditCard } from "lucide-react"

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

export function ThemeBTerminalClient({ outlet, activeTabs, categorizedMenu, isCafe }: { outlet: any, activeTabs: any[], categorizedMenu: any, isCafe: boolean }) {
  const categories = Object.keys(categorizedMenu)
  const [selectedTable, setSelectedTable] = useState<string | null>("T1")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(categories.length > 0 ? categories[0] : null)
  
  // Local carts state mapping tableId -> items
  const [carts, setCarts] = useState<Record<string, any[]>>({})
  const cart = selectedTable && carts[selectedTable] ? carts[selectedTable] : []
  const [isProcessing, setIsProcessing] = useState(false)

  const quickTables = ["T1", "W1", "W2", "W3"]

  const handleTableSelect = (table: string) => {
    setSelectedTable(table)
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0])
    }
  }

  const handleAddToCart = (menuItem: any) => {
    if (!selectedTable) return
    setCarts(prev => {
      const tableCart = prev[selectedTable] || []
      const existing = tableCart.find(item => item.menuItemId === menuItem.id)
      let newTableCart
      if (existing) {
        newTableCart = tableCart.map(item => item.menuItemId === menuItem.id ? { ...item, quantity: item.quantity + 1 } : item)
      } else {
        newTableCart = [...tableCart, { menuItemId: menuItem.id, menuItem, quantity: 1, price: menuItem.price }]
      }
      return { ...prev, [selectedTable]: newTableCart }
    })
  }

  const handleRemoveFromCart = (menuItemId: string) => {
    if (!selectedTable) return
    setCarts(prev => {
      const tableCart = prev[selectedTable] || []
      const existing = tableCart.find(item => item.menuItemId === menuItemId)
      let newTableCart
      if (existing && existing.quantity > 1) {
        newTableCart = tableCart.map(item => item.menuItemId === menuItemId ? { ...item, quantity: item.quantity - 1 } : item)
      } else {
        newTableCart = tableCart.filter(item => item.menuItemId !== menuItemId)
      }
      return { ...prev, [selectedTable]: newTableCart }
    })
  }

  const handleCheckout = async (paymentMode: "CASH" | "ONLINE") => {
    if (!selectedTable || cart.length === 0) return
    
    try {
      setIsProcessing(true)
      
      // 1. Create a new tab for this table
      const tabId = await createTabWithoutRedirect(outlet.id, selectedTable)

      if (!tabId) throw new Error("Failed to create tab")

      // 2. Add all items to the tab
      for (const item of cart) {
        await addTabItem(tabId, item.menuItemId, item.price, item.quantity, false)
      }

      // 3. Close the tab immediately with the payment mode
      const formData = new FormData()
      formData.append("tabId", tabId)
      formData.append("paymentMode", paymentMode)
      await closeTab(formData)

      // 4. Reset UI
      setCarts(prev => {
        const newCarts = { ...prev }
        if (selectedTable) delete newCarts[selectedTable]
        return newCarts
      })
      
    } catch (error) {
      console.error("Checkout failed:", error)
      alert("Checkout failed. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const cgstAmount = cart.reduce((sum, item) => {
    const hasGst = item.menuItem?.hasGst
    const rate = hasGst ? (item.menuItem?.cgstRate ?? 2.5) : 0
    return sum + (item.price * item.quantity * rate / 100)
  }, 0)
  const sgstAmount = cart.reduce((sum, item) => {
    const hasGst = item.menuItem?.hasGst
    const rate = hasGst ? (item.menuItem?.sgstRate ?? 2.5) : 0
    return sum + (item.price * item.quantity * rate / 100)
  }, 0)
  const totalAmount = subtotal + cgstAmount + sgstAmount

  return (
    <div className="fixed top-20 lg:top-0 left-0 lg:left-[280px] right-0 bottom-0 z-[100] bg-background flex flex-col overflow-hidden">
      
      {/* 1. Quick Table Selection (Top Fixed) */}
      <div className="flex gap-2 p-2 border-b border-border bg-foreground/5 overflow-x-auto shrink-0 items-center">
        <a href="/dashboard" className="shrink-0 w-10 h-10 flex items-center justify-center bg-foreground/10 rounded-xl mr-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </a>
        {quickTables.map(table => {
          const isSelected = selectedTable === table
          return (
            <button
              key={table}
              onClick={() => handleTableSelect(table)}
              className={`flex-1 min-w-[70px] h-12 rounded-xl flex flex-col items-center justify-center transition-all ${isSelected ? (isCafe ? "bg-orange-500 text-white shadow-lg" : "bg-sky-500 text-white shadow-lg") : "bg-background border border-border text-foreground"}`}
            >
              <span className="text-lg font-black">{table}</span>
            </button>
          )
        })}
      </div>



      <div className="flex flex-1 overflow-hidden">
        {/* 2. Categories Sidebar (Vertical Left) */}
        {selectedTable && (
          <div className="w-[115px] shrink-0 overflow-y-auto border-r border-border bg-foreground/5 flex flex-col p-2 space-y-2 custom-scrollbar-premium">
            {categories.map((cat, index) => {
              const colorInfo = getCategoryColor(cat, categories)
              const isSelected = selectedCategory === cat
              const colorClass = isSelected ? colorInfo.catActive : colorInfo.catInactive
              
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full p-3 py-4 font-black text-sm leading-tight uppercase tracking-wide text-left transition-all border rounded-xl ${colorClass}`}
                  style={{ wordBreak: 'break-word' }}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        )}

        {/* 3. Products Grid (Scrollable Middle) */}
        {selectedTable ? (
          selectedCategory ? (
            <div className="flex-1 overflow-y-auto p-2 grid grid-cols-2 gap-2 content-start pb-4">
              {categorizedMenu[selectedCategory]?.map((item: any) => {
                const cartItem = cart.find(c => c.menuItemId === item.id)
                const count = cartItem?.quantity || 0
                const colorInfo = getCategoryColor(selectedCategory, categories)

                let stock: number | null = null
                const hasIngredients = item.ingredients && item.ingredients.length > 0
                if (hasIngredients) {
                  const possibleUnits = item.ingredients.map((ing: any) => {
                    const ingStock = ing.Item?.OutletStock?.[0]?.quantity ?? 0
                    return Math.floor(ingStock / ing.quantity)
                  })
                  stock = Math.min(...possibleUnits)
                } else if (item.Item) {
                  const itemStock = item.Item?.OutletStock?.[0]?.quantity ?? 0
                  stock = Math.floor(itemStock)
                }
                const isOutOfStock = stock !== null && stock <= 0

                return (
                  <div 
                    key={item.id} 
                    onClick={() => { if (!isOutOfStock) handleAddToCart(item) }}
                    className={`relative ${colorInfo.tile} rounded-xl p-3 flex flex-col justify-between h-32 ${!isOutOfStock ? 'cursor-pointer hover:brightness-110 active:scale-95' : 'opacity-60 grayscale-[80%]'} transition-all duration-200 select-none overflow-hidden group`}
                  >
                    {isOutOfStock && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/40 backdrop-blur-[1px]">
                        <span className="bg-red-500 text-white font-black text-[10px] uppercase tracking-widest px-3 py-1 rounded-full shadow-lg border border-red-600/50 rotate-[-12deg]">Out of Stock</span>
                      </div>
                    )}
                    <div className="pointer-events-none relative z-0 pr-12">
                      <h3 className={`font-black text-foreground text-xl leading-tight line-clamp-2 drop-shadow-md`}>{item.name}</h3>
                      <p className="text-foreground/70 font-bold text-xs mt-1">₹{item.price}</p>
                    </div>

                    {item.BoxMenuItem && !isOutOfStock && (
                       <button 
                         onClick={(e) => { e.stopPropagation(); handleAddToCart(item.BoxMenuItem) }} 
                         className={`absolute right-2 z-20 px-2 py-1 ${isCafe ? 'bg-orange-500 hover:bg-orange-600 shadow-[0_0_10px_rgba(249,115,22,0.4)]' : 'bg-sky-500 hover:bg-sky-600 shadow-[0_0_10px_rgba(14,165,233,0.4)]'} text-white text-[9px] font-black tracking-widest uppercase rounded-md transition-all active:scale-95 cursor-pointer ${count > 0 ? 'top-2' : 'bottom-2'}`}
                       >
                         BOX (₹{item.BoxMenuItem.price})
                       </button>
                    )}
                    
                    {count > 0 && (
                      <div className="relative z-20 flex items-center justify-between bg-foreground/5 rounded-lg border border-border mt-2 h-10 shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); handleRemoveFromCart(item.id); }} className="w-10 h-full flex items-center justify-center text-foreground hover:bg-foreground/10 rounded-l-lg active:scale-90 transition-transform">
                          <Minus className="w-5 h-5" />
                        </button>
                        <span className="font-black text-lg">{count}</span>
                        <button onClick={(e) => { e.stopPropagation(); if (!isOutOfStock) handleAddToCart(item); }} className="w-10 h-full flex items-center justify-center text-foreground hover:bg-foreground/10 rounded-r-lg active:scale-90 transition-transform">
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground/50">
              <span className="font-bold uppercase tracking-widest text-sm">Select Category</span>
            </div>
          )
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/50">
            <Check className="w-16 h-16 mb-4 opacity-50" />
            <h2 className="text-xl font-black uppercase tracking-widest text-center">Select table<br/>to begin</h2>
          </div>
        )}
      </div>

      {/* 4. Instant Checkout Bottom Panel */}
      {selectedTable && (
        <div className="shrink-0 border-t border-border bg-background flex flex-col p-3 pb-6 shadow-[0_-10px_30px_rgba(0,0,0,0.1)]">
          
          {cart.length > 0 && (
            <div className="max-h-56 overflow-y-auto mb-3 space-y-1 pr-1 custom-scrollbar-premium">
              {cart.map(item => (
                <div key={item.menuItemId} className="flex justify-between items-center text-sm bg-foreground/5 p-1.5 rounded-md group">
                  <span className="font-bold flex-1 truncate pr-2"><span className="text-muted-foreground mr-1">{item.quantity}x</span>{item.menuItem.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-black">₹{item.price * item.quantity}</span>
                    <button 
                      onClick={() => handleRemoveFromCart(item.menuItemId)} 
                      className="w-6 h-6 flex items-center justify-center bg-red-500/10 text-red-500 rounded hover:bg-red-500 hover:text-white transition-colors active:scale-90"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1 mb-3">
            {(cgstAmount > 0 || sgstAmount > 0) && (
              <div className="text-[11px] font-semibold text-muted-foreground space-y-0.5 pb-1 border-b border-border/50">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-mono">₹{subtotal.toFixed(2)}</span>
                </div>
                {cgstAmount > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>CGST:</span>
                    <span className="font-mono">+₹{cgstAmount.toFixed(2)}</span>
                  </div>
                )}
                {sgstAmount > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>SGST:</span>
                    <span className="font-mono">+₹{sgstAmount.toFixed(2)}</span>
                  </div>
                )}
              </div>
            )}
            <div className="flex justify-between items-end pt-1">
              <div>
                <span className="font-black text-lg">{selectedTable}</span>
                <span className="text-muted-foreground text-xs ml-2 font-medium">{cart.reduce((sum, i) => sum + i.quantity, 0)} items</span>
              </div>
              <span className="text-2xl font-black">₹{totalAmount.toFixed(2)}</span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <Button 
              disabled={cart.length === 0 || isProcessing}
              onClick={() => handleCheckout("CASH")}
              className="h-14 text-base font-black bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-500/20"
            >
              <Banknote className="w-5 h-5 mr-2" /> CASH
            </Button>
            <Button 
              disabled={cart.length === 0 || isProcessing}
              onClick={() => handleCheckout("ONLINE")}
              className={`h-14 text-base font-black text-white rounded-xl shadow-lg ${isCafe ? "bg-orange-500 hover:bg-orange-600 shadow-orange-500/20" : "bg-sky-500 hover:bg-sky-600 shadow-sky-500/20"}`}
            >
              <CreditCard className="w-5 h-5 mr-2" /> UPI
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
