"use client"

import { useActionState, useState, useMemo, useEffect } from "react"
import { dispatchStock } from "./actions"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ArrowLeftRight, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react"
import { ItemSearchableSelect } from "@/components/inventory/ItemSearchableSelect"
import { toast } from "sonner"

type Item = {
  id: string
  name: string
  category: string
  currentStock: number
  unit: string
  piecesPerBox?: number | null
}

type Outlet = {
  id: string
  name: string
}

const initialState = { error: undefined as string | undefined }

export function DispatchForm({ items, outlets }: { items: Item[]; outlets: Outlet[] }) {
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => crypto.randomUUID())

  const [state, formAction, isPending] = useActionState(
    async (_prev: typeof initialState, formData: FormData) => {
      formData.set("idempotencyKey", idempotencyKey)
      const result = await dispatchStock(formData)
      if (result?.error) {
        toast.error(result.error)
      } else {
        toast.success("Dispatch approved successfully!", {
          description: `Shipment for ${selectedItem?.name || "Product"} is now in transit.`,
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />
        })
        setIdempotencyKey(crypto.randomUUID())
      }
      return { error: result.error }
    },
    initialState
  )

  const isSuccess = !state.error && state !== initialState
  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [selectedItem, setSelectedItem] = useState<Item | null>(null)

  // Only reset if it is a brand new loaded list to avoid unneeded renders
  useEffect(() => {
    if (!selectedCategory && items.length > 0) {
      setSelectedCategory("All Categories")
    }
  }, [items, selectedCategory])

  const sortedCategories = useMemo(() => {
    const cats = Array.from(new Set(items.map(i => i.category || 'Uncategorized')))
    return cats.sort((a,b) => a.localeCompare(b))
  }, [items])

  const filteredItems = useMemo(() => {
    if (selectedCategory === "All Categories" || !selectedCategory) return items;
    return items.filter(item => (item.category || "Uncategorized") === selectedCategory)
  }, [items, selectedCategory])

  return (
    <div className="relative max-w-2xl bg-card border border-border rounded-2xl shadow-xs overflow-hidden self-start">
      {isPending && (
        <div className="absolute inset-0 z-30 bg-background/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <p className="text-sm font-bold text-foreground">Submitting Dispatch...</p>
          <p className="text-xs text-muted-foreground">Transferring stock to outlet, please wait</p>
        </div>
      )}
      <div className="px-5 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center gap-3">
        <div className="h-9 w-9 bg-white/15 border border-white/25 rounded-xl flex items-center justify-center shrink-0">
          <ArrowLeftRight className="w-4 h-4 text-white" />
        </div>
        <div>
          <h3 className="text-base font-bold tracking-tight">Send Shipment</h3>
          <p className="text-xs text-blue-100">Transfer stock from Central Store to an outlet</p>
        </div>
      </div>

      <form action={formAction} className="p-5 space-y-4">
        <div className="p-4 rounded-xl border border-blue-200/70 dark:border-blue-500/20 bg-blue-50/35 dark:bg-blue-500/5 space-y-3">
          <p className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold inline-flex items-center justify-center">1</span>
            Select Item
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="categoryFilter" className="text-xs font-medium text-muted-foreground">
                Category
              </Label>
              <select
                id="categoryFilter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="All Categories">All Categories</option>
                {sortedCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="outletId" className="text-xs font-medium text-muted-foreground">
                Destination Outlet
              </Label>
              <select
                name="outletId"
                id="outletId"
                required
                defaultValue=""
                className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="" disabled>
                  Select an outlet...
                </option>
                {outlets.map((outlet) => (
                  <option key={outlet.id} value={outlet.id}>
                    {outlet.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="itemId" className="text-xs font-medium text-muted-foreground">
              Product
            </Label>
            <ItemSearchableSelect
              key={selectedCategory}
              items={filteredItems}
              name="itemId"
              placeholder={filteredItems.length === 0 ? "No items in category..." : "Search item to dispatch..."}
              showStock={true}
              onSelect={(item) => setSelectedItem(item as Item)}
            />

            {selectedItem && selectedItem.piecesPerBox && (
              <div className="mt-2 p-2.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 flex items-center justify-between text-xs">
                <span className="font-medium text-blue-800 dark:text-blue-200">Container Configuration</span>
                <span className="font-bold text-blue-700 dark:text-blue-300">
                  {selectedItem.piecesPerBox} pcs / {selectedItem.unit.toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-emerald-200/70 dark:border-emerald-500/20 bg-emerald-50/35 dark:bg-emerald-500/5 space-y-3">
          <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center">2</span>
            Quantity to Dispatch
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="quantity" className="text-xs font-medium text-muted-foreground">
                Quantity
              </Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 10"
                required
                className="h-10 bg-card border-border text-foreground rounded-lg font-mono font-semibold"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="unitType" className="text-xs font-medium text-muted-foreground">Unit Type</Label>
            <select
              id="unitType"
              name="unitType"
              required
              className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="pieces">Pieces ({selectedItem?.unit || 'pcs'})</option>
              {selectedItem?.piecesPerBox && (
                <>
                  <option value="box">Boxes (Box)</option>
                  <option value="packet">Packets (Packet)</option>
                  <option value="plate">Plates (Plate)</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Error Message */}
        {state.error && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-400 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{state.error}</span>
          </div>
        )}

        {/* Success Message */}
        {isSuccess && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Dispatch approved successfully!
          </div>
        )}

        <Button
          type="submit"
          disabled={isPending}
          className="w-full h-11 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs disabled:opacity-60"
        >
          {isPending ? (
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Submitting Dispatch...
            </span>
          ) : isSuccess ? (
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Dispatch Submitted!
            </span>
          ) : (
            "Approve Dispatch"
          )}
        </Button>
      </form>

      {items.length === 0 && (
        <div className="mx-5 mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-400 text-xs text-center font-medium">
          Cannot dispatch. Central catalog has zero stock available.
        </div>
      )}
    </div>
  )
}
