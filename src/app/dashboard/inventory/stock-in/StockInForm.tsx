"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import {
  Truck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Layers,
  IndianRupee,
  Info,
  ChevronDown,
  Package,
  ArrowRight,
} from "lucide-react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ItemSearchableSelect } from "@/components/inventory/ItemSearchableSelect"
import { AddVendorDialog } from "../AddVendorDialog"
import { AddItemDialog } from "../AddItemDialog"
import { logStockIn } from "./actions"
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
}

export function StockInForm({
  items,
  vendors,
  outlets,
}: {
  items: Item[]
  vendors: Vendor[]
  outlets: Outlet[]
}) {
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ error?: string; success?: boolean } | null>(
    null
  )

  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [selectedItem, setSelectedItem] = useState<Item | null>(null)
  const [unitType, setUnitType] = useState<string>("pieces")

  useEffect(() => {
    if (!selectedCategory && items.length > 0) {
      setSelectedCategory("All Categories")
    }
  }, [items, selectedCategory])

  const sortedCategories = useMemo(() => {
    const cats = Array.from(
      new Set(items.map((i) => i.category || "Uncategorized"))
    )
    return cats.sort((a, b) => a.localeCompare(b))
  }, [items])

  const filteredItems = useMemo(() => {
    if (selectedCategory === "All Categories" || !selectedCategory) return items
    return items.filter(
      (item) => (item.category || "Uncategorized") === selectedCategory
    )
  }, [items, selectedCategory])

  const submittingRef = useRef(false)
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID())

  async function handleSubmit(formData: FormData) {
    if (submittingRef.current) return
    submittingRef.current = true
    setLoading(true)
    setStatus(null)
    try {
      formData.set("idempotencyKey", idempotencyKeyRef.current)
      const result = await logStockIn(formData)
      if (result?.error) {
        setStatus({ error: result.error })
        toast.error(result.error)
      } else {
        setStatus({ success: true })
        toast.success("Inventory updated!", {
          description: `Logged delivery for ${selectedItem?.name || "Product"}`,
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
        })
        idempotencyKeyRef.current = crypto.randomUUID()
        setSelectedItem(null)
        setTimeout(() => setStatus(null), 3000)
        const form = document.getElementById("stock-in-form") as HTMLFormElement
        form?.reset()
      }
    } catch {
      setStatus({ error: "A network error occurred." })
      toast.error("Network synchronization failed. You can safely retry.")
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-2xs">
      <div className="flex items-center gap-3.5 pb-5 mb-6 border-b border-border">
        <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <Truck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Single Entry Intake
          </h3>
          <p className="text-xs text-muted-foreground">
            Log an incoming warehouse delivery
          </p>
        </div>
      </div>

      <form id="stock-in-form" action={handleSubmit} className="space-y-6">
        {status?.error && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-lg flex items-center gap-3 text-rose-700 dark:text-rose-400 text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{status.error}</span>
          </div>
        )}

        {status?.success && (
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-lg flex items-center gap-3 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Delivery verified and logged!</span>
          </div>
        )}

        {/* Step 1: Product Selection */}
        <div className="p-5 rounded-xl border border-border bg-muted/20 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-2">
              <Layers className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              1. Product Selection
            </Label>
            <AddItemDialog existingCategories={sortedCategories} variant="compact" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Category
              </Label>
              <div className="relative">
                <select
                  id="categoryFilter"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full h-10 pl-3 pr-9 rounded-lg border border-border bg-card text-sm font-medium text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-ring/30"
                >
                  <option value="All Categories">All Categories</option>
                  {sortedCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Product
              </Label>
              <ItemSearchableSelect
                key={selectedCategory}
                items={filteredItems}
                name="itemId"
                placeholder="Type name to find..."
                onSelect={(item) => setSelectedItem(item)}
              />
            </div>
          </div>

          {selectedItem && selectedItem.piecesPerBox && (
            <div className="p-3.5 rounded-lg bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/25 flex items-center justify-between">
              <span className="text-xs font-medium text-violet-800 dark:text-violet-300">
                Multi-unit packing configured
              </span>
              <span className="px-2.5 py-1 rounded-md bg-violet-600 text-white text-xs font-semibold">
                {selectedItem.piecesPerBox} pcs / {selectedItem.unit}
              </span>
            </div>
          )}
        </div>

        {/* Step 2: Vendor & Bill Reference */}
        <div className="p-5 rounded-xl border border-border bg-muted/20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-2">
              <Truck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              2. Vendor &amp; Bill Reference
            </Label>
            <div className="shrink-0">
              <AddVendorDialog />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Vendor
              </Label>
              <div className="relative">
                <select
                  id="vendorId"
                  name="vendorId"
                  className="w-full h-10 pl-3 pr-9 rounded-lg border border-border bg-card text-sm font-medium text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-ring/30"
                >
                  <option value="">No Direct Vendor Assigned</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Bill / Invoice #
              </Label>
              <Input
                id="billNo"
                name="billNo"
                placeholder="e.g. INV-1002"
                className="h-10 bg-card border-border rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Step 3: Quantity & Cost */}
        <div className="p-5 rounded-xl border border-border bg-muted/20 space-y-4">
          <Label className="text-xs font-semibold text-foreground flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            3. Quantity &amp; Unit Cost
          </Label>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Total Quantity
              </Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                required
                className="h-10 bg-card border-border rounded-lg font-mono font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Unit Type
              </Label>
              <div className="relative">
                <select
                  id="unitType"
                  name="unitType"
                  required
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value)}
                  className="w-full h-10 pl-3 pr-9 rounded-lg border border-border bg-card text-sm font-medium text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-ring/30"
                >
                  <option value="pieces">
                    Pieces ({selectedItem?.unit || "pcs"})
                  </option>
                  <option value="box" disabled={!selectedItem?.piecesPerBox}>
                    Boxes (Box)
                  </option>
                  <option value="packet" disabled={!selectedItem?.piecesPerBox}>
                    Packets (Packet)
                  </option>
                  <option value="plate" disabled={!selectedItem?.piecesPerBox}>
                    Plates (Plate)
                  </option>
                </select>
                <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Net Unit Cost (₹)
              </Label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="cost"
                  name="cost"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="h-10 pl-9 bg-card border-border rounded-lg font-mono font-semibold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Auto Dispatch & Remarks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5" /> Direct Dispatch (Optional)
            </Label>
            <div className="relative">
              <select
                id="autoDispatchOutletId"
                name="autoDispatchOutletId"
                className="w-full h-10 pl-3 pr-9 rounded-lg border border-border bg-card text-sm font-medium text-foreground appearance-none focus:outline-none focus:ring-2 focus:ring-ring/30"
              >
                <option value="">Keep in Central Store</option>
                {outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    Dispatch to {o.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" /> Delivery Remarks
            </Label>
            <Input
              id="notes"
              name="notes"
              placeholder="Delivery note, batch code..."
              className="h-10 bg-card border-border rounded-lg"
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Saving...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Confirm &amp; Log Stock In <ArrowRight className="w-4 h-4" />
            </span>
          )}
        </Button>
      </form>
    </div>
  )
}
