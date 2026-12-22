"use client"

import { useState, useId, useMemo } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Settings2, Plus, Trash2, UtensilsCrossed } from "lucide-react"
import { addMenuItem } from "./actions"
import { CategoryCombobox } from "./CategoryCombobox"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

export function AddMenuItemForm({
  outlets,
  globalItems,
  existingCategories,
  boxMenuItems = [],
}: {
  outlets: any[]
  globalItems: any[]
  existingCategories: string[]
  boxMenuItems?: any[]
}) {
  const [selectedOutletId, setSelectedOutletId] = useState("")
  const [ingredients, setIngredients] = useState<{ itemId: string, quantity: number, unitUsed?: string }[]>([])
  const [hasGst, setHasGst] = useState(false)
  const [cgstRate, setCgstRate] = useState("2.5")
  const [sgstRate, setSgstRate] = useState("2.5")
  const [loading, setLoading] = useState(false)
  const listId = useId()

  const selectedOutlet = outlets.find(o => o.id === selectedOutletId)
  const isCafe =
    selectedOutletId === "BOTH" ||
    selectedOutlet?.type === "CAFE" ||
    selectedOutlet?.name?.toLowerCase().includes("cafe")
  const isChai =
    selectedOutletId === "BOTH" ||
    selectedOutlet?.type === "CHAI_JOINT" ||
    selectedOutlet?.name?.toLowerCase().includes("chai")

  const suggestions = useMemo(() => {
    const cafeCategories = ["Breakfast", "Tea & Coffee", "Maggie & Pasta", "Burger & Sandwich", "Momo", "Snacks", "Mocktail", "Others"]
    const chaiCategories = ["Tea & Coffee", "Cigarette", "Beverages", "Others"]
    const presets = new Set<string>()
    if (isCafe) cafeCategories.forEach(c => presets.add(c))
    if (isChai) chaiCategories.forEach(c => presets.add(c))
    existingCategories.forEach(c => presets.add(c))
    if (!isCafe && !isChai) {
      ;[...cafeCategories, ...chaiCategories].forEach(c => presets.add(c))
      existingCategories.forEach(c => presets.add(c))
    }
    return Array.from(presets)
  }, [isCafe, isChai, existingCategories])

  const addIngredient = () => {
    setIngredients([...ingredients, { itemId: "", quantity: 1 }])
  }

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index))
  }

  const updateIngredient = (index: number, field: "itemId" | "quantity" | "unitUsed", value: string | number) => {
    const newIngs = [...ingredients]
    newIngs[index] = { ...newIngs[index], [field]: value }
    if (field === "itemId") {
      newIngs[index].unitUsed = undefined // Reset unit when item changes
    }
    setIngredients(newIngs)
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    try {
      formData.set("ingredients", JSON.stringify(ingredients))
      formData.set("hasGst", hasGst ? "true" : "false")
      formData.set("cgstRate", cgstRate)
      formData.set("sgstRate", sgstRate)
      await addMenuItem(formData)
      toast.success("Menu item added successfully!", {
        description: `${formData.get("name")} is now available on the POS.`,
        icon: <UtensilsCrossed className="w-5 h-5 text-indigo-500" />
      })
      // Clear form
      const form = document.querySelector('form') as HTMLFormElement
      form?.reset()
      setIngredients([])
      setSelectedOutletId("")
      setHasGst(false)
      setCgstRate("2.5")
      setSgstRate("2.5")
    } catch (error) {
      toast.error("Failed to add menu item.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      {/* Hidden ingredients & GST fields */}
      <input type="hidden" name="ingredients" value={JSON.stringify(ingredients)} />
      <input type="hidden" name="hasGst" value={hasGst ? "true" : "false"} />
      <input type="hidden" name="cgstRate" value={cgstRate} />
      <input type="hidden" name="sgstRate" value={sgstRate} />

      {/* Section 1: Outlet & Display Name */}
      <div className="p-4 rounded-xl border border-violet-200/80 dark:border-violet-500/25 bg-violet-50/40 dark:bg-violet-500/5 space-y-3">
        <p className="text-xs font-bold text-violet-900 dark:text-violet-200 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-violet-600 text-white text-[11px] font-bold inline-flex items-center justify-center">1</span>
          Outlet &amp; Item Name
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="outletId" className="text-xs font-medium text-muted-foreground">
            Select POS Outlet
          </Label>
          <select
            name="outletId"
            id="outletId"
            required
            value={selectedOutletId}
            onChange={e => setSelectedOutletId(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500/40 font-medium"
          >
            <option value="" disabled>Cafe or Chai Joint...</option>
            {outlets.map(o => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
            <option value="BOTH">Both (Chai Hub &amp; Coffee Hub)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs font-medium text-muted-foreground">
            Display Name on POS
          </Label>
          <Input
            id="name"
            name="name"
            placeholder="e.g. Masala Chai"
            required
            className="h-10 bg-card border-border text-foreground rounded-lg"
          />
        </div>
      </div>

      {/* Section 2: Price & Category */}
      <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-500/5 space-y-3">
        <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center">2</span>
          Pricing &amp; Category
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="price" className="text-xs font-medium text-muted-foreground">
              Price (₹)
            </Label>
            <Input
              id="price"
              name="price"
              type="number"
              step="0.5"
              min="0"
              placeholder="e.g. 20"
              required
              className="h-10 bg-card border-border text-foreground rounded-lg font-mono font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="add_category" className="text-xs font-medium text-muted-foreground">
              Category
            </Label>
            <CategoryCombobox name="category" suggestions={suggestions} />
          </div>
        </div>
      </div>

      {/* CGST & SGST (TAX) CONFIGURATION */}
      <div className="p-4 rounded-2xl border border-border bg-foreground/[0.02] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-widest text-foreground">Apply CGST & SGST</span>
              {hasGst && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Enabled
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Add tax on top of product price at POS checkout
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHasGst(!hasGst)}
            className={`w-12 h-6 rounded-full p-1 transition-colors relative cursor-pointer ${
              hasGst ? "bg-emerald-500" : "bg-muted"
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform shadow-md ${
                hasGst ? "translate-x-6" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {hasGst && (
          <div className="pt-3 border-t border-border/60 animate-in fade-in duration-200 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cgstRate" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  CGST Rate (%)
                </Label>
                <div className="relative">
                  <Input
                    id="cgstRate"
                    type="number"
                    step="0.01"
                    min="0"
                    value={cgstRate}
                    onChange={(e) => setCgstRate(e.target.value)}
                    placeholder="2.5"
                    className="h-10 bg-background border-border text-foreground rounded-xl pr-7 font-mono text-sm"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">%</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sgstRate" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  SGST Rate (%)
                </Label>
                <div className="relative">
                  <Input
                    id="sgstRate"
                    type="number"
                    step="0.01"
                    min="0"
                    value={sgstRate}
                    onChange={(e) => setSgstRate(e.target.value)}
                    placeholder="2.5"
                    className="h-10 bg-background border-border text-foreground rounded-xl pr-7 font-mono text-sm"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">%</span>
                </div>
              </div>
            </div>

            <div className="text-[11px] font-semibold text-muted-foreground/80 flex items-center justify-between px-1">
              <span>Total Tax Applied:</span>
              <span className="font-mono font-bold text-foreground">
                {((parseFloat(cgstRate) || 0) + (parseFloat(sgstRate) || 0)).toFixed(2)}%
                <span className="font-normal text-muted-foreground ml-1.5">
                  ({(parseFloat(cgstRate) || 0)}% CGST + {(parseFloat(sgstRate) || 0)}% SGST)
                </span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* BOX VARIANT MAPPING (OPTIONAL) */}
      <div className="space-y-2">
        <Label htmlFor="boxMenuItemId" className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
          Map to Box Variant (Optional)
        </Label>
        <select
          name="boxMenuItemId"
          id="boxMenuItemId"
          className="w-full h-12 px-4 py-2 rounded-xl border border-border bg-foreground/5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium"
        >
          <option value="" className="bg-background text-muted-foreground">No Box Mapping (Standard Item)</option>
          {boxMenuItems.filter((b: any) => b.outletId === selectedOutletId || selectedOutletId === "BOTH").map((b: any) => (
            <option key={b.id} value={b.id} className="bg-background text-foreground">
              {b.name} (₹{b.price}) - {b.Outlet?.name}
            </option>
          ))}
        </select>
      </div>

      {/* RECIPE BUILDER (REPLACED AUTO-DEDUCT) */}
      <div className="space-y-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4" /> Recipe / Auto-Deduction
          </Label>
          <Button 
            type="button" 
            variant="ghost" 
            size="sm" 
            onClick={addIngredient}
            className="h-8 text-[10px] font-black uppercase tracking-widest text-primary hover:text-foreground hover:bg-primary/20 rounded-lg gap-2"
          >
            <Plus className="w-3 h-3" /> Add Ingredient
          </Button>
        </div>

        {ingredients.length === 0 ? (
          <div className="p-6 rounded-2xl border-2 border-dashed border-border bg-foreground/[0.02] flex flex-col items-center justify-center text-center">
            <Settings2 className="w-8 h-8 text-muted-foreground/30 mb-2" />
            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">No auto-deduction configured</p>
            <p className="text-[9px] text-muted-foreground/60 mt-1">This will be a standalone POS item with no stock impact.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ingredients.map((ing, index) => (
              <div key={index} className="grid grid-cols-12 gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="col-span-6">
                  <select
                    value={ing.itemId}
                    onChange={(e) => updateIngredient(index, "itemId", e.target.value)}
                    required
                    className="w-full h-11 px-3 rounded-xl border border-border bg-foreground/10 text-xs text-foreground focus:ring-1 focus:ring-primary/50"
                  >
                    <option value="" disabled className="bg-background text-muted-foreground">Pick Item...</option>
                    {globalItems.map(item => (
                      <option key={item.id} value={item.id} className="bg-background text-foreground">
                        {item.name} ({item.recipeUnit ? `${item.unit} / ${item.recipeUnit}` : item.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <Input 
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Qty"
                    value={ing.quantity}
                    onChange={(e) => updateIngredient(index, "quantity", parseFloat(e.target.value))}
                    required
                    className="h-11 bg-foreground/10 border-border text-xs text-center font-bold w-full"
                  />
                </div>
                <div className="col-span-2">
                  {(() => {
                    const selectedItem = globalItems.find(i => i.id === ing.itemId);
                    const hasRecipeUnit = !!selectedItem?.recipeUnit;
                    return (
                      <select 
                        value={ing.unitUsed || selectedItem?.unit || ""}
                        onChange={(e) => updateIngredient(index, "unitUsed", e.target.value)}
                        disabled={!hasRecipeUnit}
                        className="w-full h-11 px-1 rounded-xl border border-border bg-foreground/10 text-[10px] text-center font-bold cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed outline-none focus:ring-1 focus:ring-primary/50"
                      >
                        {selectedItem ? (
                          <>
                            <option value={selectedItem.unit}>{selectedItem.unit}</option>
                            {selectedItem.recipeUnit && (
                              <option value={selectedItem.recipeUnit}>{selectedItem.recipeUnit}</option>
                            )}
                          </>
                        ) : (
                          <option value="">Unit</option>
                        )}
                      </select>
                    )
                  })()}
                </div>
                <div className="col-span-2">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => removeIngredient(index)}
                    className="h-11 w-full rounded-xl hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full h-14 mt-6 text-lg font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-[0_0_20px_-5px_rgba(99,102,241,0.5)] rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />} Add to Menu
      </Button>
    </form>
  )
}


