"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { createTabWithoutRedirect } from "./actions"
import { addTabItem, closeTab } from "./[tabId]/actions"
import { Loader2, Plus, Minus, Check, Banknote, CreditCard } from "lucide-react"

const getCategoryColor = (catName: string) => {
  const catColors = [
    { catActive: "border-red-500 text-red-600 bg-red-500/20 shadow-[inset_4px_0_0_#ef4444]", catInactive: "border-transparent text-red-600/70 bg-red-500/5 hover:bg-red-500/10", tile: "border-red-500/50 bg-red-500/5 ring-2 ring-red-500 shadow-[0_0_20px_-5px_#ef4444]", text: "text-red-500" },
    { catActive: "border-emerald-500 text-emerald-600 bg-emerald-500/20 shadow-[inset_4px_0_0_#10b981]", catInactive: "border-transparent text-emerald-600/70 bg-emerald-500/5 hover:bg-emerald-500/10", tile: "border-emerald-500/50 bg-emerald-500/5 ring-2 ring-emerald-500 shadow-[0_0_20px_-5px_#10b981]", text: "text-emerald-500" },
    { catActive: "border-purple-500 text-purple-600 bg-purple-500/20 shadow-[inset_4px_0_0_#a855f7]", catInactive: "border-transparent text-purple-600/70 bg-purple-500/5 hover:bg-purple-500/10", tile: "border-purple-500/50 bg-purple-500/5 ring-2 ring-purple-500 shadow-[0_0_20px_-5px_#a855f7]", text: "text-purple-500" },
    { catActive: "border-blue-500 text-blue-600 bg-blue-500/20 shadow-[inset_4px_0_0_#3b82f6]", catInactive: "border-transparent text-blue-600/70 bg-blue-500/5 hover:bg-blue-500/10", tile: "border-blue-500/50 bg-blue-500/5 ring-2 ring-blue-500 shadow-[0_0_20px_-5px_#3b82f6]", text: "text-blue-500" },
    { catActive: "border-amber-500 text-amber-600 bg-amber-500/20 shadow-[inset_4px_0_0_#f59e0b]", catInactive: "border-transparent text-amber-600/70 bg-amber-500/5 hover:bg-amber-500/10", tile: "border-amber-500/50 bg-amber-500/5 ring-2 ring-amber-500 shadow-[0_0_20px_-5px_#f59e0b]", text: "text-amber-500" },
    { catActive: "border-pink-500 text-pink-600 bg-pink-500/20 shadow-[inset_4px_0_0_#ec4899]", catInactive: "border-transparent text-pink-600/70 bg-pink-500/5 hover:bg-pink-500/10", tile: "border-pink-500/50 bg-pink-500/5 ring-2 ring-pink-500 shadow-[0_0_20px_-5px_#ec4899]", text: "text-pink-500" },
    { catActive: "border-cyan-500 text-cyan-600 bg-cyan-500/20 shadow-[inset_4px_0_0_#06b6d4]", catInactive: "border-transparent text-cyan-600/70 bg-cyan-500/5 hover:bg-cyan-500/10", tile: "border-cyan-500/50 bg-cyan-500/5 ring-2 ring-cyan-500 shadow-[0_0_20px_-5px_#06b6d4]", text: "text-cyan-500" },
  ];
  let hash = 0;
  for (let i = 0; i < catName.length; i++) {
    hash = catName.charCodeAt(i) + ((hash << 5) - hash);
  }
  return catColors[Math.abs(hash) % catColors.length];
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

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)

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
          <div className="w-[110px] shrink-0 overflow-y-auto border-r border-border bg-foreground/5 flex flex-col custom-scrollbar-premium">
            {categories.map((cat, index) => {
              const colorInfo = getCategoryColor(cat)
              const isSelected = selectedCategory === cat
              const colorClass = isSelected ? colorInfo.catActive : colorInfo.catInactive
              
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full p-3 py-4 font-black text-sm leading-tight uppercase tracking-wide text-left transition-all border-l-4 ${colorClass}`}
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
                const colorInfo = getCategoryColor(selectedCategory)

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
                    className={`relative border-2 ${colorInfo.tile} rounded-xl p-3 flex flex-col justify-between h-32 ${!isOutOfStock ? 'cursor-pointer active:scale-95' : 'opacity-60 grayscale-[80%]'} transition-all duration-75 select-none overflow-hidden group`}
                  >
                    {isOutOfStock && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/40 backdrop-blur-[1px]">
                        <span className="bg-red-500 text-white font-black text-[10px] uppercase tracking-widest px-3 py-1 rounded-full shadow-lg border border-red-600/50 rotate-[-12deg]">Out of Stock</span>
                      </div>
                    )}
                    <div className="pointer-events-none relative z-0 pr-12">
                      <h3 className={`font-black ${colorInfo.text} text-xl leading-tight line-clamp-2 drop-shadow-md`}>{item.name}</h3>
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

          <div className="flex justify-between items-end mb-3">
            <div>
              <span className="font-black text-lg">{selectedTable}</span>
              <span className="text-muted-foreground text-xs ml-2 font-medium">{cart.reduce((sum, i) => sum + i.quantity, 0)} items</span>
            </div>
            <span className="text-2xl font-black">₹{totalAmount}</span>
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
