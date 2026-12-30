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
  Store,
  Coffee,
  CupSoda,
  Split,
  Ban,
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
        setTimeout(() => setStatus(null), 6000)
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
    <div className="relative w-full bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
      {loading && (
        <div className="absolute inset-0 z-30 bg-background/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#6D28D9] text-white flex items-center justify-center shadow-lg">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <p className="text-sm font-bold text-foreground">Submitting Stock In...</p>
          <p className="text-xs text-muted-foreground">Updating warehouse &amp; Cost Hub, please wait</p>
        </div>
      )}
      <div className="px-6 py-4 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight">
              Single Entry Stock Intake
            </h3>
            <p className="text-xs text-violet-100">
              Fill item &amp; buy price on the left, then assign or split the expense in Cost Hub on the right
            </p>
          </div>
        </div>
        {(parseFloat(totalQtyInput || "0") > 0 && parseFloat(unitCostInput || "0") > 0) && (
          <div className="text-right bg-white/15 border border-white/25 rounded-xl px-4 py-2">
            <p className="text-[10px] uppercase tracking-wider text-violet-100 font-semibold">Estimated Total Bill</p>
            <p className="text-lg font-bold tabular-nums">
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

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Product, Vendor, Quantity & Dispatch */}
          <div className="xl:col-span-7 space-y-5">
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

            {/* Step 4: Cost Hub Expense Segregation (Right Column) */}
          </div>

          {/* RIGHT COLUMN: Prominent Cost Hub Allocation + Summary & Submit */}
          <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-20">
            <div className="p-5 rounded-2xl border-2 border-violet-200 dark:border-violet-500/30 bg-gradient-to-b from-violet-50/70 to-white dark:from-violet-500/10 dark:to-card space-y-4 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Label className="text-sm font-bold text-violet-950 dark:text-violet-100 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-xs font-bold inline-flex items-center justify-center">4</span>
                    Cost Hub Allocation
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Choose which outlet pays for this stock-in expense
                  </p>
                </div>
                <PieChart className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
              </div>

              {/* Large Clear Mode Cards */}
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: "NONE", label: "Unassigned", sub: "General store", icon: Ban },
                    { id: "SINGLE", label: "Single Hub", sub: "100% to 1 hub", icon: Store },
                    { id: "SPLIT", label: "Split Hubs", sub: "Divide qty", icon: Split },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon
                  const active = costMode === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCostMode(m.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? "bg-violet-600 border-violet-600 text-white shadow-md shadow-violet-500/25"
                          : "bg-card border-border text-foreground hover:border-violet-300 hover:bg-violet-50/50 dark:hover:bg-violet-500/10"
                      }`}
                    >
                      <Icon className={`w-4 h-4 mb-1.5 ${active ? "text-white" : "text-violet-600 dark:text-violet-400"}`} />
                      <p className="text-xs font-bold leading-tight">{m.label}</p>
                      <p className={`text-[10px] mt-0.5 ${active ? "text-violet-100" : "text-muted-foreground"}`}>
                        {m.sub}
                      </p>
                    </button>
                  )
                })}
              </div>

              {costMode === "NONE" && (
                <div className="p-3.5 rounded-xl bg-muted/50 border border-border text-xs text-muted-foreground leading-relaxed">
                  Currently <strong>Unassigned</strong>. Click <strong>Single Hub</strong> if this entire purchase is for one outlet, or <strong>Split Hubs</strong> to divide it (e.g. 20 kg Restaurant + 10 kg Cafe).
                </div>
              )}

              {costMode === "SINGLE" && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-foreground">
                    Tap the hub for this expense:
                  </p>
                  <div className="space-y-2">
                    {outlets.map((o) => {
                      const qtyNum = parseFloat(totalQtyInput || "0") || 0
                      const costNum = parseFloat(unitCostInput || "0") || 0
                      const estTotal = qtyNum * costNum
                      const isSelected = singleHubId === o.id
                      const upper = `${o.name}`.toUpperCase()
                      const HubIcon = upper.includes("CHAI")
                        ? CupSoda
                        : upper.includes("CAFE")
                        ? Coffee
                        : Store

                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setSingleHubId(o.id)}
                          className={`w-full p-3.5 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                            isSelected
                              ? "border-violet-600 bg-violet-600/10 dark:bg-violet-500/20 shadow-xs"
                              : "border-border bg-card hover:border-violet-300"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? "bg-violet-600 text-white"
                                  : "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                              }`}
                            >
                              <HubIcon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-foreground">{o.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {qtyNum > 0
                                  ? `${qtyNum} ${unitType} allocated`
                                  : "100% of this purchase"}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                              ₹{estTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                            </p>
                            {isSelected && (
                              <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">
                                Selected
                              </span>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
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
                const pct = totalQty > 0 ? Math.min(100, Math.round((allocatedSum / totalQty) * 100)) : 0
                return (
                  <div className="space-y-3">
                    <div className="space-y-2.5">
                      {outlets.map((o) => {
                        const q = parseFloat(splitQtys[o.id] || "0") || 0
                        const shareCost = q * unitCostNum
                        return (
                          <div
                            key={o.id}
                            className="p-3 rounded-xl border border-border bg-card flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-foreground truncate">
                                {o.name}
                              </p>
                              <p className="text-xs font-semibold text-violet-600 dark:text-violet-400 tabular-nums">
                                ₹{shareCost.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div className="w-36 shrink-0">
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
                                className="h-10 font-mono text-sm font-semibold text-right"
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* Visual Progress & Balance */}
                    <div className="p-3 rounded-xl bg-card border border-border space-y-2">
                      <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            Math.abs(remaining) <= 0.01 && totalQty > 0
                              ? "bg-emerald-500"
                              : remaining < 0
                              ? "bg-rose-500"
                              : "bg-violet-600"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Allocated: <strong className="text-foreground">{allocatedSum}</strong> / {totalQty || 0} {unitType}
                        </span>
                        <span
                          className={
                            Math.abs(remaining) <= 0.01 && totalQty > 0
                              ? "text-emerald-600 dark:text-emerald-400 font-bold"
                              : remaining < 0
                              ? "text-rose-600 dark:text-rose-400 font-bold"
                              : "text-amber-600 dark:text-amber-400 font-bold"
                          }
                        >
                          {totalQty <= 0
                            ? "Enter Total Qty first"
                            : Math.abs(remaining) <= 0.01
                            ? "Balanced!"
                            : remaining > 0
                            ? `${remaining.toFixed(2)} left`
                            : `Over by ${Math.abs(remaining).toFixed(2)}`}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Step 5: Direct Dispatch & Remarks (moved cleanly above submit on right or kept in left?) */}
          </div>
        </div>

        {/* Step 5: Auto Dispatch & Remarks */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-border bg-slate-50/60 dark:bg-muted/20 space-y-3">
          <Label className="text-xs font-bold text-foreground flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-slate-700 text-white text-[11px] font-bold inline-flex items-center justify-center">5</span>
            Direct Dispatch &amp; Delivery Remarks (Optional)
          </Label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <ArrowRight className="w-3.5 h-3.5" /> Direct Dispatch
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
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-12 text-base font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl shadow-md shadow-emerald-500/20"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Submitting Stock In...
            </span>
          ) : status?.success ? (
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Submitted Successfully!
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
