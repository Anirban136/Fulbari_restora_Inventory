"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { IndianRupee, Pencil, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { editStockInPrice } from "./actions"
import { toast } from "sonner"

interface EditStockInPriceDialogProps {
  ledgerId: string
  itemName: string
  quantity: number
  unit: string
  currentRate: number
}

export function EditStockInPriceDialog({ ledgerId, itemName, quantity, unit, currentRate }: EditStockInPriceDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    const newCost = formData.get("newCost") as string
    if (!newCost || parseFloat(newCost) < 0) {
      toast.error("Please enter a valid price.")
      return
    }
    
    setLoading(true)
    try {
      await editStockInPrice(formData)
      toast.success("Historical price updated!", {
        description: `Price per ${unit} updated to ₹${parseFloat(newCost).toFixed(2)}. Vendor balance recalculated.`,
        icon: <Pencil className="w-5 h-5 text-amber-500" />
      })
      setOpen(false)
    } catch (error) {
      toast.error("Failed to update price.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <button
          className="p-1.5 rounded-lg bg-foreground/5 border border-foreground/5 text-muted-foreground hover:text-amber-600 dark:text-amber-400 transition-all hover:bg-amber-500/10 active:scale-90"
          title="Edit Historical Price"
        >
          <Pencil className="w-3 h-3" />
        </button>
      } />
      <DialogContent className="sm:max-w-[420px] bg-background/95 border-border rounded-3xl shadow-2xl">
        <DialogHeader className="mb-2">
          <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center mb-4 border border-amber-500/20">
            <Pencil className="w-6 h-6 text-amber-600 dark:text-amber-400" />
          </div>
          <DialogTitle className="text-xl font-black text-foreground">
            Edit Unit Price
          </DialogTitle>
          <DialogDescription className="text-muted-foreground leading-relaxed">
            Correcting this historical price will automatically update the vendor's balance due.
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-5 px-6 mt-2 pb-6">
          <input type="hidden" name="ledgerId" value={ledgerId} />

          <div className="bg-foreground/[0.02] border border-foreground/5 p-4 rounded-2xl space-y-1 mb-4">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Transaction Details</p>
            <p className="text-sm font-bold text-foreground truncate">{itemName}</p>
            <p className="text-xs text-muted-foreground">Qty: <span className="font-bold text-emerald-500">{quantity}</span> {unit}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="newCost" className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
              Price Per {unit} (₹)
            </Label>
            <div className="relative">
              <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="newCost"
                name="newCost"
                type="number"
                step="0.0001"
                min="0"
                defaultValue={currentRate}
                required
                className="h-12 pl-10 bg-foreground/5 border-border text-foreground placeholder:text-muted-foreground/40 rounded-xl focus-visible:ring-amber-500/50 text-lg font-bold"
              />
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-sm tracking-wide shadow-[0_0_20px_-5px_rgba(245,158,11,0.5)] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : "Save Corrected Price"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
