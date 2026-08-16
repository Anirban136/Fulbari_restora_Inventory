"use client"

import React, { createContext, useContext, useState, useTransition, useCallback } from "react"
import { addTabItem, removeTabItem, updateTabItemQuantity } from "./actions"

type CartItem = any // Using any to match existing schema type for now

interface PosContextType {
  cartItems: CartItem[]
  setCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>
  addItem: (menuItem: any, price: number, forcedQuantity?: number, isBox?: boolean) => void
  removeItem: (tabItemId: string, priceDesc: number) => void
  updateQuantity: (tabItemId: string, newQuantity: number, pricePerUnit: number) => void
  totalAmount: number
  isPending: boolean
}

const PosContext = createContext<PosContextType | undefined>(undefined)

export function PosProvider({ children, initialItems, tabId }: { children: React.ReactNode, initialItems: CartItem[], tabId: string }) {
  const [cartItems, setCartItems] = useState<CartItem[]>(initialItems)
  const [isPending, startTransition] = useTransition()

  // Calculate total derived from state
  const totalAmount = cartItems.reduce((acc, item) => acc + (item.quantity * item.priceAtTime), 0)

  const addItem = useCallback((menuItem: any, price: number, forcedQuantity: number = 1, isBox: boolean = false) => {
    // Optimistically update UI
    setCartItems(prev => {
      const existing = prev.find(i => i.menuItemId === menuItem.id && i.isBox === isBox)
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
           setCartItems(prev => prev.map(i => i.menuItemId === menuItem.id && i.isBox === isBox ? { ...i, id: result.id } : i))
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

  return (
    <PosContext.Provider value={{ cartItems, setCartItems, addItem, removeItem, updateQuantity, totalAmount, isPending }}>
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
