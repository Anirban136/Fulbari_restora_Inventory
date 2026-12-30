"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  MenuSquare,
  ArrowRight,
  X,
  Plus,
  Trash2,
  FileText,
  LayoutGrid,
  Search,
  ChevronDown,
  Check,
  Loader2,
  Sparkles,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { addBulkMenuItems } from "./actions"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface BulkMenuItemRow {
  id: string
  name: string
  price: string
  category: string
  outletId: string
  ingredientItemId: string
  ingredientQty: string
  ingredientUnitUsed: string
  hasGst?: boolean
  cgstRate?: number
  sgstRate?: number
}

function MenuCategoryPicker({
  value,
  categories,
  onChange,
}: {
  value: string
  categories: string[]
  onChange: (val: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 240,
  })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const updateCoords = () => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const menuHeight = 250
    const top =
      spaceBelow >= menuHeight ? rect.bottom + 4 : Math.max(8, rect.top - menuHeight - 4)
    setCoords({
      top,
      left: rect.left,
      width: Math.max(rect.width, 230),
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
  const filtered = categories.filter((c) =>
    c.toLowerCase().includes(trimmed.toLowerCase())
  )
  const exactMatch = categories.some(
    (c) => c.toLowerCase() === trimmed.toLowerCase()
  )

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
          "w-full h-10 px-3 rounded-lg border text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer",
          value
            ? "bg-background border-indigo-300 dark:border-indigo-500/40 text-foreground font-semibold"
            : "bg-background border-border text-muted-foreground font-normal",
          open && "ring-2 ring-violet-500/40 border-violet-500"
        )}
      >
        <span className="truncate">{value || "Choose category..."}</span>
        <ChevronDown className="w-4 h-4 shrink-0 opacity-60" />
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{ top: coords.top, left: coords.left, width: coords.width }}
          className="fixed z-[200] rounded-xl border border-border bg-card shadow-2xl overflow-hidden"
        >
          <div className="p-2 border-b border-border bg-muted/40 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && trimmed) {
                  e.preventDefault()
                  onChange(filtered[0] || trimmed.toUpperCase())
                  setOpen(false)
                }
                if (e.key === "Escape") setOpen(false)
              }}
              placeholder="Search category..."
              className="w-full bg-transparent text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="max-h-52 overflow-y-auto p-1 space-y-0.5">
            {filtered.map((cat) => {
              const selected = cat.toUpperCase() === value.toUpperCase()
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    onChange(cat)
                    setOpen(false)
                  }}
                  className={cn(
                    "w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer",
                    selected
                      ? "bg-[#6D28D9] text-white"
                      : "text-foreground hover:bg-violet-500/15"
                  )}
                >
                  <span className="truncate">{cat}</span>
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              )
            })}

            {trimmed && !exactMatch && (
              <button
                type="button"
                onClick={() => {
                  onChange(trimmed.toUpperCase())
                  setOpen(false)
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
              >
                + Use &quot;{trimmed.toUpperCase()}&quot;
              </button>
            )}

            {filtered.length === 0 && !trimmed && (
              <p className="px-3 py-4 text-xs text-center text-muted-foreground">
                No categories found
              </p>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export function BulkAddMenuDialog({
  outlets = [],
  existingCategories = [],
  globalItems = [],
}: {
  outlets?: any[]
  existingCategories?: string[]
  globalItems?: any[]
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState<"grid" | "csv">("grid")
  const [csvText, setCsvText] = useState("")
  const [defaultCategory, setDefaultCategory] = useState("")
  const [defaultOutletId, setDefaultOutletId] = useState("BOTH")

  const createEmptyRow = (
    cat = defaultCategory,
    outletId = defaultOutletId
  ): BulkMenuItemRow => ({
    id: Math.random().toString(36).substring(2, 9),
    name: "",
    price: "",
    category: cat,
    outletId,
    ingredientItemId: "",
    ingredientQty: "1",
    ingredientUnitUsed: "",
    hasGst: false,
    cgstRate: 2.5,
    sgstRate: 2.5,
  })

  const [rows, setRows] = useState<BulkMenuItemRow[]>(() => [
    createEmptyRow("", "BOTH"),
    createEmptyRow("", "BOTH"),
    createEmptyRow("", "BOTH"),
    createEmptyRow("", "BOTH"),
  ])

  const handleAddRows = (count: number) => {
    setRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, () =>
        createEmptyRow(defaultCategory, defaultOutletId)
      ),
    ])
  }

  const handleRemoveRow = (id: string) => {
    if (rows.length > 1) {
      setRows((prev) => prev.filter((r) => r.id !== id))
    }
  }

  const handleUpdateRow = (
    id: string,
    field: keyof BulkMenuItemRow,
    value: any
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const newRow = { ...r, [field]: value }
          if (field === "ingredientItemId") {
            newRow.ingredientUnitUsed = ""
          }
          return newRow
        }
        return r
      })
    )
  }

  const applyDefaultsToAll = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        ...(defaultCategory ? { category: defaultCategory } : {}),
        outletId: defaultOutletId,
      }))
    )
    toast.success("Applied defaults to all rows!")
  }

  const processCSV = () => {
    if (!csvText.trim()) return
    const lines = csvText.split("\n")
    const newRows: BulkMenuItemRow[] = []

    lines.forEach((line) => {
      if (!line.trim()) return
      const parts = line.split(",").map((s) => s.trim())
      if (parts.length >= 2) {
        newRows.push({
          id: Math.random().toString(36).substring(2, 9),
          name: parts[0] || "",
          price: parts[1] || "",
          category: parts[2] || defaultCategory || "",
          outletId: parts[3] || defaultOutletId || "BOTH",
          ingredientItemId: parts[4] || "",
          ingredientQty: parts[5] || "1",
          ingredientUnitUsed: parts[6] || "",
        })
      }
    })

    if (newRows.length > 0) {
      setRows(newRows)
      setMode("grid")
      setCsvText("")
      toast.success(`Imported ${newRows.length} menu items from CSV`)
    }
  }

  const validRows = rows.filter(
    (r) => r.name.trim() !== "" && !isNaN(parseFloat(r.price))
  )

  async function handleSubmit() {
    if (validRows.length === 0) {
      toast.error(
        "No valid menu items to add. Ensure names and valid prices are provided."
      )
      return
    }

    const missingCategory = validRows.some((r) => !r.category.trim())
    if (missingCategory) {
      toast.error("Please choose a category for each menu item.")
      return
    }

    setLoading(true)
    try {
      const res = await addBulkMenuItems(validRows)
      if (res?.success) {
        toast.success("Bulk menu add successful!", {
          description: `Added ${res.count} menu items to POS.`,
        })
        setOpen(false)
        setRows([
          createEmptyRow("", "BOTH"),
          createEmptyRow("", "BOTH"),
          createEmptyRow("", "BOTH"),
          createEmptyRow("", "BOTH"),
        ])
      } else {
        toast.error(
          "Failed to add menu items: " + (res?.error || "Unknown error")
        )
      }
    } catch {
      toast.error("An error occurred during bulk add.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] hover:opacity-95 text-white font-bold shadow-md transition-all active:scale-95 gap-2 text-xs uppercase tracking-wider cursor-pointer">
            <MenuSquare className="w-4 h-4" /> Bulk Add Menus
          </Button>
        }
      />
      <DialogContent
        className="!max-w-[96vw] w-[96vw] lg:left-[calc(50%+8rem)] lg:w-[calc(100vw-18rem)] lg:!max-w-[calc(100vw-18rem)] h-[92vh] max-h-[92vh] bg-card border-border rounded-2xl shadow-2xl p-0 overflow-hidden flex flex-col"
        showCloseButton={false}
      >
        {loading && (
          <div className="absolute inset-0 z-[150] bg-background/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#6D28D9] text-white flex items-center justify-center shadow-xl">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <p className="text-base font-bold text-foreground">
              Saving Menu Items...
            </p>
            <p className="text-xs text-muted-foreground">
              Adding items &amp; recipe links to POS, please wait
            </p>
          </div>
        )}

        {/* Top Gradient Header Bar */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] text-white flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 bg-white/15 border border-white/25 rounded-xl flex items-center justify-center shrink-0">
              <MenuSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <DialogTitle className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Bulk Menu Entry
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-violet-100 mt-0.5">
                Choose a category first, enter menu items &amp; prices, and optionally link auto-deduction ingredients
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex bg-black/20 p-1 rounded-xl border border-white/15">
              <button
                type="button"
                onClick={() => setMode("grid")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                  mode === "grid"
                    ? "bg-white text-[#5B21B6] shadow-xs"
                    : "text-white/80 hover:text-white"
                )}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Grid View
              </button>
              <button
                type="button"
                onClick={() => setMode("csv")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                  mode === "csv"
                    ? "bg-white text-[#5B21B6] shadow-xs"
                    : "text-white/80 hover:text-white"
                )}
              >
                <FileText className="w-3.5 h-3.5" /> Paste CSV
              </button>
            </div>

            <DialogClose
              render={
                <button
                  className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              }
            />
          </div>
        </div>

        {/* Category-First Batch Toolbar */}
        {mode === "grid" && (
          <div className="px-6 py-3 border-b border-border bg-muted/30 flex flex-wrap items-end justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-52 space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Choose Category First
                </label>
                <MenuCategoryPicker
                  value={defaultCategory}
                  categories={existingCategories}
                  onChange={setDefaultCategory}
                />
              </div>

              <div className="w-40 space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  Default Outlet
                </label>
                <select
                  value={defaultOutletId}
                  onChange={(e) => setDefaultOutletId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-background text-sm font-semibold px-2.5 outline-none"
                >
                  <option value="BOTH">★ Both Outlets</option>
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
                onClick={applyDefaultsToAll}
                className="h-10 px-4 rounded-lg text-xs font-bold border-violet-500/30 text-violet-700 dark:text-violet-300 hover:bg-violet-500/10"
              >
                Apply to All Rows
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddRows(1)}
                className="h-9 px-3 rounded-lg text-xs font-bold gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> 1 Row
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddRows(5)}
                className="h-9 px-3 rounded-lg text-xs font-bold gap-1 border-indigo-500/30 text-indigo-700 dark:text-indigo-300"
              >
                <Plus className="w-3.5 h-3.5" /> 5 Rows
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddRows(10)}
                className="h-9 px-3 rounded-lg text-xs font-bold gap-1 border-violet-500/30 text-violet-700 dark:text-violet-300"
              >
                <Plus className="w-3.5 h-3.5" /> 10 Rows
              </Button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-h-0 p-4 sm:p-6 flex flex-col overflow-hidden">
          {mode === "csv" ? (
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="text-xs sm:text-sm text-muted-foreground bg-muted/50 p-4 rounded-xl border border-border">
                <span className="font-bold text-foreground">CSV Format:</span>{" "}
                Name, Price, Category, Outlet ID (or BOTH), Ingredient ID (Optional), Deduct Qty (Optional)
                <br />
                <span className="italic">
                  Example: Paneer Butter Masala, 150, SNACKS, BOTH, , 1
                </span>
              </div>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Paste CSV rows here (one menu item per line)..."
                className="w-full flex-1 p-4 rounded-xl bg-background border border-border text-foreground text-sm font-mono focus:ring-2 focus:ring-violet-500/40 outline-none resize-none"
              />
              <Button
                type="button"
                onClick={processCSV}
                className="w-full h-12 bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded-xl font-bold uppercase tracking-wider text-xs"
              >
                Import CSV into Grid
              </Button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
              {rows.map((row, idx) => {
                const isReady =
                  row.name.trim() !== "" &&
                  !isNaN(parseFloat(row.price)) &&
                  row.category.trim() !== ""
                const selectedItem = globalItems.find(
                  (i) => i.id === row.ingredientItemId
                )

                return (
                  <div
                    key={row.id}
                    className={cn(
                      "rounded-2xl border p-3.5 sm:p-4 transition-all border-l-4",
                      isReady
                        ? "bg-emerald-50/40 dark:bg-emerald-500/[0.06] border-emerald-200 dark:border-emerald-500/30 border-l-emerald-500 shadow-xs"
                        : "bg-muted/25 dark:bg-white/[0.03] border-border border-l-violet-500/60"
                    )}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                      {/* 1. Category (Choose First!) */}
                      <div className="lg:col-span-2 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                            <span
                              className={cn(
                                "w-5 h-5 rounded-md text-[11px] font-extrabold inline-flex items-center justify-center text-white",
                                isReady ? "bg-emerald-600" : "bg-[#6D28D9]"
                              )}
                            >
                              {idx + 1}
                            </span>
                            Category *
                          </label>
                        </div>
                        <MenuCategoryPicker
                          value={row.category}
                          categories={existingCategories}
                          onChange={(val) =>
                            handleUpdateRow(row.id, "category", val)
                          }
                        />
                      </div>

                      {/* 2. Menu Item Name */}
                      <div className="lg:col-span-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                            Menu Item Name *
                          </label>
                          {isReady && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full">
                              Ready
                            </span>
                          )}
                        </div>
                        <Input
                          value={row.name}
                          onChange={(e) =>
                            handleUpdateRow(row.id, "name", e.target.value)
                          }
                          placeholder="e.g. Cold Coffee, Paneer Roll..."
                          className="h-10 text-sm font-semibold bg-background border-border"
                        />
                      </div>

                      {/* 3. Price */}
                      <div className="lg:col-span-1 space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Price (₹) *
                        </label>
                        <Input
                          type="number"
                          step="0.5"
                          min="0"
                          value={row.price}
                          onChange={(e) =>
                            handleUpdateRow(row.id, "price", e.target.value)
                          }
                          placeholder="0"
                          className="h-10 text-sm font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/40 dark:bg-emerald-500/10 border-emerald-300/60 dark:border-emerald-500/30 tabular-nums"
                        />
                      </div>

                      {/* 4. Outlet */}
                      <div className="lg:col-span-2 space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                          Outlet
                        </label>
                        <select
                          value={row.outletId}
                          onChange={(e) =>
                            handleUpdateRow(row.id, "outletId", e.target.value)
                          }
                          className="h-10 w-full rounded-lg border border-border bg-background text-sm font-semibold px-2.5 outline-none cursor-pointer"
                        >
                          <option value="BOTH">★ Both Outlets</option>
                          {outlets.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 5. Mapped Ingredient (Optional) */}
                      <div className="lg:col-span-2 space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          Mapped Stock (Opt.)
                        </label>
                        <select
                          value={row.ingredientItemId}
                          onChange={(e) =>
                            handleUpdateRow(
                              row.id,
                              "ingredientItemId",
                              e.target.value
                            )
                          }
                          className="h-10 w-full rounded-lg border border-border bg-background text-xs font-semibold px-2 outline-none cursor-pointer"
                        >
                          <option value="">None (No Stock Link)</option>
                          {globalItems.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} (
                              {item.recipeUnit
                                ? `${item.unit} / ${item.recipeUnit}`
                                : item.unit}
                              )
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 6. Deduct Qty + GST + Delete */}
                      <div className="sm:col-span-2 lg:col-span-2 flex items-end gap-2">
                        <div className="flex-1 space-y-1.5">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Qty
                          </label>
                          <div className="relative flex items-center">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={row.ingredientQty}
                              onChange={(e) =>
                                handleUpdateRow(
                                  row.id,
                                  "ingredientQty",
                                  e.target.value
                                )
                              }
                              disabled={!row.ingredientItemId}
                              className="h-10 text-xs font-semibold bg-background border-border disabled:opacity-35 pr-10"
                            />
                            {selectedItem && (
                              <span className="absolute right-2 text-[10px] font-bold text-muted-foreground pointer-events-none">
                                {row.ingredientUnitUsed || selectedItem.unit}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateRow(row.id, "hasGst", !row.hasGst)
                          }
                          className={cn(
                            "h-10 px-2.5 text-[11px] font-bold rounded-lg border transition-all shrink-0 cursor-pointer",
                            row.hasGst
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                              : "bg-background text-muted-foreground border-border"
                          )}
                          title="Toggle 5% GST"
                        >
                          {row.hasGst ? "5% GST" : "No Tax"}
                        </button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveRow(row.id)}
                          disabled={rows.length <= 1}
                          className="h-10 w-10 shrink-0 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-500/15 disabled:opacity-30"
                          title="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-4 border-t border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
            <span className="text-foreground font-bold">{validRows.length}</span>{" "}
            {validRows.length === 1 ? "menu item" : "menu items"} ready to save
            (out of {rows.length} rows)
          </p>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 px-5 rounded-xl font-semibold text-sm flex-1 sm:flex-initial"
                >
                  Cancel
                </Button>
              }
            />
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={loading || (mode === "grid" && validRows.length === 0)}
              className="h-11 px-7 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-violet-500/25 flex items-center justify-center gap-2 flex-1 sm:flex-initial cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  Save {validRows.length > 0 ? `${validRows.length} Menu Items` : "All Items"}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
