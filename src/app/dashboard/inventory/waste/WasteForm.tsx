"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import { Trash2, Loader2, AlertCircle, CheckCircle2 } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ItemSearchableSelect } from "@/components/inventory/ItemSearchableSelect"
import { logWaste } from "./actions"
import { toast } from "sonner"

interface Item {
  id: string
  name: string
  category?: string
  unit: string
  piecesPerBox?: number | null
}

interface Vendor {
  id: string
  name: string
}

interface Outlet {
  id: string
  name: string
  Stock: {
    itemId: string
    quantity: number
    Item: Item
  }[]
}

export function WasteForm({ items, vendors, outlets }: { items: Item[], vendors: Vendor[], outlets: Outlet[] }) {
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ error?: string; success?: boolean } | null>(null)
  
  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [selectedItem, setSelectedItem] = useState<Item | null>(null)
  const [unitType, setUnitType] = useState<string>("pieces")
  const [selectedOutletId, setSelectedOutletId] = useState<string>("global") // "global" or outletId

  useEffect(() => {
    if (!selectedCategory && items.length > 0) {
      setSelectedCategory("All Categories")
    }
  }, [items, selectedCategory])

  const sortedCategories = useMemo(() => {
    const currentItems = selectedOutletId === "global" 
      ? items 
      : outlets.find(o => o.id === selectedOutletId)?.Stock.map(s => s.Item) || []
    const cats = Array.from(new Set(currentItems.map(i => i.category || 'Uncategorized')))
    return cats.sort((a,b) => a.localeCompare(b))
  }, [items, outlets, selectedOutletId])

  const filteredItems = useMemo(() => {
    const currentItems = selectedOutletId === "global" 
      ? items 
      : outlets.find(o => o.id === selectedOutletId)?.Stock.map(s => s.Item) || []
    if (selectedCategory === "All Categories" || !selectedCategory) return currentItems;
    return currentItems.filter(item => (item.category || "Uncategorized") === selectedCategory)
  }, [items, outlets, selectedCategory, selectedOutletId])

  const submittingRef = useRef(false)
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID())

  async function handleSubmit(formData: FormData) {
    if (submittingRef.current) return
    submittingRef.current = true
    setLoading(true)
    setStatus(null)
    
    try {
      formData.set("idempotencyKey", idempotencyKeyRef.current)
      const result = await logWaste(formData)
      if (result?.error) {
        setStatus({ error: result.error })
        toast.error(result.error)
      } else {
        setStatus({ success: true })
        toast.success("Waste logged successfully!", {
          description: `Recorded waste for ${selectedItem?.name || "Product"}.`,
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />
        })
        idempotencyKeyRef.current = crypto.randomUUID()
        setSelectedItem(null)
        setTimeout(() => setStatus(null), 6000)
        const form = document.getElementById("waste-form") as HTMLFormElement
        form?.reset()
      }
    } catch (err) {
      setStatus({ error: "A network error occurred. Please check your connection." })
      toast.error("Network error. You can safely retry.")
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <div className="relative bg-card border border-border rounded-2xl shadow-xs overflow-hidden self-start">
      {loading && (
        <div className="absolute inset-0 z-30 bg-background/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-lg">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <p className="text-sm font-bold text-foreground">Logging Waste...</p>
          <p className="text-xs text-muted-foreground">Updating stock &amp; vendor claim, please wait</p>
        </div>
      )}
      <div className="px-5 py-4 bg-gradient-to-r from-rose-600 to-red-600 text-white flex items-center gap-3">
        <div className="h-9 w-9 bg-white/15 border border-white/25 rounded-xl flex items-center justify-center shrink-0">
          <Trash2 className="w-4 h-4 text-white" />
        </div>
        <div>
          <h3 className="text-base font-bold tracking-tight">Log Waste / Damage</h3>
          <p className="text-xs text-rose-100">Record spoiled stock &amp; vendor claims</p>
        </div>
      </div>

      <form id="waste-form" action={handleSubmit} className="p-5 space-y-4">
        {status?.error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl flex items-center gap-2.5 text-rose-700 dark:text-rose-400 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p>{status.error}</p>
          </div>
        )}

        {status?.success && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-xl flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <p>Waste logged and stock updated successfully!</p>
          </div>
        )}

        {status?.success && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <p>Waste logged successfully!</p>
          </div>
        )}

        {/* Section 1: Location & Item */}
        <div className="p-4 rounded-xl border border-rose-200/70 dark:border-rose-500/20 bg-rose-50/35 dark:bg-rose-500/5 space-y-3">
          <p className="text-xs font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-rose-600 text-white text-[11px] font-bold inline-flex items-center justify-center">1</span>
            Location &amp; Item
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="stockLocation" className="text-xs font-medium text-muted-foreground">
                Stock Location
              </Label>
              <select
                id="stockLocation"
                name="outletId"
                value={selectedOutletId}
                onChange={(e) => {
                  setSelectedOutletId(e.target.value)
                  setSelectedItem(null)
                  setSelectedCategory("All Categories")
                }}
                className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                <option value="global">Global Catalog Stock</option>
                {outlets.map(o => (
                  <option key={o.id} value={o.id}>{o.name} Stock</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="categoryFilter" className="text-xs font-medium text-muted-foreground">
                Category
              </Label>
              <select
                id="categoryFilter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                <option value="All Categories">All Categories</option>
                {sortedCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="itemId" className="text-xs font-medium text-muted-foreground">
              Item Name
            </Label>
            <ItemSearchableSelect
              key={selectedCategory}
              items={filteredItems}
              name="itemId"
              placeholder={filteredItems.length === 0 ? "No items in category..." : "Type product name..."}
              onSelect={(item) => setSelectedItem(item)}
            />

            {selectedItem && selectedItem.piecesPerBox && (
              <div className="mt-2 p-2.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 flex items-center justify-between text-xs">
                <span className="font-medium text-blue-800 dark:text-blue-200">Box Conversion</span>
                <span className="font-bold text-blue-700 dark:text-blue-300">
                  {selectedItem.piecesPerBox} pcs / {selectedItem.unit}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Quantity & Vendor Claim */}
        <div className="p-4 rounded-xl border border-amber-200/70 dark:border-amber-500/20 bg-amber-50/35 dark:bg-amber-500/5 space-y-3">
          <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-amber-600 text-white text-[11px] font-bold inline-flex items-center justify-center">2</span>
            Quantity &amp; Vendor Claim
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="quantity" className="text-xs font-medium text-muted-foreground">
                Discard Quantity
              </Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                required
                className="h-10 bg-card border-border text-foreground rounded-lg font-mono font-semibold"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="unitType" className="text-xs font-medium text-muted-foreground">
                Unit Type
              </Label>
              <select
                id="unitType"
                name="unitType"
                required
                value={unitType}
                onChange={(e) => setUnitType(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              >
                <option value="pieces">Pieces ({selectedItem?.unit || 'pcs'})</option>
                <option value="box" disabled={!selectedItem?.piecesPerBox}>Boxes (Box)</option>
                <option value="packet" disabled={!selectedItem?.piecesPerBox}>Packets (Packet)</option>
                <option value="plate" disabled={!selectedItem?.piecesPerBox}>Plates (Plate)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="vendorId" className="text-xs font-medium text-muted-foreground">
              Vendor Claim (Optional)
            </Label>
            <select
              id="vendorId"
              name="vendorId"
              className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            >
              <option value="">No Vendor (Internal Loss)</option>
              {vendors.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="notes" className="text-xs font-medium text-muted-foreground">
              Reason for Waste
            </Label>
            <Input
              id="notes"
              name="notes"
              placeholder="e.g. Broken packages, expired..."
              required
              className="h-10 bg-card border-border text-foreground rounded-lg"
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Logging Waste...
            </span>
          ) : (
            "Confirm Log Waste"
          )}
        </Button>
      </form>
    </div>
  )
}
