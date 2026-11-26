"use client"

import React, { createContext, useContext, useState, useTransition, useCallback } from "react"
import { addTabItem, removeTabItem, updateTabItemQuantity, updateTabItemPrice } from "./actions"

type CartItem = any // Using any to match existing schema type for now

interface PosContextType {
  cartItems: CartItem[]
  setCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>
  addItem: (menuItem: any, price: number, forcedQuantity?: number, isBox?: boolean) => void
  removeItem: (tabItemId: string, priceDesc: number) => void
  updateQuantity: (tabItemId: string, newQuantity: number, pricePerUnit: number) => void
  updatePrice: (tabItemId: string, newPrice: number) => void
  subtotal: number
  cgstAmount: number
  sgstAmount: number
  effCgstPct: string
  effSgstPct: string
  totalAmount: number
  isPending: boolean
}

const PosContext = createContext<PosContextType | undefined>(undefined)

export function PosProvider({ children, initialItems, tabId }: { children: React.ReactNode, initialItems: CartItem[], tabId: string }) {
  const [cartItems, setCartItems] = useState<CartItem[]>(initialItems)
  const [isPending, startTransition] = useTransition()

  // Calculate totals derived from state
  const subtotal = cartItems.reduce((acc, item) => acc + (item.quantity * item.priceAtTime), 0)
  let cgstAmount = 0
  let sgstAmount = 0
  let cgstSubtotal = 0
  let sgstSubtotal = 0
  let cgstWeighted = 0
  let sgstWeighted = 0
  cartItems.forEach(item => {
    const hasGst = item.hasGst || item.MenuItem?.hasGst
    const cr = hasGst ? (item.cgstRate ?? item.MenuItem?.cgstRate ?? 2.5) : 0
    const sr = hasGst ? (item.sgstRate ?? item.MenuItem?.sgstRate ?? 2.5) : 0
    const lineTotal = item.quantity * item.priceAtTime
    if (hasGst) {
      cgstAmount += lineTotal * (cr / 100)
      sgstAmount += lineTotal * (sr / 100)
      cgstSubtotal += lineTotal
      sgstSubtotal += lineTotal
      cgstWeighted += lineTotal * cr
      sgstWeighted += lineTotal * sr
    }
  })
  const effCgstPct = cgstSubtotal > 0 ? (cgstWeighted / cgstSubtotal).toFixed(1) : '2.5'
  const effSgstPct = sgstSubtotal > 0 ? (sgstWeighted / sgstSubtotal).toFixed(1) : '2.5'
  const totalAmount = subtotal + cgstAmount + sgstAmount

  const addItem = useCallback((menuItem: any, price: number, forcedQuantity: number = 1, isBox: boolean = false) => {
    const hasGst = Boolean(menuItem.hasGst)
    const cgstRate = hasGst ? (menuItem.cgstRate ?? 2.5) : 0
    const sgstRate = hasGst ? (menuItem.sgstRate ?? 2.5) : 0

    // Optimistically update UI
    setCartItems(prev => {
      const existing = prev.find(i => i.menuItemId === menuItem.id && i.isBox === isBox && i.priceAtTime === price)
      if (existing) {
        return prev.map(i => i.id === existing.id ? { ...i, quantity: i.quantity + forcedQuantity } : i)
      } else {
        return [{
          id: `temp-${Date.now()}`, // temp ID
          tabId,
          menuItemId: menuItem.id,
          quantity: forcedQuantity,
          priceAtTime: price,
          isPaid: false,
          isBox,
          hasGst,
          cgstRate,
          sgstRate,
          MenuItem: menuItem // nest for display
        }, ...prev]
      }
    })

    // Background sync
    startTransition(async () => {
      try {
        const result = await addTabItem(tabId, menuItem.id, price, forcedQuantity, isBox)
        // Sync real DB ID back
        if (result && result.id) {
           setCartItems(prev => prev.map(i => i.menuItemId === menuItem.id && i.isBox === isBox ? { ...i, id: result.id, hasGst: result.hasGst, cgstRate: result.cgstRate, sgstRate: result.sgstRate } : i))
        }
      } catch (err) {
        console.error("Failed to add item to DB:", err)
      }
    })
  }, [tabId])

  const removeItem = useCallback((tabItemId: string, priceDesc: number) => {
    setCartItems(prev => prev.filter(i => i.id !== tabItemId))
    startTransition(async () => {
      if (!tabItemId.startsWith("temp-")) {
        await removeTabItem(tabItemId, tabId, priceDesc)
      }
    })
  }, [tabId])

  const updateQuantity = useCallback((tabItemId: string, newQuantity: number, pricePerUnit: number) => {
    setCartItems(prev => prev.map(i => i.id === tabItemId ? { ...i, quantity: newQuantity } : i))
    startTransition(async () => {
      if (!tabItemId.startsWith("temp-")) {
        await updateTabItemQuantity(tabItemId, tabId, newQuantity, pricePerUnit)
      }
    })
  }, [tabId])

  const updatePrice = useCallback((tabItemId: string, newPrice: number) => {
    setCartItems(prev => prev.map(i => i.id === tabItemId ? { ...i, priceAtTime: newPrice } : i))
    startTransition(async () => {
      if (!tabItemId.startsWith("temp-")) {
        await updateTabItemPrice(tabItemId, tabId, newPrice)
      }
    })
  }, [tabId])

  return (
    <PosContext.Provider value={{ cartItems, setCartItems, addItem, removeItem, updateQuantity, updatePrice, subtotal, cgstAmount, sgstAmount, effCgstPct, effSgstPct, totalAmount, isPending }}>
      {children}
    </PosContext.Provider>
  )
}

export function usePos() {
  const context = useContext(PosContext)
  if (context === undefined) {
    throw new Error("usePos must be used within a PosProvider")
  }
  return context
}
