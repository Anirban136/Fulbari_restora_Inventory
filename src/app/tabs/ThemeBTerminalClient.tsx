"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { createTabWithoutRedirect } from "./actions"
import { addTabItem, closeTab } from "./[tabId]/actions"
import { PosScreenConfig, DEFAULT_THEME_B_SCREENS } from "@/lib/pos-screens"
import { Loader2, Plus, Minus, Check, Banknote, CreditCard, User, X, Pencil } from "lucide-react"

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

export function ThemeBTerminalClient({
  outlet,
  activeTabs,
  categorizedMenu,
  isCafe,
  screens = DEFAULT_THEME_B_SCREENS
}: {
  outlet: any
  activeTabs: any[]
  categorizedMenu: any
  isCafe: boolean
  screens?: PosScreenConfig[]
}) {
  const activeScreens = screens && screens.length > 0 ? screens : DEFAULT_THEME_B_SCREENS
  const categories = Object.keys(categorizedMenu)

  // Selected screen defaults to first screen
  const [selectedScreenId, setSelectedScreenId] = useState<string>(activeScreens[0]?.id || "s1")
  const currentScreen = activeScreens.find(s => s.id === selectedScreenId) || activeScreens[0]

  const [selectedCategory, setSelectedCategory] = useState<string | null>(categories.length > 0 ? categories[0] : null)
  
  // Local carts state mapping screenId -> items
  const [carts, setCarts] = useState<Record<string, any[]>>({})
  const cart = selectedScreenId && carts[selectedScreenId] ? carts[selectedScreenId] : []

  // Customer names state mapping screenId -> staff edited customer name
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({})
  const currentCustomerName = selectedScreenId ? (customerNames[selectedScreenId] ?? "") : ""

  const [isProcessing, setIsProcessing] = useState(false)

  // 1. Load persisted carts & customer names from localStorage on initial render
  useEffect(() => {
    try {
      const savedCarts = localStorage.getItem(`fulbari_theme_b_carts_${outlet.id}`)
      if (savedCarts) {
        setCarts(JSON.parse(savedCarts))
      }
      const savedNames = localStorage.getItem(`fulbari_theme_b_names_${outlet.id}`)
      if (savedNames) {
        setCustomerNames(JSON.parse(savedNames))
      }
    } catch (e) {
      console.error("Failed to load saved Theme B POS state from localStorage", e)
    }
  }, [outlet.id])

  // Helper to persist carts
  const updateCarts = (updater: (prev: Record<string, any[]>) => Record<string, any[]>) => {
    setCarts(prev => {
      const next = updater(prev)
      try {
        localStorage.setItem(`fulbari_theme_b_carts_${outlet.id}`, JSON.stringify(next))
      } catch (e) {}
      return next
    })
  }

  // Helper to persist customer names
  const updateCustomerNames = (updater: (prev: Record<string, string>) => Record<string, string>) => {
    setCustomerNames(prev => {
      const next = updater(prev)
      try {
        localStorage.setItem(`fulbari_theme_b_names_${outlet.id}`, JSON.stringify(next))
      } catch (e) {}
      return next
    })
  }

  // Detect running customer name for each waiting table / screen
  const getRunningCustomerForScreen = (screen: PosScreenConfig): string | null => {
    // 1. Check local running customer name entered by staff
    const localName = customerNames[screen.id]?.trim()
    if (localName) return localName

    // 2. Check active tabs in database for this outlet & table
    const matchingTab = activeTabs?.find(t => 
      t.tableName === screen.code ||
      t.tableName === `${screen.code} - ${screen.name}` ||
      t.tableName?.startsWith(screen.code + " ") ||
      t.tableName?.startsWith(screen.code + "-")
    )
    if (matchingTab?.customerName && matchingTab.customerName !== "Walk-in") {
      return matchingTab.customerName
    }

    return null
  }

  const handleScreenSelect = (screenId: string) => {
    setSelectedScreenId(screenId)
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0])
    }
  }

  const handleAddToCart = (menuItem: any) => {
    if (!selectedScreenId) return
    updateCarts(prev => {
      const tableCart = prev[selectedScreenId] || []
      const existing = tableCart.find(item => item.menuItemId === menuItem.id)
      let newTableCart
      if (existing) {
        newTableCart = tableCart.map(item => item.menuItemId === menuItem.id ? { ...item, quantity: item.quantity + 1 } : item)
      } else {
        newTableCart = [...tableCart, { menuItemId: menuItem.id, menuItem, quantity: 1, price: menuItem.price }]
      }
      return { ...prev, [selectedScreenId]: newTableCart }
    })
  }

  const handleRemoveFromCart = (menuItemId: string) => {
    if (!selectedScreenId) return
    updateCarts(prev => {
      const tableCart = prev[selectedScreenId] || []
      const existing = tableCart.find(item => item.menuItemId === menuItemId)
      let newTableCart
      if (existing && existing.quantity > 1) {
        newTableCart = tableCart.map(item => item.menuItemId === menuItemId ? { ...item, quantity: item.quantity - 1 } : item)
      } else {
        newTableCart = tableCart.filter(item => item.menuItemId !== menuItemId)
      }
      return { ...prev, [selectedScreenId]: newTableCart }
    })
  }

  const handleUpdateItemPrice = (menuItemId: string, newPrice: number) => {
    if (!selectedScreenId || newPrice < 0 || isNaN(newPrice)) return
    updateCarts(prev => ({
      ...prev,
      [selectedScreenId]: (prev[selectedScreenId] || []).map(item =>
        item.menuItemId === menuItemId ? { ...item, price: newPrice } : item
      )
    }))
  }

  const handleCheckout = async (paymentMode: "CASH" | "ONLINE") => {
    if (!selectedScreenId || cart.length === 0) return
    
    try {
      setIsProcessing(true)
      
      const runningCustomer = getRunningCustomerForScreen(currentScreen)
      const screenLabel = `${currentScreen.code} - ${currentScreen.name}`
      const custName = currentCustomerName.trim() || runningCustomer || `Walk-in (${currentScreen.name})`

      // 1. Create a new tab for this screen with customer name
      const tabId = await createTabWithoutRedirect(outlet.id, screenLabel, custName)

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

      // 4. Reset UI & localStorage for this screen
      updateCarts(prev => {
        const newCarts = { ...prev }
        delete newCarts[selectedScreenId]
        return newCarts
      })
      updateCustomerNames(prev => {
        const newNames = { ...prev }
        delete newNames[selectedScreenId]
        return newNames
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
      
      {/* 1. Quick Waiting Table Selection Bar (Top Fixed - Shows Running Customer Name on Each Tile) */}
      <div className="flex gap-2 p-2 border-b border-border bg-foreground/5 overflow-x-auto shrink-0 items-center custom-scrollbar-premium">
        <a
          href="/dashboard"
          className="shrink-0 w-11 h-14 flex items-center justify-center bg-foreground/10 hover:bg-foreground/15 rounded-xl mr-1 transition-colors"
          title="Back to Dashboard"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </a>

        {activeScreens.map(screen => {
          const isSelected = selectedScreenId === screen.id
          const screenCart = carts[screen.id] || []
          const itemCount = screenCart.reduce((sum, item) => sum + item.quantity, 0)
          
          // Running customer name for this waiting table
          const runningCustomer = getRunningCustomerForScreen(screen)
          const hasCustomer = Boolean(runningCustomer)
          const displaySubText = runningCustomer || screen.name

          return (
            <button
              key={screen.id}
              onClick={() => handleScreenSelect(screen.id)}
              className={`relative shrink-0 min-w-[86px] sm:min-w-[100px] h-14 px-2 py-1 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer select-none ${
                isSelected
                  ? (isCafe ? "bg-orange-500 text-white shadow-lg shadow-orange-500/25 ring-2 ring-orange-400" : "bg-sky-500 text-white shadow-lg shadow-sky-500/25 ring-2 ring-sky-400")
                  : hasCustomer
                    ? "bg-foreground/10 border-2 border-emerald-500/60 text-foreground hover:bg-foreground/15 shadow-sm"
                    : "bg-background border border-border text-foreground hover:bg-foreground/5 hover:border-foreground/20"
              }`}
            >
              {/* Active Cart Counter Badge */}
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-md ring-2 ring-background animate-pulse">
                  {itemCount}
                </span>
              )}

              {/* Waiting Table Short Code (e.g. W8, W9, T1) */}
              <span className="text-sm font-black leading-tight tracking-tight">{screen.code}</span>
              
              {/* Running Customer Name (or Waiting Table Name if none) */}
              <span 
                className={`text-[10px] truncate max-w-[85px] leading-tight mt-0.5 ${
                  isSelected 
                    ? "text-white/95 font-bold" 
                    : hasCustomer
                      ? "text-emerald-600 dark:text-emerald-400 font-black tracking-wide"
                      : "text-muted-foreground font-semibold"
                }`}
                title={hasCustomer ? `Customer: ${displaySubText}` : displaySubText}
              >
                {displaySubText}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* 2. Categories Sidebar (Vertical Left) */}
        {selectedScreenId && (
          <div className="w-[115px] shrink-0 overflow-y-auto border-r border-border bg-foreground/5 flex flex-col p-2 space-y-2 custom-scrollbar-premium">
            {categories.map((cat) => {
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
        {selectedScreenId ? (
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
                      <h3 className="font-black text-foreground text-xl leading-tight line-clamp-2 drop-shadow-md">{item.name}</h3>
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
      {selectedScreenId && (
        <div className="shrink-0 border-t border-border bg-background flex flex-col p-3 pb-6 shadow-[0_-10px_30px_rgba(0,0,0,0.1)]">
          
          {/* Editable Running Customer Name for Staff - Updates the Top Tile in Real Time */}
          <div className="flex items-center gap-2 mb-2 p-1.5 px-3 bg-foreground/5 rounded-xl border border-border/80">
            <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground">
              <User className="w-3.5 h-3.5" />
              <span className="text-[10px] font-black uppercase tracking-wider">{currentScreen.code} Customer:</span>
            </div>
            <input 
              type="text"
              value={currentCustomerName}
              onChange={(e) => {
                const val = e.target.value
                updateCustomerNames(prev => ({ ...prev, [selectedScreenId]: val }))
              }}
              placeholder={`Enter customer name (shows on ${currentScreen.code} tile)...`}
              className="flex-1 bg-transparent text-xs sm:text-sm font-bold text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
            />
            {currentCustomerName && (
              <button 
                type="button" 
                onClick={() => updateCustomerNames(prev => ({ ...prev, [selectedScreenId]: "" }))}
                className="text-muted-foreground hover:text-foreground text-xs px-1.5 py-0.5 rounded-md hover:bg-foreground/10 transition-colors"
                title="Clear Customer Name"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {cart.length > 0 && (
            <div className="max-h-56 overflow-y-auto mb-3 space-y-1 pr-1 custom-scrollbar-premium">
              {cart.map(item => (
                <div key={item.menuItemId} className="flex justify-between items-center text-sm bg-foreground/5 p-1.5 rounded-md group">
                  <span className="font-bold flex-1 truncate pr-2"><span className="text-muted-foreground mr-1">{item.quantity}x</span>{item.menuItem.name}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const p = window.prompt(`Modify temporary unit price for ${item.menuItem.name}:`, item.price.toString())
                        if (p !== null) {
                          const parsed = parseFloat(p)
                          if (!isNaN(parsed) && parsed >= 0) {
                            handleUpdateItemPrice(item.menuItemId, parsed)
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1 font-black hover:text-amber-400 group/edit p-0.5 rounded transition-colors"
                      title="Click to modify price temporarily"
                    >
                      <span>₹{item.price * item.quantity}</span>
                      <Pencil className="w-2.5 h-2.5 opacity-40 group-hover/edit:opacity-100" />
                    </button>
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
                <div className="flex items-center gap-2">
                  <span className="font-black text-lg">{currentScreen.code}</span>
                  <span className="text-xs font-bold text-muted-foreground bg-foreground/10 px-2 py-0.5 rounded-md">{currentScreen.name}</span>
                </div>
                <div className="text-muted-foreground text-xs mt-0.5 font-medium flex items-center gap-2">
                  <span>{cart.reduce((sum, i) => sum + i.quantity, 0)} items</span>
                  <span>•</span>
                  <span className="truncate max-w-[150px] font-bold text-foreground">
                    {currentCustomerName.trim() || getRunningCustomerForScreen(currentScreen) || "Walk-in"}
                  </span>
                </div>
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
