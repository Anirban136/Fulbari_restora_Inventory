"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { createTabWithoutRedirect } from "./actions"
import { addTabItem, closeTab } from "./[tabId]/actions"
import { Loader2, Plus, Minus, Check, Banknote, CreditCard } from "lucide-react"

export function ThemeBTerminalClient({ outlet, activeTabs, categorizedMenu, isCafe }: { outlet: any, activeTabs: any[], categorizedMenu: any, isCafe: boolean }) {
  const [selectedTable, setSelectedTable] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  
  // Local cart state for fast UX before creating/syncing with DB tab
  const [cart, setCart] = useState<any[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  const quickTables = Array.from({ length: 20 }, (_, i) => (i + 1).toString())
  const categories = Object.keys(categorizedMenu)

  const handleTableSelect = (table: string) => {
    setSelectedTable(table)
    setCart([]) // reset cart for new table selection
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0])
    }
  }

  const handleAddToCart = (menuItem: any) => {
    setCart(prev => {
      const existing = prev.find(item => item.menuItemId === menuItem.id)
      if (existing) {
        return prev.map(item => item.menuItemId === menuItem.id ? { ...item, quantity: item.quantity + 1 } : item)
      }
      return [...prev, { menuItemId: menuItem.id, menuItem, quantity: 1, price: menuItem.price }]
    })
  }

  const handleRemoveFromCart = (menuItemId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.menuItemId === menuItemId)
      if (existing && existing.quantity > 1) {
        return prev.map(item => item.menuItemId === menuItemId ? { ...item, quantity: item.quantity - 1 } : item)
      }
      return prev.filter(item => item.menuItemId !== menuItemId)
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
      setCart([])
      setSelectedTable(null)
      alert(`Payment of ₹${cart.reduce((sum, i) => sum + (i.price * i.quantity), 0)} via ${paymentMode} successful!`)
      
    } catch (error) {
      console.error("Checkout failed:", error)
      alert("Checkout failed. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] glass-panel rounded-3xl overflow-hidden border border-foreground/10">
      
      {/* 1. Quick Table Selection */}
      <div className="flex gap-4 p-4 border-b border-border bg-foreground/5 overflow-x-auto">
        {quickTables.map(table => {
          const isSelected = selectedTable === table
          return (
            <button
              key={table}
              onClick={() => handleTableSelect(table)}
              className={`flex-1 min-w-[100px] h-20 rounded-2xl flex flex-col items-center justify-center transition-all ${isSelected ? (isCafe ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20" : "bg-sky-500 text-white shadow-lg shadow-sky-500/20") : "bg-background border border-border hover:bg-foreground/5 text-foreground"}`}
            >
              <span className="text-2xl font-black">T-{table}</span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-1 overflow-hidden">
        
        {/* 2. Categories (Left Sidebar) */}
        {selectedTable && (
          <div className="w-48 border-r border-border bg-foreground/5 overflow-y-auto p-2 space-y-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`w-full text-left px-4 py-4 rounded-xl font-bold transition-all ${selectedCategory === cat ? (isCafe ? "bg-orange-500/10 text-orange-500 border border-orange-500/20" : "bg-sky-500/10 text-sky-500 border border-sky-500/20") : "text-muted-foreground hover:bg-foreground/5"}`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* 3. Products Grid */}
        {selectedTable && selectedCategory && (
          <div className="flex-1 p-4 overflow-y-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 align-top content-start">
            {categorizedMenu[selectedCategory]?.map((item: any) => {
              const cartItem = cart.find(c => c.menuItemId === item.id)
              const count = cartItem?.quantity || 0

              return (
                <div key={item.id} className="bg-background border border-border rounded-2xl p-4 flex flex-col justify-between h-40 shadow-sm relative overflow-hidden">
                  <div>
                    <h3 className="font-bold text-foreground leading-tight line-clamp-2">{item.name}</h3>
                    <p className="text-muted-foreground font-medium mt-1">₹{item.price}</p>
                  </div>
                  
                  {count > 0 ? (
                    <div className="flex items-center justify-between bg-foreground/5 rounded-xl border border-border mt-2">
                      <button onClick={() => handleRemoveFromCart(item.id)} className="w-10 h-10 flex items-center justify-center text-foreground hover:bg-foreground/10 rounded-l-xl">
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="font-black text-lg">{count}</span>
                      <button onClick={() => handleAddToCart(item)} className="w-10 h-10 flex items-center justify-center text-foreground hover:bg-foreground/10 rounded-r-xl">
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleAddToCart(item)}
                      className={`w-full py-2.5 rounded-xl font-bold transition-all mt-2 ${isCafe ? "bg-orange-500/10 text-orange-500 hover:bg-orange-500/20" : "bg-sky-500/10 text-sky-500 hover:bg-sky-500/20"}`}
                    >
                      ADD
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* 4. Instant Checkout Side Panel */}
        {selectedTable && (
          <div className="w-80 border-l border-border bg-background flex flex-col shadow-[-10px_0_30px_rgba(0,0,0,0.05)]">
            <div className="p-4 border-b border-border bg-foreground/5">
              <h2 className="font-black text-xl">Table {selectedTable}</h2>
              <p className="text-muted-foreground text-sm font-medium">{cart.reduce((sum, i) => sum + i.quantity, 0)} items</p>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.map(item => (
                <div key={item.menuItemId} className="flex justify-between items-center bg-foreground/5 p-3 rounded-xl">
                  <div className="flex-1">
                    <p className="font-bold text-sm leading-tight">{item.menuItem.name}</p>
                    <p className="text-muted-foreground text-xs font-medium">₹{item.price} x {item.quantity}</p>
                  </div>
                  <div className="font-black">₹{item.price * item.quantity}</div>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="h-full flex items-center justify-center text-muted-foreground font-bold uppercase tracking-widest text-sm">
                  Cart is Empty
                </div>
              )}
            </div>
            
            <div className="p-4 border-t border-border bg-foreground/5">
              <div className="flex justify-between items-center mb-4">
                <span className="text-muted-foreground font-bold uppercase tracking-widest text-sm">Total</span>
                <span className="text-3xl font-black">₹{totalAmount}</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <Button 
                  disabled={cart.length === 0 || isProcessing}
                  onClick={() => handleCheckout("CASH")}
                  className="h-16 text-lg font-black bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-500/20"
                >
                  <Banknote className="w-6 h-6 mr-2" /> CASH
                </Button>
                <Button 
                  disabled={cart.length === 0 || isProcessing}
                  onClick={() => handleCheckout("ONLINE")}
                  className={`h-16 text-lg font-black text-white rounded-xl shadow-lg ${isCafe ? "bg-orange-500 hover:bg-orange-600 shadow-orange-500/20" : "bg-sky-500 hover:bg-sky-600 shadow-sky-500/20"}`}
                >
                  <CreditCard className="w-6 h-6 mr-2" /> UPI
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {!selectedTable && (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/50">
            <Check className="w-20 h-20 mb-4 opacity-50" />
            <h2 className="text-2xl font-black uppercase tracking-widest">Select a table to begin</h2>
          </div>
        )}
      </div>
    </div>
  )
}
