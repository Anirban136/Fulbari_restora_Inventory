"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PlusCircle, Package, ArrowRight, X } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { addItem } from "./actions"
import { CategoryCombobox } from "../menus/CategoryCombobox"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

export function AddItemDialog({ existingCategories = [], variant = "default" }: { existingCategories?: string[], variant?: "default" | "compact" }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [unit, setUnit] = useState("")

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    try {
      await addItem(formData)
      toast.success("Global item created successfully!", {
        description: `${formData.get("name")} is now available in the catalog.`,
        icon: <Package className="w-5 h-5 text-primary" />
      })
      setOpen(false)
      setUnit("")
    } catch (error) {
      toast.error("Failed to create item. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const showPiecesPerBox = unit === "box" || unit === "packet" || unit === "plate"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        variant === "compact" ? (
          <Button variant="outline" className="h-[40px] px-5 rounded-2xl border-border bg-foreground/5 hover:bg-foreground/10 text-foreground font-black text-[10px] transition-all active:scale-95 gap-2 uppercase tracking-widest">
            <PlusCircle className="w-4 h-4 text-primary" /> New Item
          </Button>
        ) : (
          <Button className="h-12 px-6 rounded-2xl md:rounded-xl bg-primary hover:bg-emerald-500 text-primary-foreground font-black shadow-[0_15px_30px_-10px_rgba(16,185,129,0.5)] transition-all active:scale-95 gap-2.5 sm:w-auto w-full uppercase tracking-wider text-[11px]">
            <PlusCircle className="w-5 h-5" /> ADD NEW ITEM
          </Button>
        )
      } />
      <DialogContent className="sm:max-w-[520px] w-[95vw] bg-card border-border rounded-2xl shadow-xl p-0 overflow-hidden max-h-[92vh] flex flex-col" showCloseButton={false}>
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/15 border border-white/25 rounded-xl flex items-center justify-center shrink-0">
              <Package className="w-4 h-4 text-white" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white">Add Global Item</DialogTitle>
              <DialogDescription className="text-xs text-blue-100">
                Create a product in the central catalog
              </DialogDescription>
            </div>
          </div>
          <DialogClose render={<button className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"><X className="w-4 h-4" /></button>} />
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar-premium p-5 sm:p-6">
          <form action={handleSubmit} className="space-y-4">
            {/* Section 1: Basic Info */}
            <div className="p-4 rounded-xl border border-blue-200/70 dark:border-blue-500/20 bg-blue-50/35 dark:bg-blue-500/5 space-y-3">
              <p className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold inline-flex items-center justify-center">1</span>
                Item Details
              </p>
              <div className="space-y-1">
                <Label htmlFor="name" className="text-xs font-medium text-muted-foreground">Item Name</Label>
                <Input id="name" name="name" placeholder="e.g. Premium Espresso Beans" required className="h-10 bg-card border-border rounded-lg" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="category" className="text-xs font-medium text-muted-foreground">Category</Label>
                  <CategoryCombobox
                    key={open ? 'open' : 'closed'}
                    name="category"
                    suggestions={existingCategories}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="unit" className="text-xs font-medium text-muted-foreground">Base Unit</Label>
                  <select
                    name="unit"
                    id="unit"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="">Select Unit...</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="gm">Gram (gm)</option>
                    <option value="lit">Litre (lit)</option>
                    <option value="ml">Millilitre (ml)</option>
                    <option value="packet">Packet</option>
                    <option value="box">Box</option>
                    <option value="plate">Plate</option>
                    <option value="bottle">Bottle (btl)</option>
                    <option value="tin">Tin (tin)</option>
                    <option value="pcs">Pieces (pcs)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Recipe & Packaging */}
            <div className="p-4 rounded-xl border border-indigo-200/70 dark:border-indigo-500/20 bg-indigo-50/35 dark:bg-indigo-500/5 space-y-3">
              <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold inline-flex items-center justify-center">2</span>
                Units &amp; Conversion
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="recipeUnit" className="text-xs font-medium text-muted-foreground">Recipe Unit (Optional)</Label>
                  <select
                    name="recipeUnit"
                    id="recipeUnit"
                    className="w-full h-10 px-3 rounded-lg border border-border bg-card text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    <option value="">Same as Base Unit</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="gm">Gram (gm)</option>
                    <option value="lit">Litre (lit)</option>
                    <option value="ml">Millilitre (ml)</option>
                    <option value="packet">Packet</option>
                    <option value="box">Box</option>
                    <option value="plate">Plate</option>
                    <option value="bottle">Bottle (btl)</option>
                    <option value="tin">Tin (tin)</option>
                    <option value="pcs">Pieces (pcs)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="conversionFactor" className="text-xs font-medium text-muted-foreground">Recipes / Base Unit</Label>
                  <Input id="conversionFactor" name="conversionFactor" type="number" step="0.01" placeholder="e.g. 1000" defaultValue="1" className="h-10 bg-card border-border rounded-lg font-mono" />
                </div>
              </div>

              {showPiecesPerBox && (
                <div className="space-y-1">
                  <Label htmlFor="piecesPerBox" className="text-xs font-medium text-blue-700 dark:text-blue-300">Pieces per {unit}</Label>
                  <Input id="piecesPerBox" name="piecesPerBox" type="number" placeholder="20" required className="h-10 bg-card border-blue-200 dark:border-blue-500/20 rounded-lg font-mono" />
                </div>
              )}
            </div>

            {/* Section 3: Pricing & Alert */}
            <div className="p-4 rounded-xl border border-emerald-200/70 dark:border-emerald-500/20 bg-emerald-50/35 dark:bg-emerald-500/5 space-y-3">
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center">3</span>
                Pricing &amp; Low Stock Alert
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="costPerUnit" className="text-xs font-medium text-muted-foreground">Buy Price (₹)</Label>
                  <Input id="costPerUnit" name="costPerUnit" type="number" step="0.01" placeholder="0.00" className="h-10 bg-card border-border rounded-lg font-mono" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="sellPrice" className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Sell Price (₹)</Label>
                  <Input id="sellPrice" name="sellPrice" type="number" step="0.01" placeholder="0.00" className="h-10 bg-card border-emerald-200 dark:border-emerald-500/20 rounded-lg font-mono" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="minStock" className="text-xs font-medium text-amber-700 dark:text-amber-300">Min Stock Alert</Label>
                  <Input id="minStock" name="minStock" type="number" step="0.01" placeholder="5.00" className="h-10 bg-card border-amber-200 dark:border-amber-500/20 rounded-lg font-mono" />
                </div>
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full h-11 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Item"} <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
