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
  PieChart,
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
  const [totalQtyInput, setTotalQtyInput] = useState<string>("")
  const [unitCostInput, setUnitCostInput] = useState<string>("")
  const [costMode, setCostMode] = useState<"NONE" | "SINGLE" | "SPLIT">("NONE")
  const [singleHubId, setSingleHubId] = useState<string>("")
  const [splitQtys, setSplitQtys] = useState<Record<string, string>>({})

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

    const totalQty = parseFloat((formData.get("quantity") as string) || totalQtyInput || "0")
    let costAllocations: Array<{ outletId: string; quantity: number }> = []

    if (costMode === "SINGLE") {
      if (!singleHubId) {
        toast.error("Please select a Cost Hub or switch to Unassigned.")
        return
      }
      if (totalQty > 0) {
        costAllocations = [{ outletId: singleHubId, quantity: totalQty }]
      }
    } else if (costMode === "SPLIT") {
      costAllocations = outlets
        .map((o) => ({
          outletId: o.id,
          quantity: parseFloat(splitQtys[o.id] || "0") || 0,
        }))
        .filter((a) => a.quantity > 0)

      if (costAllocations.length === 0) {
        toast.error("Enter quantities for at least one Cost Hub in Split mode.")
        return
      }
      const splitSum = costAllocations.reduce((sum, a) => sum + a.quantity, 0)
      if (Math.abs(splitSum - totalQty) > 0.01) {
        toast.error(
          `Split total (${splitSum}) must equal Total Quantity (${totalQty}).`
        )
        return
      }
    }

    submittingRef.current = true
    setLoading(true)
    setStatus(null)
    try {
      formData.set("idempotencyKey", idempotencyKeyRef.current)
      formData.set(
        "costAllocations",
        costAllocations.length > 0 ? JSON.stringify(costAllocations) : ""
      )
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
        setTotalQtyInput("")
        setUnitCostInput("")
        setCostMode("NONE")
        setSingleHubId("")
        setSplitQtys({})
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
    <div className="max-w-3xl bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
      <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight">
              Single Entry Stock Intake
            </h3>
            <p className="text-xs text-emerald-100">
              Follow steps 1–5 to log a delivery &amp; allocate Cost Hub
            </p>
          </div>
        </div>
        {(parseFloat(totalQtyInput || "0") > 0 && parseFloat(unitCostInput || "0") > 0) && (
          <div className="hidden sm:block text-right bg-white/15 border border-white/20 rounded-xl px-3 py-1.5">
            <p className="text-[10px] uppercase tracking-wider text-emerald-100 font-semibold">Est. Bill</p>
            <p className="text-sm font-bold tabular-nums">
              ₹{(parseFloat(totalQtyInput) * parseFloat(unitCostInput)).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </p>
          </div>
        )}
      </div>

      <form id="stock-in-form" action={handleSubmit} className="p-5 sm:p-6 space-y-5">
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
        <div className="p-4 rounded-xl border border-blue-200/80 dark:border-blue-500/20 bg-blue-50/40 dark:bg-blue-500/5 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <Label className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold inline-flex items-center justify-center">1</span>
              Product Selection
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
        <div className="p-4 rounded-xl border border-amber-200/80 dark:border-amber-500/20 bg-amber-50/40 dark:bg-amber-500/5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-600 text-white text-[11px] font-bold inline-flex items-center justify-center">2</span>
              Vendor &amp; Bill Reference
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
        <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-500/5 space-y-3.5">
          <Label className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center">3</span>
            Quantity &amp; Unit Buy Price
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
                value={totalQtyInput}
                onChange={(e) => setTotalQtyInput(e.target.value)}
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
                  value={unitCostInput}
                  onChange={(e) => setUnitCostInput(e.target.value)}
                  className="h-10 pl-9 bg-card border-border rounded-lg font-mono font-semibold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Cost Hub Expense Segregation */}
        <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-500/5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <Label className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold inline-flex items-center justify-center">4</span>
              Cost Hub Allocation (Expense Tracking)
            </Label>
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5 text-xs">
              {(
                [
                  { id: "NONE", label: "Unassigned" },
                  { id: "SINGLE", label: "Single Hub" },
                  { id: "SPLIT", label: "Split Hubs" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCostMode(m.id)}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    costMode === m.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {costMode === "NONE" && (
            <p className="text-xs text-muted-foreground">
              Optional: Select <strong>Single Hub</strong> or <strong>Split Hubs</strong> to record this purchase expense under Restaurant, Cafe Hub, or Chai Hub.
            </p>
          )}

          {costMode === "SINGLE" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {outlets.map((o) => {
                const qtyNum = parseFloat(totalQtyInput || "0") || 0
                const costNum = parseFloat(unitCostInput || "0") || 0
                const estTotal = qtyNum * costNum
                const isSelected = singleHubId === o.id
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSingleHubId(o.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                        : "border-border bg-card hover:bg-muted/40"
                    }`}
                  >
                    <p className="text-sm font-semibold text-foreground">{o.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {qtyNum > 0
                        ? `${qtyNum} ${unitType} · ₹${estTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                        : "100% of this purchase"}
                    </p>
                  </button>
                )
              })}
            </div>
          )}

          {costMode === "SPLIT" && (() => {
            const totalQty = parseFloat(totalQtyInput || "0") || 0
            const unitCostNum = parseFloat(unitCostInput || "0") || 0
            const allocatedSum = outlets.reduce(
              (s, o) => s + (parseFloat(splitQtys[o.id] || "0") || 0),
              0
            )
            const remaining = totalQty - allocatedSum
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {outlets.map((o) => {
                    const q = parseFloat(splitQtys[o.id] || "0") || 0
                    const shareCost = q * unitCostNum
                    return (
                      <div
                        key={o.id}
                        className="p-3 rounded-xl border border-border bg-card space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-foreground">
                            {o.name}
                          </span>
                          {shareCost > 0 && (
                            <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
                              ₹{shareCost.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                            </span>
                          )}
                        </div>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder={`Qty (${unitType})`}
                          value={splitQtys[o.id] || ""}
                          onChange={(e) =>
                            setSplitQtys((prev) => ({
                              ...prev,
                              [o.id]: e.target.value,
                            }))
                          }
                          className="h-9 font-mono text-sm"
                        />
                      </div>
                    )
                  })}
                </div>
                <div className="flex items-center justify-between text-xs px-1">
                  <span className="text-muted-foreground">
                    Allocated: <strong className="text-foreground">{allocatedSum}</strong> / {totalQty || 0} {unitType}
                  </span>
                  <span
                    className={
                      Math.abs(remaining) <= 0.01 && totalQty > 0
                        ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                        : "text-amber-600 dark:text-amber-400 font-semibold"
                    }
                  >
                    {totalQty <= 0
                      ? "Enter Total Quantity above"
                      : Math.abs(remaining) <= 0.01
                      ? "Split balanced"
                      : remaining > 0
                      ? `${remaining.toFixed(2)} remaining`
                      : `Over by ${Math.abs(remaining).toFixed(2)}`}
                  </span>
                </div>
              </div>
            )
          })()}
        </div>

        {/* Step 5: Auto Dispatch & Remarks */}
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
