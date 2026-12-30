"use client"

import { useState, useRef, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  Package,
  CheckCircle2,
  Search,
  Truck,
  Info,
  Layers,
  ChevronDown,
  LayoutGrid,
  Sparkles,
  Check,
  PieChart,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface CatalogItem {
  id: string
  name: string
  category: string | null
  unit: string | null
  currentStock: number | null
  costPerUnit: number | null
  sellPrice: number | null
  piecesPerBox: number | null
}

interface VendorInfo {
  id: string
  name: string
}

interface ManualRow {
  id: string
  itemName: string
  selectedItemId: string | null
  category: string
  addStock: number | ""
  unitType: string
  multiplier: number | ""
  costPerUnit: number | ""
  sellPrice: number | ""
  vendorName: string
  selectedVendorId: string | null
  billNo: string
  notes: string
  isNew: boolean
  isNewVendor: boolean
  autoDispatchOutletId: string | null
  costHubId: string | null
}

interface ImportResult {
  summary: { totalProcessed: number; successful: number; failed: number }
  results: Array<{
    rowNum: number
    itemName: string
    quantity: number
    unitType: string
    vendor: string
    totalCost: string
    status: string
  }>
  errors: string[]
}

function SearchablePortalDropdown({
  options,
  value,
  onChange,
  placeholder,
  allowNew,
  newLabel,
  icon: Icon,
  accentClass = "border-border",
}: {
  options: string[]
  value: string
  onChange: (val: string, isNew: boolean) => void
  placeholder: string
  allowNew?: boolean
  newLabel?: string
  icon?: any
  accentClass?: string
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 260,
  })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const updateCoords = () => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const menuHeight = 270
    const top =
      spaceBelow >= menuHeight ? rect.bottom + 4 : Math.max(8, rect.top - menuHeight - 4)
    setCoords({
      top,
      left: rect.left,
      width: Math.max(rect.width, 250),
    })
  }

  useEffect(() => {
    if (!open) return
    updateCoords()
    const handleOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    const handleScroll = () => updateCoords()
    document.addEventListener("mousedown", handleOutside)
    window.addEventListener("scroll", handleScroll, true)
    window.addEventListener("resize", handleScroll)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      window.removeEventListener("scroll", handleScroll, true)
      window.removeEventListener("resize", handleScroll)
    }
  }, [open])

  const trimmed = search.trim()
  const filtered = options.filter((o) =>
    o.toLowerCase().includes(trimmed.toLowerCase())
  )
  const exactMatch = options.some(
    (o) => o.toLowerCase() === trimmed.toLowerCase()
  )

  const handleSelect = (val: string, isNew: boolean) => {
    onChange(val, isNew)
    setSearch("")
    setOpen(false)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setSearch("")
          setOpen((v) => !v)
        }}
        className={cn(
          "flex items-center h-10 w-full rounded-lg border bg-background px-3 text-sm cursor-pointer transition-all text-left",
          accentClass,
          open && "ring-2 ring-violet-500/40 border-violet-500"
        )}
      >
        {Icon && (
          <Icon className="w-4 h-4 mr-2 text-muted-foreground shrink-0" />
        )}
        <span
          className={cn(
            "flex-1 truncate",
            value ? "font-semibold text-foreground" : "text-muted-foreground"
          )}
        >
          {value || placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-muted-foreground ml-1.5 shrink-0" />
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{ top: coords.top, left: coords.left, width: coords.width }}
          className="fixed z-[200] bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
        >
          <div className="p-2 border-b border-border bg-muted/40 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && trimmed) {
                  e.preventDefault()
                  if (filtered.length > 0) handleSelect(filtered[0], false)
                  else if (allowNew) handleSelect(trimmed, true)
                }
                if (e.key === "Escape") setOpen(false)
              }}
              placeholder="Type to search..."
              className="w-full bg-transparent text-xs font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
            {filtered.length === 0 && (!allowNew || !trimmed) && (
              <div className="px-3 py-4 text-xs text-muted-foreground text-center">
                No matches found
              </div>
            )}

            {filtered.map((opt) => {
              const selected = opt.toLowerCase() === value.toLowerCase()
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelect(opt, false)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer",
                    selected
                      ? "bg-[#6D28D9] text-white"
                      : "text-foreground hover:bg-violet-500/15"
                  )}
                >
                  <span className="truncate">{opt}</span>
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              )
            })}

            {allowNew && trimmed && !exactMatch && (
              <button
                type="button"
                onClick={() => handleSelect(trimmed, true)}
                className="w-full text-left px-3 py-2 rounded-lg text-xs bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                {newLabel || "Create"}: &quot;{trimmed}&quot;
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export function ManualBulkEntry({
  existingItems,
  existingCategories,
  existingVendors,
  outlets = [],
}: {
  existingItems: CatalogItem[]
  existingCategories: string[]
  existingVendors: VendorInfo[]
  outlets?: { id: string; name: string }[]
}) {
  const [rows, setRows] = useState<ManualRow[]>([])
  const [batchBillNo, setBatchBillNo] = useState("")
  const [batchVendor, setBatchVendor] = useState("")
  const [batchCostHubId, setBatchCostHubId] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [allCategories, setAllCategories] = useState<string[]>(existingCategories)
  const [allVendors, setAllVendors] = useState<string[]>(
    existingVendors.map((v) => v.name)
  )

  const itemNames = useMemo(() => existingItems.map((i) => i.name), [existingItems])

  const makeEmptyRow = (billNoVal = batchBillNo): ManualRow => ({
    id: `row-${Date.now()}-${Math.random()}`,
    itemName: "",
    selectedItemId: null,
    category: "",
    addStock: "",
    unitType: "pcs",
    multiplier: "",
    costPerUnit: "",
    sellPrice: "",
    vendorName: batchVendor,
    selectedVendorId:
      existingVendors.find((v) => v.name === batchVendor)?.id || null,
    billNo: billNoVal,
    notes: "",
    isNew: true,
    isNewVendor: false,
    autoDispatchOutletId: null,
    costHubId: batchCostHubId || null,
  })

  useEffect(() => {
    if (rows.length === 0) {
      setRows([makeEmptyRow(""), makeEmptyRow("")])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addRows = (count: number) => {
    setRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, () => makeEmptyRow()),
    ])
  }

  const removeRow = (id: string) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      return next.length > 0 ? next : [makeEmptyRow()]
    })
  }

  const updateRow = (id: string, field: keyof ManualRow, value: any) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    )
  }

  const handleItemSelect = (id: string, itemName: string, isNew: boolean) => {
    if (isNew) {
      setRows((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, itemName, selectedItemId: null, isNew: true } : r
        )
      )
      return
    }
    const item = existingItems.find((i) => i.name === itemName)
    if (!item) return
    setRows((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              itemName: item.name,
              selectedItemId: item.id,
              category: item.category || "",
              unitType: item.unit || "pcs",
              costPerUnit: item.costPerUnit ?? "",
              sellPrice: item.sellPrice ?? "",
              multiplier: item.piecesPerBox ?? "",
              isNew: false,
            }
          : r
      )
    )
  }

  const handleCategorySelect = (id: string, cat: string, isNew: boolean) => {
    updateRow(id, "category", cat)
    if (isNew && !allCategories.includes(cat)) {
      setAllCategories((prev) => [...prev, cat])
    }
  }

  const handleVendorSelect = (id: string, vendorName: string, isNew: boolean) => {
    const v = existingVendors.find((vend) => vend.name === vendorName)
    setRows((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              vendorName,
              selectedVendorId: v?.id || null,
              isNewVendor: isNew,
            }
          : r
      )
    )
    if (isNew && !allVendors.includes(vendorName)) {
      setAllVendors((prev) => [...prev, vendorName])
    }
  }

  const applyBatchDefaults = () => {
    const vendorObj = existingVendors.find((v) => v.name === batchVendor)
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        ...(batchVendor
          ? {
              vendorName: batchVendor,
              selectedVendorId: vendorObj?.id || null,
              isNewVendor: !vendorObj,
            }
          : {}),
        ...(batchBillNo ? { billNo: batchBillNo } : {}),
        ...(batchCostHubId ? { costHubId: batchCostHubId } : {}),
      }))
    )
    toast.success("Applied batch defaults to all rows!")
  }

  const handleSubmitBatch = async () => {
    const validRows = rows.filter(
      (r) =>
        r.itemName.trim() !== "" &&
        r.addStock !== "" &&
        Number(r.addStock) > 0
    )

    if (validRows.length === 0) {
      toast.error("No valid rows to sync", {
        description: "Select a product and enter Quantity > 0.",
      })
      return
    }

    setIsSubmitting(true)
    setImportResult(null)

    try {
      const response = await fetch("/api/inventory/bulk-stock/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: validRows }),
      })
      if (!response.ok) throw new Error("Processing failed")
      const result: ImportResult = await response.json()
      setImportResult(result)

      if (result.summary.successful > 0) {
        toast.success("Bulk Stock In completed!", {
          description: `Added ${result.summary.successful} products to inventory & Cost Hub.`,
          icon: <Sparkles className="w-5 h-5 text-emerald-500" />,
          duration: 5000,
        })
        if (result.summary.failed === 0) {
          setRows([makeEmptyRow(""), makeEmptyRow("")])
        }
      }

      if (result.summary.failed > 0) {
        toast.error("Some rows failed", {
          description: `${result.summary.failed} items failed. Check report below.`,
        })
      }
    } catch {
      toast.error("Sync failed", {
        description: "Server did not respond. Please retry.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const grandTotal = useMemo(
    () =>
      rows.reduce(
        (sum, r) =>
          sum + (Number(r.addStock) || 0) * (Number(r.costPerUnit) || 0),
        0
      ),
    [rows]
  )
  const validItemCount = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.itemName.trim() !== "" &&
          r.addStock !== "" &&
          Number(r.addStock) > 0
      ).length,
    [rows]
  )

  return (
    <div className="relative space-y-5 w-full pb-24">
      {isSubmitting && (
        <div className="fixed inset-0 z-[150] bg-background/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-[#6D28D9] text-white flex items-center justify-center shadow-xl">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
          <p className="text-base font-bold text-foreground">
            Syncing Bulk Stock In...
          </p>
          <p className="text-xs text-muted-foreground">
            Updating inventory, vendor ledger &amp; Cost Hub allocations
          </p>
        </div>
      )}

      {/* Top Gradient Summary & Sync Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#6D28D9] via-purple-600 to-indigo-600 text-white p-5 sm:p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <LayoutGrid className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold tracking-tight">
              Bulk Stock Intake Workspace
            </h3>
            <p className="text-xs sm:text-sm text-violet-100">
              Select product &amp; category side-by-side, assign Cost Hub, and sync all rows together
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-black/20 border border-white/15 text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-violet-100">
              Ready Rows
            </div>
            <div className="text-xl font-extrabold tabular-nums">
              {validItemCount} / {rows.length}
            </div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-amber-400/20 border border-amber-300/30 text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-100">
              Total Bill
            </div>
            <div className="text-xl font-extrabold tabular-nums">
              ₹{grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </div>
          </div>
          <Button
            type="button"
            onClick={handleSubmitBatch}
            disabled={isSubmitting || validItemCount === 0}
            className="h-12 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm shadow-lg gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Sync {validItemCount > 0 ? `${validItemCount} Rows` : "Stock"}
          </Button>
        </div>
      </div>

      {/* Batch Quick-Fill Toolbar */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-xs flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3 flex-1">
          <div className="w-48 space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Batch Vendor
            </label>
            <SearchablePortalDropdown
              options={allVendors}
              value={batchVendor}
              onChange={(val) => setBatchVendor(val)}
              placeholder="Default vendor..."
              allowNew
              newLabel="New"
              icon={Truck}
            />
          </div>

          <div className="w-36 space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
              Batch Bill #
            </label>
            <Input
              value={batchBillNo}
              onChange={(e) => setBatchBillNo(e.target.value)}
              placeholder="INV-001"
              className="h-10 bg-background border-border text-sm font-semibold"
            />
          </div>

          <div className="w-44 space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Batch Cost Hub
            </label>
            <select
              value={batchCostHubId}
              onChange={(e) => setBatchCostHubId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-background text-sm font-semibold px-2.5 outline-none focus:ring-2 focus:ring-violet-500/30"
            >
              <option value="">Unassigned</option>
              {outlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={applyBatchDefaults}
            className="h-10 px-4 rounded-lg text-xs font-bold border-violet-500/30 text-violet-700 dark:text-violet-300 hover:bg-violet-500/10"
          >
            Apply to All Rows
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => addRows(1)}
            className="h-10 px-3.5 rounded-lg text-xs font-bold gap-1"
          >
            <Plus className="w-4 h-4" /> 1 Row
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => addRows(5)}
            className="h-10 px-3.5 rounded-lg text-xs font-bold gap-1 border-indigo-500/30 text-indigo-700 dark:text-indigo-300"
          >
            <Plus className="w-4 h-4" /> 5 Rows
          </Button>
        </div>
      </div>

      {/* Spacious Color-Coded Row Cards */}
      <div className="space-y-4">
        {rows.map((row, idx) => {
          const isReady =
            row.itemName.trim() !== "" &&
            row.addStock !== "" &&
            Number(row.addStock) > 0
          const lineTotal =
            (Number(row.addStock) || 0) * (Number(row.costPerUnit) || 0)
          const showMultiplier = ["box", "packet", "plate"].includes(
            row.unitType
          )

          return (
            <div
              key={row.id}
              className={cn(
                "rounded-2xl border p-4 sm:p-5 transition-all border-l-4 shadow-xs space-y-4",
                isReady
                  ? "bg-emerald-50/40 dark:bg-emerald-500/[0.06] border-emerald-200 dark:border-emerald-500/30 border-l-emerald-500"
                  : "bg-card border-border border-l-violet-500"
              )}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "w-7 h-7 rounded-lg text-xs font-extrabold inline-flex items-center justify-center text-white",
                      isReady ? "bg-emerald-600" : "bg-[#6D28D9]"
                    )}
                  >
                    #{idx + 1}
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {row.itemName || "New Stock Entry"}
                  </span>
                  {isReady && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 text-[11px] font-bold">
                      Ready
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {lineTotal > 0 && (
                    <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 text-xs font-extrabold tabular-nums">
                      Total: ₹{lineTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </span>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeRow(row.id)}
                    className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-500/15 rounded-lg"
                    title="Delete row"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Row 1: Product (Left) + Category (Right, Side-by-Side!) + Qty/Unit + Cost/Sell */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
                <div className="lg:col-span-4 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    1. Product *
                  </label>
                  <SearchablePortalDropdown
                    options={itemNames}
                    value={row.itemName}
                    onChange={(val, isNew) =>
                      handleItemSelect(row.id, val, isNew)
                    }
                    placeholder="Search or create product..."
                    allowNew
                    newLabel="Create Product"
                    icon={Package}
                    accentClass="border-violet-300 dark:border-violet-500/40"
                  />
                </div>

                <div className="lg:col-span-3 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    2. Category
                  </label>
                  <SearchablePortalDropdown
                    options={allCategories}
                    value={row.category}
                    onChange={(val, isNew) =>
                      handleCategorySelect(row.id, val, isNew)
                    }
                    placeholder="Select category..."
                    allowNew
                    newLabel="New Category"
                    icon={Layers}
                    accentClass="border-indigo-300 dark:border-indigo-500/40"
                  />
                </div>

                <div className="lg:col-span-3 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    3. Quantity &amp; Unit *
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="Qty"
                      value={row.addStock}
                      onChange={(e) =>
                        updateRow(
                          row.id,
                          "addStock",
                          e.target.value === "" ? "" : Number(e.target.value)
                        )
                      }
                      className="h-10 w-24 font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/40 dark:bg-emerald-500/10 border-emerald-300/70 dark:border-emerald-500/30 text-center text-sm tabular-nums"
                    />
                    <select
                      value={row.unitType}
                      onChange={(e) =>
                        updateRow(row.id, "unitType", e.target.value)
                      }
                      className="h-10 flex-1 rounded-lg border border-border bg-background text-sm font-semibold text-foreground px-2.5 outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
                    >
                      <option value="pcs">Pieces</option>
                      <option value="kg">Kg</option>
                      <option value="gm">Grams</option>
                      <option value="liter">Liters</option>
                      <option value="packet">Packets</option>
                      <option value="box">Boxes</option>
                      <option value="plate">Plates</option>
                      <option value="bottle">Bottles</option>
                      <option value="tin">Tins</option>
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-1 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Buy (₹)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={row.costPerUnit}
                    onChange={(e) =>
                      updateRow(
                        row.id,
                        "costPerUnit",
                        e.target.value === "" ? "" : Number(e.target.value)
                      )
                    }
                    className="h-10 bg-amber-50/50 dark:bg-amber-500/10 border-amber-300/70 dark:border-amber-500/30 text-foreground text-sm font-bold tabular-nums"
                  />
                </div>

                <div className="lg:col-span-1 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    Sell (₹)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={row.sellPrice}
                    onChange={(e) =>
                      updateRow(
                        row.id,
                        "sellPrice",
                        e.target.value === "" ? "" : Number(e.target.value)
                      )
                    }
                    className="h-10 bg-background border-border text-foreground text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>

              {/* Row 2: Cost Hub + Vendor + Bill + Auto Dispatch + Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end pt-1">
                <div className="lg:col-span-4 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                    <PieChart className="w-3.5 h-3.5" /> 4. Cost Hub (Expense Outlet)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateRow(row.id, "costHubId", null)}
                      className={cn(
                        "px-3 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer",
                        !row.costHubId
                          ? "bg-slate-800 text-white border-transparent dark:bg-white dark:text-slate-900"
                          : "bg-background border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Unassigned
                    </button>
                    {outlets.map((o) => {
                      const active = row.costHubId === o.id
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => updateRow(row.id, "costHubId", o.id)}
                          className={cn(
                            "px-3 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer",
                            active
                              ? "bg-[#6D28D9] text-white border-[#6D28D9] shadow-xs"
                              : "bg-background border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {o.name}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="lg:col-span-3 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    5. Supplier Vendor
                  </label>
                  <SearchablePortalDropdown
                    options={allVendors}
                    value={row.vendorName}
                    onChange={(val, isNew) =>
                      handleVendorSelect(row.id, val, isNew)
                    }
                    placeholder="Select vendor..."
                    allowNew
                    newLabel="Create Vendor"
                    icon={Truck}
                  />
                </div>

                <div className="lg:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    Bill / Invoice #
                  </label>
                  <Input
                    placeholder="e.g. INV-102"
                    value={row.billNo}
                    onChange={(e) =>
                      updateRow(row.id, "billNo", e.target.value)
                    }
                    className="h-10 text-sm bg-purple-50/40 dark:bg-purple-500/10 border-purple-300/60 dark:border-purple-500/30 font-semibold"
                  />
                </div>

                <div className="lg:col-span-3 space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {showMultiplier
                      ? `Pcs per ${row.unitType} & Notes`
                      : "Dispatch & Notes"}
                  </label>
                  <div className="flex gap-2">
                    {showMultiplier && (
                      <Input
                        type="number"
                        placeholder="Pcs/pk"
                        value={row.multiplier}
                        onChange={(e) =>
                          updateRow(
                            row.id,
                            "multiplier",
                            e.target.value === "" ? "" : Number(e.target.value)
                          )
                        }
                        className="h-10 w-24 text-sm bg-blue-50/50 dark:bg-blue-500/10 border-blue-300 dark:border-blue-500/30 font-bold"
                      />
                    )}
                    <select
                      value={row.autoDispatchOutletId || ""}
                      onChange={(e) =>
                        updateRow(
                          row.id,
                          "autoDispatchOutletId",
                          e.target.value === "" ? null : e.target.value
                        )
                      }
                      className="h-10 flex-1 rounded-lg border border-border bg-background text-xs font-semibold text-foreground px-2 outline-none"
                    >
                      <option value="">Keep in Store</option>
                      {outlets.map((o) => (
                        <option key={o.id} value={o.id}>
                          To: {o.name}
                        </option>
                      ))}
                    </select>
                    <Input
                      placeholder="Notes..."
                      value={row.notes}
                      onChange={(e) =>
                        updateRow(row.id, "notes", e.target.value)
                      }
                      className="h-10 flex-1 text-sm bg-background border-border"
                    />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom Add Row + Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          onClick={() => addRows(1)}
          variant="outline"
          className="h-12 px-6 border-dashed border-2 border-violet-500/40 text-violet-700 dark:text-violet-300 hover:bg-violet-500/10 rounded-xl font-bold text-sm gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Another Product Row
        </Button>

        <Button
          type="button"
          onClick={handleSubmitBatch}
          disabled={isSubmitting || validItemCount === 0}
          className="h-12 px-8 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-bold text-sm shadow-lg gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          Sync {validItemCount > 0 ? `${validItemCount} Valid Rows` : "Stock"}
        </Button>
      </div>

      {/* Sync Results Banner */}
      {importResult && (
        <div className="rounded-2xl border-2 border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-500/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-foreground">
                  Sync Complete
                </h4>
                <p className="text-xs text-muted-foreground">
                  Database updated successfully
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setImportResult(null)}
            >
              Dismiss
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-card border border-border p-4 rounded-xl text-center">
              <div className="text-2xl font-bold text-foreground">
                {importResult.summary.totalProcessed}
              </div>
              <div className="text-xs text-muted-foreground">Processed</div>
            </div>
            <div className="bg-card border border-emerald-500/30 p-4 rounded-xl text-center">
              <div className="text-2xl font-bold text-emerald-600">
                {importResult.summary.successful}
              </div>
              <div className="text-xs text-emerald-600 font-semibold">
                Successful
              </div>
            </div>
            <div className="bg-card border border-rose-500/30 p-4 rounded-xl text-center">
              <div className="text-2xl font-bold text-rose-600">
                {importResult.summary.failed}
              </div>
              <div className="text-xs text-rose-600 font-semibold">Failed</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
